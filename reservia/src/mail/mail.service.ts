import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EntityManager } from 'typeorm';
import { localTime } from '../common/local-time.js';
import { MailQueue } from './mail-queue.service.js';
import type { Mail } from './mail-queue.service.js';
import { MailSender } from './mail-sender.service.js';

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

type EventCancelledMail = EventMail & {
  bookingId: number;
  amount: number;
  refund: EventRefund;
};

type OrganizerRequestMail = {
  admins: string[];
  email: string;
  organizationName: string;
  phoneNumber: string;
  description: string;
};

type EventPostponedMail = EventMail & { bookingId: number; newStartsAt: Date };

@Injectable()
export class MailService {
  constructor(
    private readonly queue: MailQueue,
    private readonly sender: MailSender,
    private readonly configService: ConfigService,
  ) {}

  async sendBookingConfirmation(
    mail: BookingMail,
    manager: EntityManager,
  ): Promise<void> {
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
    await this.queue.add([{ to: mail.to, subject, text, html }], manager);
  }

  async sendCancellationNotice(
    mail: BookingMail & { refunded: boolean; refundLater?: boolean },
    manager: EntityManager,
  ): Promise<void> {
    const startsAt = this.time(mail.startsAt);
    const subject = `Reservia booking #${mail.bookingId} cancelled`;
    const refundLine = mail.refunded
      ? mail.refundLater
        ? `A full refund of ${this.money(mail.amount)} will be sent back the way you paid.`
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
    await this.queue.add([{ to: mail.to, subject, text, html }], manager);
  }

  async sendEventCancelled(
    mails: EventCancelledMail[],
    manager: EntityManager,
  ): Promise<void> {
    await this.queue.add(
      mails.map((mail) => this.eventCancelled(mail)),
      manager,
    );
  }

  async sendEventPostponed(
    mails: EventPostponedMail[],
    manager: EntityManager,
  ): Promise<void> {
    await this.queue.add(
      mails.map((mail) =>
        this.inLines(mail.to, `${mail.resourceName} has a new date`, [
          `Hello ${mail.name},`,
          `${mail.resourceName} moved from ${this.time(mail.startsAt)} to ${this.time(mail.newStartsAt)}.`,
          `Reason: ${mail.reason}`,
          `Your booking #${mail.bookingId} stays valid for the new date. If you cannot come, cancel it before the new start and you get a full refund.`,
          'Reservia',
        ]),
      ),
      manager,
    );
  }

  async sendCancelRequest(
    mail: {
      resourceId: number;
      resourceName: string;
      startsAt: Date;
      organizerName: string;
      reason: string;
    },
    manager: EntityManager,
  ): Promise<void> {
    const to = this.configService.get<string>('PAYMENT_ALERT_EMAIL');
    if (!to) {
      return;
    }
    await this.sendLines(
      to,
      `Cancel request for ${mail.resourceName}`,
      [
        `${mail.organizerName} wants to cancel ${mail.resourceName} (event ${mail.resourceId}, ${this.time(mail.startsAt)}).`,
        `Reason: ${mail.reason}`,
        'Ticket sales are stopped. Cancel the event or reject the request in the admin panel.',
      ],
      manager,
    );
  }

