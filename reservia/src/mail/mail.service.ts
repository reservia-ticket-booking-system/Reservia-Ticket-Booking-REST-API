import {
  Inject,
  Injectable,
  Logger,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Transporter } from 'nodemailer';
import { localTime } from '../common/local-time.js';
import { MAIL_TRANSPORT } from './mail.constants.js';

const SHUTDOWN_WAIT_MS = 8000;

export type BookingMail = {
  to: string;
  name: string;
  bookingId: number;
  resourceName: string;
  startsAt: Date;
  amount: number | string;
  ticketNumbers: string[];
};

type EventMail = {
  to: string;
  name: string;
  resourceName: string;
  startsAt: Date;
  reason: string;
};

export type EventRefund = 'none' | 'free' | 'done' | 'later' | 'checking';

@Injectable()
export class MailService implements OnApplicationShutdown {
  private readonly logger = new Logger('MailService');
  private readonly sending = new Set<Promise<unknown>>();

  constructor(
    @Inject(MAIL_TRANSPORT) private readonly transport: Transporter,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationShutdown(): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    await Promise.race([
      Promise.allSettled(this.sending),
      new Promise((resolve) => {
        timer = setTimeout(resolve, SHUTDOWN_WAIT_MS);
      }),
    ]);
    clearTimeout(timer);
    this.transport.close();
  }

  async sendBookingConfirmation(mail: BookingMail): Promise<void> {
    const startsAt = this.time(mail.startsAt);
    const subject = `Reservia booking #${mail.bookingId} confirmed`;
    const text =
      `Hello ${mail.name},\n\n` +
      `Your booking #${mail.bookingId} for ${mail.resourceName} (${startsAt}) is confirmed.\n` +
      `Amount paid: ${this.money(mail.amount)}\n` +
      `Ticket numbers: ${mail.ticketNumbers.join(', ')}\n\n` +
      `Open My tickets on your phone at the entrance and show the code there.\n\nReservia`;
    const html =
      `<p>Hello ${this.escape(mail.name)},</p>` +
      `<p>Your booking <b>#${mail.bookingId}</b> for <b>${this.escape(mail.resourceName)}</b> (${startsAt}) is confirmed.</p>` +
      `<p>Amount paid: <b>${this.money(mail.amount)}</b></p>` +
      `<p>Ticket numbers:</p><ul>` +
      mail.ticketNumbers.map((number) => `<li>${number}</li>`).join('') +
      `</ul><p>Open My tickets on your phone at the entrance and show the code there.</p><p>Reservia</p>`;
    await this.send(mail.to, subject, text, html);
  }

