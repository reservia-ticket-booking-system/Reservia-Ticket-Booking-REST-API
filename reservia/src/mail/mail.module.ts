import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { MAIL_TRANSPORT } from './mail.constants.js';
import { MailService } from './mail.service.js';

@Module({
  providers: [
    MailService,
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