  async sendCancelAnswer(
    mail: EventMail & { cancelled: boolean },
    manager: EntityManager,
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
      manager,
    );
  }

  async sendOrganizerRequest(
    mail: OrganizerRequestMail,
    manager: EntityManager,
  ): Promise<void> {
    const lines = [
      `${mail.organizationName} wants to sell tickets on Reservia.`,
      `Email: ${mail.email}`,
      `Phone: ${mail.phoneNumber}`,
      `What they organize: ${mail.description}`,
      `Approve or reject it here: ${this.website()}/admin/organizer-requests`,
    ];
    await this.queue.add(
      mail.admins.map((to) =>
        this.inLines(
          to,
          `${mail.organizationName} wants to be an organizer`,
          lines,
        ),
      ),
      manager,
    );
  }

  async sendOrganizerAnswer(
    mail: { to: string; organizationName: string } & (
      { passwordLink: string; days: number } | { rejectReason: string }
    ),
    manager: EntityManager,
  ): Promise<void> {
    const [subject, ...answer] =
      'rejectReason' in mail
        ? [
            'Your organizer request was not accepted',
            'We could not accept your request to sell tickets.',
            `Reason: ${mail.rejectReason}`,
            `You can apply again: ${this.website()}/sell`,
          ]
        : [
            'You can sell tickets on Reservia now',
            'Your request is accepted. Choose a password, then log in and make your first event.',
            `Choose your password: ${mail.passwordLink}`,
            `The link works once, for ${mail.days} days. After that, use “Forgot password?” on the login page.`,
          ];
    await this.sendLines(
      mail.to,
      subject,
      [`Hello ${mail.organizationName},`, ...answer, 'Reservia'],
      manager,
    );
  }

  async sendWelcome(
    to: string,
    name: string,
    manager: EntityManager,
  ): Promise<void> {
    const subject = 'Welcome to Reservia';
    const text = `Hello ${name},\n\nYour Reservia account is ready. You can now browse events, hold seats and book tickets.\n\nReservia`;
    const html = `<p>Hello ${this.escape(name)},</p><p>Your Reservia account is ready. You can now browse events, hold seats and book tickets.</p><p>Reservia</p>`;
    await this.queue.add([{ to, subject, text, html }], manager);
  }

  async sendPaymentAlert(
    mail: {
      bookingId: number;
      amount: number | string;
      transactionId: string;
      senderNumber: string;
      seatsHeld: boolean;
    },
    manager: EntityManager,
  ): Promise<void> {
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
    await this.sendLines(
      to,
      `Check the payment of booking #${mail.bookingId}`,
      lines,
      manager,
    );
  }

  async sendOnlinePaymentAlert(
    mail: {
      bookingId: number;
      amount: number | string;
      transactionId: string;
      reason: string;
    },
    manager: EntityManager,
  ): Promise<void> {
    const to = this.configService.get<string>('PAYMENT_ALERT_EMAIL');
    if (!to) {
      return;
    }
    await this.sendLines(
      to,
      `Look at the online payment of booking #${mail.bookingId}`,
      [
        `Booking #${mail.bookingId}: ${this.money(mail.amount)} taka by SSLCommerz.`,
        `Transaction ID: ${mail.transactionId}`,
        mail.reason,
        'Look at it in the SSLCommerz panel and in the admin panel.',
      ],
      manager,
    );
  }

  async sendMoneyComesBack(
    mail: {
      to: string;
      name: string;
      bookingId: number;
      amount: number | string;
      reason: string;
    },
    manager: EntityManager,
  ): Promise<void> {
    await this.sendLines(
      mail.to,
      `Your money for booking #${mail.bookingId} comes back`,
      [
        `Hello ${mail.name},`,
        `We got ${this.money(mail.amount)} taka for booking #${mail.bookingId}, but we cannot use this payment.`,
        `Reason: ${mail.reason}`,
        'You get the full amount back the way you paid.',
        'Reservia',
      ],
      manager,
    );
  }

  async sendPaymentRejected(
    mail: {
      to: string;
      name: string;
      bookingId: number;
      amount: number | string;
      reason: string;
      refund: boolean;
    },
    manager: EntityManager,
  ): Promise<void> {
    const next = mail.refund
      ? `The booking is cancelled and ${this.money(mail.amount)} taka will be sent back the way you paid.`
      : 'Check the transaction ID and send it again from your booking.';
    const lines = [
      `Hello ${mail.name},`,
      `We could not accept the payment of booking #${mail.bookingId}.`,
      `Reason: ${mail.reason}`,
      next,
      'Reservia',
    ];
    await this.sendLines(
      mail.to,
      `Payment of booking #${mail.bookingId} was not accepted`,
      lines,
      manager,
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
    await this.sender.sendNow(
      { to: mail.to, subject, text, html },
      'Email code',
      `code for ${mail.to}: ${mail.code}`,
    );
  }

  async sendLoginLocked(mail: {
    to: string;
    name: string;
    minutes: number;
  }): Promise<void> {
    const lines = [
      `Hello ${mail.name},`,
      `Someone typed a wrong password for your account many times. Login with a password is closed for ${mail.minutes} minutes for everybody who typed a wrong one.`,
      `If it was you, wait or set a new password: ${this.website()}/forgot-password`,
      'If it was not you, nobody got in. Make sure that your password is long and not used on another site.',
      'Reservia',
    ];
    const letter = this.inLines(
      mail.to,
      'Too many wrong passwords on your Reservia account',
      lines,
    );
    await this.sender.sendNow(letter, letter.subject);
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
    await this.sender.sendNow(
      { to: mail.to, subject, text, html },
      subject,
      `reset link: ${mail.link}`,
    );
  }

  private eventCancelled(mail: EventCancelledMail): Mail {
    const amount = this.money(mail.amount);
    const refunds: Record<EventRefund, string> = {
      none: 'No payment was taken for this booking. If you already paid online, the money comes back by itself. If you sent it by bKash, send us the transaction ID from your booking and you get it back.',
      free: 'This booking was free, so there is nothing to pay back.',
      done: `A full refund of ${amount} has been issued.`,
      later: `A full refund of ${amount} will be sent back the way you paid.`,
      checking: `We are still checking your payment of ${amount}. When the money came, you get all of it back.`,
    };
    return this.inLines(mail.to, `${mail.resourceName} is cancelled`, [
      `Hello ${mail.name},`,
      `${mail.resourceName} (${this.time(mail.startsAt)}) is cancelled. Your booking #${mail.bookingId} is not valid any more.`,
      `Reason: ${mail.reason}`,
      refunds[mail.refund],
      'Reservia',
    ]);
  }

  private async sendLines(
    to: string,
    subject: string,
    lines: string[],
    manager: EntityManager,
  ): Promise<void> {
    await this.queue.add([this.inLines(to, subject, lines)], manager);
  }

  private inLines(to: string, subject: string, lines: string[]): Mail {
    return {
      to: to,
      subject: subject,
      text: lines.join('\n\n'),
      html: lines.map((line) => `<p>${this.escape(line)}</p>`).join(''),
    };
  }

  private website(): string {
    return this.configService
      .get<string>('FRONTEND_URL', 'http://localhost:3001')
      .replace(/\/+$/, '');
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

  private escape(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
