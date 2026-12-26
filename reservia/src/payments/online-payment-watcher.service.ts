import {
  BeforeApplicationShutdown,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { setTimeout as wait } from 'node:timers/promises';
import { DataSource } from 'typeorm';
import { OnlinePaymentsService } from './online-payments.service.js';
import { SslCommerz } from './ssl-commerz.service.js';

const LOOK_EVERY_MS = 15_000;
const CHECKS_AT_ONCE = 5;

@Injectable()
export class OnlinePaymentWatcher
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  private readonly logger = new Logger('OnlinePaymentWatcher');
  private readonly stopping = new AbortController();
  private loop: Promise<void> = Promise.resolve();

  constructor(
    private readonly dataSource: DataSource,
    private readonly onlinePayments: OnlinePaymentsService,
    private readonly sslCommerz: SslCommerz,
  ) {}

  onApplicationBootstrap(): void {
    if (this.sslCommerz.isOn) {
      this.loop = this.keepLooking();
    }
  }

  async beforeApplicationShutdown(): Promise<void> {
    this.stopping.abort();
    await this.loop;
  }

  async checkWaiting(): Promise<number> {
    const waiting = await this.reserve();
    await Promise.all(
      waiting.map(({ transactionId }) =>
        this.onlinePayments.check(transactionId),
      ),
    );
    return waiting.length;
  }

  private async keepLooking(): Promise<void> {
    const { signal } = this.stopping;
    while (!signal.aborted) {
      let checked = 0;
      try {
        checked = await this.checkWaiting();
      } catch (error) {
        this.logger.error(
          `Could not check the open payments: ${(error as Error).message}`,
        );
      }
      if (checked < CHECKS_AT_ONCE) {
        await wait(LOOK_EVERY_MS, undefined, { signal }).catch(() => {});
      }
    }
  }

  private async reserve(): Promise<{ transactionId: string }[]> {
    const [rows] = await this.dataSource.query<
      [{ transactionId: string }[], number]
    >(
      `UPDATE online_payments
       SET next_check_at = CASE
         WHEN created_at > now() - interval '30 minutes' THEN now() + interval '1 minute'
         WHEN created_at > now() - interval '2 hours' THEN now() + interval '10 minutes'
         WHEN created_at > now() - interval '1 day' THEN now() + interval '1 hour'
         ELSE NULL
       END
       WHERE id IN (
         SELECT id FROM online_payments WHERE next_check_at <= now()
         ORDER BY next_check_at, id LIMIT $1 FOR UPDATE SKIP LOCKED
       )
       RETURNING transaction_id AS "transactionId"`,
      [CHECKS_AT_ONCE],
    );
    return rows;
  }
}