  async sendCancellationNotice(
    mail: BookingMail & { refunded: boolean; refundLater?: boolean },
  ): Promise<void> {
    const startsAt = this.time(mail.startsAt);
    const subject = `Reservia booking #${mail.bookingId} cancelled`;
    const refundLine = mail.refunded
      ? mail.refundLater
        ? `A full refund of ${this.money(mail.amount)} will be sent to your bKash number.`
        : `A full refund of ${this.money(mail.amount)} has been issued.`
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

  async sendEventCancelled(
    mail: EventMail & {
      bookingId: number;
      amount: number;
      refund: EventRefund;
    },
  ): Promise<void> {
    const amount = this.money(mail.amount);
    const refunds: Record<EventRefund, string> = {
      none: 'No payment was taken for this booking. If you already sent money by bKash, send us the transaction ID from your booking and you get it back.',
      free: 'This booking was free, so there is nothing to pay back.',
      done: `A full refund of ${amount} has been issued.`,
      later: `A full refund of ${amount} will be sent to your bKash number.`,
      checking: `We are still checking your bKash payment of ${amount}. When the money came, you get all of it back.`,
    };
    await this.sendLines(mail.to, `${mail.resourceName} is cancelled`, [
      `Hello ${mail.name},`,
      `${mail.resourceName} (${this.time(mail.startsAt)}) is cancelled. Your booking #${mail.bookingId} is not valid any more.`,
      `Reason: ${mail.reason}`,
      refunds[mail.refund],
      'Reservia',
    ]);
  }

  async sendEventPostponed(
    mail: EventMail & { bookingId: number; newStartsAt: Date },
  ): Promise<void> {
    await this.sendLines(mail.to, `${mail.resourceName} has a new date`, [
      `Hello ${mail.name},`,
      `${mail.resourceName} moved from ${this.time(mail.startsAt)} to ${this.time(mail.newStartsAt)}.`,
      `Reason: ${mail.reason}`,
      `Your booking #${mail.bookingId} stays valid for the new date. If you cannot come, cancel it before the new start and you get a full refund.`,
      'Reservia',
    ]);
  }

  async sendCancelRequest(mail: {
    resourceId: number;
    resourceName: string;
    startsAt: Date;
    organizerName: string;
    reason: string;
  }): Promise<void> {
    const to = this.configService.get<string>('PAYMENT_ALERT_EMAIL');
    if (!to) {
      return;
    }
    await this.sendLines(to, `Cancel request for ${mail.resourceName}`, [
      `${mail.organizerName} wants to cancel ${mail.resourceName} (event ${mail.resourceId}, ${this.time(mail.startsAt)}).`,
      `Reason: ${mail.reason}`,
      'Ticket sales are stopped. Cancel the event or reject the request in the admin panel.',
    ]);
  }

  async sendCancelAnswer(
    mail: EventMail & { cancelled: boolean },
  ): Promise<void> {
    await this.sendLines(
      mail.to,
      mail.cancelled
        ? `Your event ${mail.resourceName} is cancelled`
        : `Your cancel request for ${mail.resourceName} was rejected`,
      [
        `Hello ${mail.name},`,
        mail.cancelled
          ? `An admin cancelled ${mail.resourceName} (${this.time(mail.startsAt)}). Everyone with a booking gets a mail.`
          : `${mail.resourceName} (${this.time(mail.startsAt)}) goes on. Ticket sales are still stopped, switch them on again when you are ready.`,
        `Reason: ${mail.reason}`,
        'Reservia',
      ],
    );
  }

  async sendWelcome(to: string, name: string): Promise<void> {
    const subject = 'Welcome to Reservia';
    const text = `Hello ${name},\n\nYour Reservia account is ready. You can now browse events, hold seats and book tickets.\n\nReservia`;
    const html = `<p>Hello ${this.escape(name)},</p><p>Your Reservia account is ready. You can now browse events, hold seats and book tickets.</p><p>Reservia</p>`;
    await this.send(to, subject, text, html);
  }

  async sendPaymentAlert(mail: {
    bookingId: number;
    amount: number | string;
    transactionId: string;
    senderNumber: string;
    seatsHeld: boolean;
  }): Promise<void> {
    const to = this.configService.get<string>('PAYMENT_ALERT_EMAIL');
    if (!to) {
      return;
    }
    const seats = mail.seatsHeld
      ? 'The seats are kept until you decide or the time runs out.'
      : 'The seats could not be kept, the money may have to go back.';
    const lines = [
      `Booking #${mail.bookingId}: ${this.money(mail.amount)} taka by bKash.`,
      `Transaction ID: ${mail.transactionId}`,
      `Sender: ${mail.senderNumber}`,
      seats,
      'Check your bKash account, then confirm or reject it in the admin panel.',
    ];
    await this.send(
      to,
      `Check the payment of booking #${mail.bookingId}`,
      lines.join('\n'),
      lines.map((line) => `<p>${this.escape(line)}</p>`).join(''),
    );
  }

  async sendPaymentRejected(mail: {
    to: string;
    name: string;
    bookingId: number;
    amount: number | string;
    reason: string;
    refund: boolean;
  }): Promise<void> {
    const next = mail.refund
      ? `The booking is cancelled and ${this.money(mail.amount)} taka will be sent back to your bKash number.`
      : 'Check the transaction ID and send it again from your booking.';
    const lines = [
      `Hello ${mail.name},`,
      `We could not accept the payment of booking #${mail.bookingId}.`,
      `Reason: ${mail.reason}`,
      next,
      'Reservia',
    ];
    await this.send(
      mail.to,
      `Payment of booking #${mail.bookingId} was not accepted`,
      lines.join('\n\n'),
      lines.map((line) => `<p>${this.escape(line)}</p>`).join(''),
    );
  }

  async sendEmailCode(mail: {
    to: string;
    name: string;
    code: string;
    minutes: number;
  }): Promise<void> {
    const subject = `${mail.code} is your Reservia code`;
    const text =
      `Hello ${mail.name},\n\n` +
      `Your verification code is ${mail.code}. It works for ${mail.minutes} minutes.\n\n` +
      `If you did not register at Reservia, ignore this mail.\n\nReservia`;
    const html =
      `<p>Hello ${this.escape(mail.name)},</p>` +
      `<p>Your verification code is <b style="font-size:24px;letter-spacing:4px">${mail.code}</b></p>` +
      `<p>It works for ${mail.minutes} minutes. If you did not register at Reservia, ignore this mail.</p><p>Reservia</p>`;
    const sent = await this.send(mail.to, subject, text, html, 'Email code');
    if (!sent && this.configService.get<string>('NODE_ENV') === 'development') {
      this.logger.warn(`Development only, code for ${mail.to}: ${mail.code}`);
    }
  }

  async sendLoginLocked(mail: {
    to: string;
    name: string;
    minutes: number;
  }): Promise<void> {
    const base = this.configService
      .get<string>('FRONTEND_URL', 'http://localhost:3001')
      .replace(/\/+$/, '');
    const lines = [
      `Hello ${mail.name},`,
      `Someone typed a wrong password for your account many times. Login with a password is closed for ${mail.minutes} minutes.`,
      `If it was you, wait or set a new password: ${base}/forgot-password`,
      'If it was not you, nobody got in. Make sure that your password is long and not used on another site.',
      'Reservia',
    ];
    await this.send(
      mail.to,
      'Too many wrong passwords on your Reservia account',
      lines.join('\n\n'),
      lines.map((line) => `<p>${this.escape(line)}</p>`).join(''),
    );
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
    if (!sent && this.configService.get<string>('NODE_ENV') === 'development') {
      this.logger.warn(`Development only, reset link: ${mail.link}`);
    }
  }

  private async sendLines(
    to: string,
    subject: string,
    lines: string[],
  ): Promise<void> {
    await this.send(
      to,
      subject,
      lines.join('\n\n'),
      lines.map((line) => `<p>${this.escape(line)}</p>`).join(''),
    );
  }

  private time(date: Date): string {
    return localTime(
      date,
      this.configService.get<string>('APP_TIMEZONE', 'Asia/Dhaka'),
    );
  }

  private money(amount: number | string): string {
    return Number(amount).toFixed(2);
  }

  private async send(
    to: string,
    subject: string,
    text: string,
    html: string,
    label = subject,
  ): Promise<boolean> {
    if (!this.configService.get<string>('MAIL_HOST')) {
      this.logger.warn(`MAIL_HOST is not set; "${label}" was not sent`);
      return false;
    }
    const sending = this.transport.sendMail({ to, subject, text, html });
    this.sending.add(sending);
    try {
      await sending;
      this.logger.log(`"${label}" sent to ${to}`);
      return true;
    } catch (error) {
      this.logger.error(
        `Could not send "${label}" to ${to}: ${(error as Error).message}`,
      );
      return false;
    } finally {
      this.sending.delete(sending);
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
