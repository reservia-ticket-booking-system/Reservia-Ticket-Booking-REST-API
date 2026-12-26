import {
  BeforeApplicationShutdown,
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { setTimeout as wait } from 'node:timers/promises';
import type { Transporter } from 'nodemailer';
import { DataSource } from 'typeorm';
import { QueuedMails } from './entities/queued-mails.entity.js';
import { MAIL_TRANSPORT } from './mail.constants.js';
import { isOnlyThisMail, isWrongAddress } from './mail-error.js';
import type { Mail } from './mail-queue.service.js';

type WaitingMail = Mail & { id: number; attempts: number; createdAt: Date };

const LOOK_EVERY_MS = 2000;
const MAILS_AT_ONCE = 10;
const RESERVED_MINUTES = 10;
const PAUSES_SECONDS = [30, 60, 120, 300, 600];
const NEXT_TRY_MINUTES = [1, 5, 15, 30, 60];
const GIVE_UP_AFTER_MS = 3 * 86_400_000;
const URGENT_WAITS_MS = [3000, 10_000, 25_000];
const URGENT_TIME_MS = 45_000;
const SHUTDOWN_WAIT_MS = 8000;

@Injectable()
export class MailSender
  implements
    OnApplicationBootstrap,
    BeforeApplicationShutdown,
    OnApplicationShutdown
{
  private readonly logger = new Logger('MailSender');
  private readonly urgent = new Set<Promise<void>>();
  private readonly stopping = new AbortController();
  private loop: Promise<void> = Promise.resolve();
  private failures = 0;
  private stopAt = 0;

  constructor(
    @Inject(MAIL_TRANSPORT) private readonly transport: Transporter,
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.isOn) {
      this.loop = this.keepSending();
    }
  }

  async beforeApplicationShutdown(): Promise<void> {
    this.stopAt = Date.now() + SHUTDOWN_WAIT_MS;
    this.stopping.abort();
    await this.waitUntilStop(this.loop);
  }

  async onApplicationShutdown(): Promise<void> {
    await this.waitUntilStop(Promise.all(this.urgent));
    this.transport.close();
  }

  async sendNow(mail: Mail, label: string, devHint = ''): Promise<void> {
    if (!this.isOn) {
      this.logger.warn(`MAIL_HOST is not set; "${label}" was not sent`);
      this.showInDevelopment(devHint);
      return;
    }
    const sending = this.tryUrgent(mail, label, devHint);
    this.urgent.add(sending);
    await sending.finally(() => this.urgent.delete(sending));
  }

  async sendWaiting(): Promise<number> {
    const mails = await this.reserve(this.failures > 0 ? 1 : MAILS_AT_ONCE);
    const results = await Promise.all(
      mails.map((mail) => this.sendQueued(mail)),
    );
    if (results.includes(false)) {
      this.failures++;
    } else if (mails.length > 0) {
      this.failures = 0;
    }
    return mails.length;
  }

  private get isOn(): boolean {
    return Boolean(this.configService.get<string>('MAIL_HOST'));
  }

  private async keepSending(): Promise<void> {
    const signal = this.stopping.signal;
    while (!signal.aborted) {
      let pause = LOOK_EVERY_MS;
      try {
        const sent = await this.sendWaiting();
        if (this.failures > 0) {
          pause = this.pick(PAUSES_SECONDS, this.failures) * 1000;
        } else if (sent > 0) {
          pause = 0;
        }
      } catch (error) {
        this.logger.error(
          `Cannot read the waiting mails: ${(error as Error).message}`,
        );
        pause = PAUSES_SECONDS[0] * 1000;
      }
      await wait(pause, undefined, { signal }).catch(() => {});
    }
  }

  private async reserve(count: number): Promise<WaitingMail[]> {
    const [mails] = await this.dataSource.query<[WaitingMail[], number]>(
      `UPDATE queued_mails
       SET attempts = attempts + 1,
           next_try_at = now() + $2 * interval '1 minute'
       WHERE id IN (
         SELECT id FROM queued_mails WHERE next_try_at <= now()
         ORDER BY next_try_at, id LIMIT $1 FOR UPDATE SKIP LOCKED
       )
       RETURNING id, to_address AS "to", subject, text, html, attempts,
                 created_at AS "createdAt"`,
      [count, RESERVED_MINUTES],
    );
    return mails;
  }

  private async sendQueued(mail: WaitingMail): Promise<boolean> {
    const queue = this.dataSource.getRepository(QueuedMails);
    try {
      await this.deliver(mail);
    } catch (error) {
      const onlyThisMail = isOnlyThisMail(error);
      const reason = (error as Error).message;
      const isTooOld = Date.now() - mail.createdAt.getTime() > GIVE_UP_AFTER_MS;
      if (isWrongAddress(error) || isTooOld) {
        this.logger.error(
          `Could not send "${mail.subject}" to ${mail.to}, gave up: ${reason}`,
        );
        await queue.delete(mail.id);
        return onlyThisMail;
      }
      const minutes = onlyThisMail
        ? this.pick(NEXT_TRY_MINUTES, mail.attempts)
        : 0;
      if (onlyThisMail) {
        this.logger.warn(
          `"${mail.subject}" to ${mail.to} waits ${minutes} min for the next try: ${reason}`,
        );
      } else {
        this.logger.error(
          `Could not send "${mail.subject}" to ${mail.to}, it stays in the queue: ${reason}`,
        );
      }
      await queue.update(mail.id, {
        nextTryAt: new Date(Date.now() + minutes * 60_000),
      });
      return onlyThisMail;
    }
    this.logger.log(`"${mail.subject}" sent to ${mail.to}`);
    await queue.delete(mail.id);
    return true;
  }

  private async tryUrgent(
    mail: Mail,
    label: string,
    devHint: string,
  ): Promise<void> {
    const signal = this.stopping.signal;
    const start = Date.now();
    for (let attempt = 0; ; attempt++) {
      try {
        await this.deliver(mail);
        this.logger.log(`"${label}" sent to ${mail.to}`);
        return;
      } catch (error) {
        if (attempt === 0) {
          this.showInDevelopment(devHint);
        }
        const pause = URGENT_WAITS_MS[attempt];
        const isLast =
          pause === undefined ||
          Date.now() - start + pause > URGENT_TIME_MS ||
          isWrongAddress(error) ||
          signal.aborted;
        if (isLast) {
          this.logger.error(
            `Could not send "${label}" to ${mail.to}: ${(error as Error).message}`,
          );
          return;
        }
        await wait(pause, undefined, { signal }).catch(() => {});
      }
    }
  }

  private async deliver({ to, subject, text, html }: Mail): Promise<void> {
    await this.transport.sendMail({ to, subject, text, html });
  }

  private showInDevelopment(hint: string): void {
    if (hint && this.configService.get<string>('NODE_ENV') === 'development') {
      this.logger.warn(`Development only, ${hint}`);
    }
  }

  private pick(list: number[], count: number): number {
    return list[Math.min(count, list.length) - 1];
  }

  private async waitUntilStop(work: Promise<unknown>): Promise<void> {
    const timer = new AbortController();
    const left = Math.max(this.stopAt - Date.now(), 0);
    await Promise.race([
      work,
      wait(left, undefined, { signal: timer.signal }).catch(() => {}),
    ]);
    timer.abort();
  }
}
