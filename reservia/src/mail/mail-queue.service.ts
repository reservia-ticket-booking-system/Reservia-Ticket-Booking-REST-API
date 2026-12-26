import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EntityManager } from 'typeorm';
import { QueuedMails } from './entities/queued-mails.entity.js';

export type Mail = Pick<QueuedMails, 'to' | 'subject' | 'text' | 'html'>;

const ROWS_AT_ONCE = 500;

@Injectable()
export class MailQueue {
  private readonly logger = new Logger('MailQueue');

  constructor(private readonly configService: ConfigService) {}

  async add(mails: Mail[], manager: EntityManager): Promise<void> {
    if (mails.length === 0) {
      return;
    }
    if (!this.configService.get<string>('MAIL_HOST')) {
      this.logger.warn(
        `MAIL_HOST is not set; "${mails[0].subject}" was not sent (${mails.length})`,
      );
      return;
    }
    for (let i = 0; i < mails.length; i += ROWS_AT_ONCE) {
      await manager
        .createQueryBuilder()
        .insert()
        .into(QueuedMails)
        .values(mails.slice(i, i + ROWS_AT_ONCE))
        .updateEntity(false)
        .execute();
    }
  }
}
