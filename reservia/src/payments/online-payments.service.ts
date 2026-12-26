import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { Bookings } from '../bookings/entities/bookings.entity.js';
import { AuditAction } from '../common/enums/audit-action.enum.js';
import { BookingStatus } from '../common/enums/booking-status.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import { PaymentMethod } from '../common/enums/payment-method.enum.js';
import { PaymentStatus } from '../common/enums/payment-status.enum.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { MailService } from '../mail/mail.service.js';
import { BookingSeats } from './booking-seats.service.js';
import { OnlinePayments } from './entities/online-payments.entity.js';
import { Payments } from './entities/payments.entity.js';
import { SslCommerz } from './ssl-commerz.service.js';
import type { GatewayPayment } from './ssl-commerz.service.js';
import { TicketIssuer } from './ticket-issuer.service.js';

const MAX_TRIES = 10;
const FIRST_CHECK_MS = 60_000;

@Injectable()
export class OnlinePaymentsService {
  private readonly logger = new Logger('OnlinePayments');

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private readonly sslCommerz: SslCommerz,
    private readonly bookingSeats: BookingSeats,
    private readonly ticketIssuer: TicketIssuer,
    private readonly mailService: MailService,
    private readonly auditService: AuditService,
  ) {}

  async start(bookingId: number, user: JwtPayload): Promise<{ url: string }> {
    if (!this.sslCommerz.isOn) {
      throw new ServiceUnavailableException('Online payment is not set up', {
        errorCode: ErrorCode.OnlinePaymentOff,
      });
    }
    const transactionId = `RSV${randomBytes(12).toString('hex').toUpperCase()}`;
    const { booking, count } = await this.dataSource.transaction((manager) =>
      this.prepare(manager, bookingId, transactionId, user),
    );
    const site = this.configService
      .getOrThrow<string>('FRONTEND_URL')
      .replace(/\/+$/, '');

    try {
      const url = await this.sslCommerz.start({
        transactionId: transactionId,
        amount: Number(booking.totalAmount),
        returnUrl: `${site}/api/payments/online/${transactionId}`,
        customer: {
          name: booking.user.name,
          email: booking.user.email,
          phone: booking.user.phoneNumber,
        },
        product: {
          name: booking.resource.name,
          category: booking.resource.type,
          count: count,
        },
      });
      return { url };
    } catch (error) {
      this.logger.error(
        `Could not start a payment for booking ${bookingId}: ${(error as Error).message}`,
      );
      await this.dataSource
        .getRepository(OnlinePayments)
        .update({ transactionId }, { nextCheckAt: null });
      throw new ServiceUnavailableException(
        'The payment page could not be opened, please try again',
        { errorCode: ErrorCode.OnlinePaymentNotStarted },
      );
    }
  }

  async check(
    transactionId: string,
    validationId?: string,
  ): Promise<{ bookingId: number; isPaid: boolean }> {
    const started = await this.dataSource
      .getRepository(OnlinePayments)
      .findOne({ where: { transactionId }, relations: { booking: true } });
    if (!started) {
      throw new NotFoundException('This payment does not exist');
    }
    const bookingId = started.booking.id;
    if (await this.isSettled(this.dataSource.manager, transactionId)) {
      return { bookingId, isPaid: true };
    }

    const paid = await this.askGateway(transactionId, validationId);
    if (paid) {
      await this.dataSource.transaction((manager) =>
        this.settle(manager, started, paid),
      );
    }
    return { bookingId, isPaid: paid !== null };
  }

  private async askGateway(
    transactionId: string,
    validationId?: string,
  ): Promise<GatewayPayment | null> {
    try {
      const paid = validationId
        ? await this.sslCommerz.find(transactionId, validationId)
        : null;
      return paid ?? (await this.sslCommerz.find(transactionId));
    } catch (error) {
      this.logger.warn(
        `Could not check ${transactionId}, it is tried again: ${(error as Error).message}`,
      );
      return null;
    }
  }

  private async prepare(
    manager: EntityManager,
    bookingId: number,
    transactionId: string,
    user: JwtPayload,
  ): Promise<{ booking: Bookings; count: number }> {
    const booking = await this.bookingSeats.lockBooking(manager, bookingId);
    if (booking.user.id !== user.id) {
      throw new ForbiddenException('You can only pay for your own bookings', {
        errorCode: ErrorCode.NotYours,
      });
    }
    if (booking.status !== BookingStatus.Pending) {
      throw new ConflictException(
        `Booking with id ${booking.id} is ${booking.status} and cannot be paid`,
        { errorCode: ErrorCode.BookingNotPayable },
      );
    }
    if (Number(booking.totalAmount) <= 0) {
      throw new ConflictException('This booking is free, no money is needed', {
        errorCode: ErrorCode.BookingFree,
      });
    }
    const holds = await this.bookingSeats.take(manager, booking, false);
    const now = new Date();
    if (!holds || holds.some((hold) => new Date(hold.expiresAt) <= now)) {
      throw new ConflictException('The time to pay this booking is over', {
        errorCode: ErrorCode.BookingExpired,
      });
    }
    const tries = await manager.countBy(OnlinePayments, {
      booking: { id: booking.id },
    });
    if (tries >= MAX_TRIES) {
      throw new ConflictException('This booking has too many payment tries', {
        errorCode: ErrorCode.TooManyWaitingPayments,
      });
    }
    if (tries === 0) {
      const minutes = Number(
        this.configService.get('HOLD_DURATION_MINUTES') ?? 15,
      );
      await this.bookingSeats.keep(
        manager,
        holds,
        new Date(now.getTime() + minutes * 60_000),
      );
    }
    await manager.insert(OnlinePayments, {
      booking: { id: booking.id },
      transactionId: transactionId,
      amount: booking.totalAmount,
      nextCheckAt: new Date(now.getTime() + FIRST_CHECK_MS),
    });
    return { booking, count: holds.length };
  }

  private async settle(
    manager: EntityManager,
    started: OnlinePayments,
    paid: GatewayPayment,
  ): Promise<void> {
    const { transactionId, amount } = started;
    const booking = await this.bookingSeats.lockBooking(
      manager,
      started.booking.id,
    );
    if (await this.isSettled(manager, transactionId)) {
      return;
    }
    await manager.update(OnlinePayments, started.id, { nextCheckAt: null });

    const isOpen = [BookingStatus.Pending, BookingStatus.Expired].includes(
      booking.status,
    );
    const holds = isOpen
      ? await this.bookingSeats.take(manager, booking, false)
      : null;
    if (!holds) {
      await this.sendMoneyBack(manager, booking, started, isOpen);
      return;
    }

    const doubt = this.doubtAbout(paid, amount);
    if (doubt) {
      const hours = Number(
        this.configService.get('PAYMENT_REVIEW_HOURS') ?? 12,
      );
      const until = Math.min(
        Date.now() + hours * 3_600_000,
        new Date(booking.resource.startsAt).getTime(),
      );
      await this.bookingSeats.keep(manager, holds, new Date(until));
      await this.save(manager, started, PaymentStatus.Pending, doubt);
      await manager.update(Bookings, booking.id, {
        status: BookingStatus.Review,
      });
      await this.mailService.sendOnlinePaymentAlert(
        { bookingId: booking.id, amount, transactionId, reason: doubt },
        manager,
      );
      return;
    }

    await this.bookingSeats.keep(manager, holds, new Date(Date.now() + 60_000));
    await this.save(manager, started, PaymentStatus.Completed);
    const tickets = await this.ticketIssuer.issue(manager, booking, holds);
    await this.mailService.sendBookingConfirmation(
      {
        to: booking.user.email,
        name: booking.user.name,
        bookingId: booking.id,
        resourceName: booking.resource.name,
        startsAt: booking.resource.startsAt,
        amount: booking.totalAmount,
        ticketNumbers: tickets.map((ticket) => ticket.ticketNumber),
      },
      manager,
    );
  }

  private async sendMoneyBack(
    manager: EntityManager,
    booking: Bookings,
    started: OnlinePayments,
    isOpen: boolean,
  ): Promise<void> {
    const reason = isOpen
      ? 'The payment came too late and the seats are gone.'
      : `The booking was already ${booking.status} when the payment came.`;
    await this.save(manager, started, PaymentStatus.RefundDue, reason);
    if (isOpen) {
      await manager.update(
        SeatHolds,
        { bookingId: booking.id, status: HoldStatus.Active },
        { status: HoldStatus.Cancelled },
      );
      await manager.update(Bookings, booking.id, {
        status: BookingStatus.Cancelled,
      });
    }
    const { amount, transactionId } = started;
    await this.mailService.sendMoneyComesBack(
      {
        to: booking.user.email,
        name: booking.user.name,
        bookingId: booking.id,
        amount: amount,
        reason: reason,
      },
      manager,
    );
    await this.mailService.sendOnlinePaymentAlert(
      { bookingId: booking.id, amount, transactionId, reason },
      manager,
    );
  }

  private async save(
    manager: EntityManager,
    started: OnlinePayments,
    status: PaymentStatus,
    note: string | null = null,
  ): Promise<void> {
    const payment = await manager.save(
      manager.create(Payments, {
        booking: { id: started.booking.id },
        amount: started.amount,
        paymentMethod: PaymentMethod.SslCommerz,
        transactionId: started.transactionId,
        senderNumber: null,
        status: status,
        note: note,
        paidAt: status === PaymentStatus.Pending ? null : new Date(),
      }),
    );
    await this.auditService.writeLog(
      {
        userId: null,
        action: AuditAction.Create,
        entityName: 'payments',
        entityId: payment.id,
        newValues: {
          status: status,
          amount: started.amount,
          transactionId: started.transactionId,
          ...(note ? { reason: note } : {}),
        },
      },
      manager,
    );
  }

  private doubtAbout(paid: GatewayPayment, amount: number): string | null {
    const isRightAmount =
      paid.currency === 'BDT' &&
      Math.round(paid.amount * 100) === Math.round(Number(amount) * 100);
    if (!isRightAmount) {
      return `SSLCommerz shows ${paid.amount} ${paid.currency} instead of ${amount} BDT.`;
    }
    return paid.isRisky ? 'SSLCommerz marked this payment as risky.' : null;
  }

  private async isSettled(
    manager: EntityManager,
    transactionId: string,
  ): Promise<boolean> {
    return await manager.existsBy(Payments, {
      transactionId: transactionId,
      paymentMethod: PaymentMethod.SslCommerz,
    });
  }
}
