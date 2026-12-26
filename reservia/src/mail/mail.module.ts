import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTransport } from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { MAIL_TRANSPORT } from './mail.constants.js';
import { MailQueue } from './mail-queue.service.js';
import { MailSender } from './mail-sender.service.js';
import { MailService } from './mail.service.js';
import { QueuedMails } from './entities/queued-mails.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([QueuedMails])],
  providers: [
    MailService,
    MailQueue,
    MailSender,
    {
      provide: MAIL_TRANSPORT,
      inject: [ConfigService],
      useFactory: (config: ConfigService): Transporter =>
        createTransport(
          {
            pool: true,
            host: config.get<string>('MAIL_HOST'),
            port: Number(config.get('MAIL_PORT') ?? 2525),
            connectionTimeout: 10_000,
            greetingTimeout: 10_000,
            socketTimeout: 60_000,
            rateDelta: 1000,
            rateLimit: Number(config.getOrThrow('MAIL_PER_SECOND')),
            auth: {
              user: config.get<string>('MAIL_USER'),
              pass: config.get<string>('MAIL_PASSWORD'),
            },
          },
          {
            from:
              config.get<string>('MAIL_FROM') ??
              'Reservia <no-reply@reservia.test>',
          },
        ),
    },
  ],
  exports: [MailService],
})
export class MailModule {}
