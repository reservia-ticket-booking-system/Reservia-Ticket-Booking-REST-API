import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';

export type BookingMail = {
  to: string;
  name: string;
  bookingId: number;
  resourceName: string;
  startsAt: Date;
  amount: number | string;
  ticketNumbers: string[];
};

@Injectable()
export class MailService {
  private readonly logger = new Logger('MailService');

  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) {}

  async sendBookingConfirmation(mail: BookingMail): Promise<void> {
    const startsAt = new Date(mail.startsAt).toUTCString();
    const subject = `Reservia booking #${mail.bookingId} confirmed`;
    const text =
      `Hello ${mail.name},\n\n` +
      `Your booking #${mail.bookingId} for ${mail.resourceName} (${startsAt}) is confirmed.\n` +
      `Amount paid: ${mail.amount}\n` +
      `Ticket numbers: ${mail.ticketNumbers.join(', ')}\n\n` +
      `Show your ticket number at the entrance.\n\nReservia`;
    const html =
      `<p>Hello ${this.escape(mail.name)},</p>` +
      `<p>Your booking <b>#${mail.bookingId}</b> for <b>${this.escape(mail.resourceName)}</b> (${startsAt}) is confirmed.</p>` +
      `<p>Amount paid: <b>${mail.amount}</b></p>` +
      `<p>Ticket numbers:</p><ul>` +
      mail.ticketNumbers.map((number) => `<li>${number}</li>`).join('') +
      `</ul><p>Show your ticket number at the entrance.</p><p>Reservia</p>`;
    await this.send(mail.to, subject, text, html);
  }

  async sendCancellationNotice(
    mail: BookingMail & { refunded: boolean },
  ): Promise<void> {
    const startsAt = new Date(mail.startsAt).toUTCString();
    const subject = `Reservia booking #${mail.bookingId} cancelled`;
    const refundLine = mail.refunded
      ? `A full refund of ${mail.amount} has been issued.`
      : 'No payment was taken for this booking.';
    const ticketLine =
      mail.ticketNumbers.length > 0
        ? `Cancelled tickets: ${mail.ticketNumbers.join(', ')}`
        : '';
    const text =
      `Hello ${mail.name},\n\n` +
      `Your booking #${mail.bookingId} for ${mail.resourceName} (${startsAt}) has been cancelled.\n` +
      `${refundLine}\n${ticketLine}\n\nReservia`;
    const html =
      `<p>Hello ${this.escape(mail.name)},</p>` +
      `<p>Your booking <b>#${mail.bookingId}</b> for <b>${this.escape(mail.resourceName)}</b> (${startsAt}) has been cancelled.</p>` +
      `<p>${refundLine}</p>` +
      (ticketLine ? `<p>${ticketLine}</p>` : '') +
      `<p>Reservia</p>`;
    await this.send(mail.to, subject, text, html);
  }

  async sendWelcome(to: string, name: string): Promise<void> {
    const subject = 'Welcome to Reservia';
    const text = `Hello ${name},\n\nYour Reservia account is ready. You can now browse events, hold seats and book tickets.\n\nReservia`;
    const html = `<p>Hello ${this.escape(name)},</p><p>Your Reservia account is ready. You can now browse events, hold seats and book tickets.</p><p>Reservia</p>`;
    await this.send(to, subject, text, html);
  }

  async sendPasswordReset(mail: {
    to: string;
    name: string;
    link: string;
    minutes: number;
  }): Promise<void> {
    const subject = 'Reset your Reservia password';
    const text =
      `Hello ${mail.name},\n\n` +
      `Open this link to set a new password. It works once, for ${mail.minutes} minutes:\n${mail.link}\n\n` +
      `If you did not ask for this, ignore this mail.\n\nReservia`;
    const html =
      `<p>Hello ${this.escape(mail.name)},</p>` +
      `<p><a href="${this.escape(mail.link)}">Set a new password</a>. The link works once, for ${mail.minutes} minutes.</p>` +
      `<p>If you did not ask for this, ignore this mail.</p><p>Reservia</p>`;
    const sent = await this.send(mail.to, subject, text, html);
    if (
      !sent &&
      this.configService.get<string>('NODE_ENV') === 'development'
    ) {
      this.logger.warn(`Development only, reset link: ${mail.link}`);
    }
  }

  private async send(
    to: string,
    subject: string,
    text: string,
    html: string,
  ): Promise<boolean> {
    if (!this.configService.get<string>('MAIL_HOST')) {
      this.logger.warn(`MAIL_HOST is not set; "${subject}" was not sent`);
      return false;
    }
    try {
      await this.mailerService.sendMail({ to, subject, text, html });
      this.logger.log(`"${subject}" sent to ${to}`);
      return true;
    } catch (error) {
      this.logger.error(
        `Could not send "${subject}" to ${to}: ${(error as Error).message}`,
      );
      return false;
    }
  }

  private escape(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
