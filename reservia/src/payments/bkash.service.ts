import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, In, MoreThan, Not, QueryFailedError } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { Payments } from './entities/payments.entity.js';
import { BkashPaymentDto } from './dtos/bkash-payment.dto.js';
import { RejectPaymentDto } from './dtos/reject-payment.dto.js';
import { PaymentsService } from './payments.service.js';
import { BookingSeats } from './booking-seats.service.js';
import { SslCommerz } from './ssl-commerz.service.js';
import { TicketIssuer } from './ticket-issuer.service.js';
import { Users } from '../users/entities/users.entity.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import { AuditAction } from '../common/enums/audit-action.enum.js';
import { Bookings } from '../bookings/entities/bookings.entity.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { BookingStatus } from '../common/enums/booking-status.enum.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import {
  PaymentMethod,
  REAL_MONEY,
} from '../common/enums/payment-method.enum.js';
import { PaymentStatus } from '../common/enums/payment-status.enum.js';
import { MailService } from '../mail/mail.service.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

const MAX_WAITING_PAYMENTS = 3;

@Injectable()
export class BkashService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private readonly paymentsService: PaymentsService,
    private readonly bookingSeats: BookingSeats,
    private readonly ticketIssuer: TicketIssuer,
    private readonly mailService: MailService,
    private readonly sslCommerz: SslCommerz,
    private readonly auditService: AuditService,
  ) {}

  getMethods() {
    const number = this.number();
    const isMerchant =
      this.configService.get<string>('BKASH_ACCOUNT_TYPE') === 'merchant';
    return {
      bkash: {
        enabled: number !== '',
        number: number || null,
        action: isMerchant ? 'Payment' : 'Send Money',
        reviewHours: this.reviewHours(),
      },
      online: { enabled: this.sslCommerz.isOn, isTest: this.sslCommerz.isTest },
      mock: { enabled: this.paymentsService.isMockAllowed() },
    };
  }

  async submit(
    details: BkashPaymentDto,
    user: JwtPayload,
  ): Promise<Payments & { seatsHeld: boolean }> {
    if (!this.number()) {
      throw new ServiceUnavailableException('bKash payment is not set up', {
        errorCode: ErrorCode.BkashOff,
      });
    }

    const { paymentId, seatsHeld } = await this.run(async (manager) => {
      const booking = await this.bookingSeats.lockBooking(
        manager,
        details.bookingId,
      );
      if (booking.user.id !== user.id) {
        throw new ForbiddenException('You can only pay for your own bookings', {
          errorCode: ErrorCode.NotYours,
        });
      }
      if (
        booking.status !== BookingStatus.Pending &&
        booking.status !== BookingStatus.Expired &&
        !(await this.isUnpaidOfCancelledEvent(manager, booking))
      ) {
        throw new ConflictException(
          `Booking with id ${booking.id} is ${booking.status} and cannot be paid`,
          { errorCode: ErrorCode.BookingNotPayable },
        );
      }
      if (Number(booking.totalAmount) <= 0) {
        throw new ConflictException(
          'This booking is free, no money is needed',
          { errorCode: ErrorCode.BookingFree },
        );
      }
      await manager.findOne(Users, {
        where: { id: user.id },
        lock: { mode: 'pessimistic_write' },
      });
      const waiting = await manager.count(Payments, {
        where: {
          booking: { user: { id: user.id } },
          status: PaymentStatus.Pending,
        },
      });
      if (waiting >= MAX_WAITING_PAYMENTS) {
        throw new ConflictException(
          `You already have ${waiting} payments waiting for a check`,
          { errorCode: ErrorCode.TooManyWaitingPayments },
        );
      }

      const holds = await this.bookingSeats.take(manager, booking, true);
      if (holds) {
        const until = Math.min(
          Date.now() + this.reviewHours() * 3_600_000,
          new Date(booking.resource.startsAt).getTime(),
        );
        await this.bookingSeats.keep(manager, holds, new Date(until));
      }
      const payment = await manager.save(
        manager.create(Payments, {
          booking: { id: booking.id },
          amount: booking.totalAmount,
          paymentMethod: PaymentMethod.Bkash,
          transactionId: details.transactionId,
          senderNumber: details.senderNumber,
          status: PaymentStatus.Pending,
          paidAt: null,
        }),
      );
      await manager.update(Bookings, booking.id, {
        status: BookingStatus.Review,
      });
      await this.mailService.sendPaymentAlert(
        {
          bookingId: booking.id,
          amount: booking.totalAmount,
          transactionId: details.transactionId,
          senderNumber: details.senderNumber,
          seatsHeld: holds !== null,
        },
        manager,
      );
      return { paymentId: payment.id, seatsHeld: holds !== null };
    });

    const payment = await this.paymentsService.findPayment(paymentId);
    return Object.assign(payment, { seatsHeld: seatsHeld });
  }

  async confirm(
    paymentId: number,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<Payments> {
    await this.run(async (manager) => {
      const { payment, booking } = await this.lockPayment(manager, paymentId);
      this.checkStatus(payment, PaymentStatus.Pending);
      const holds = await this.bookingSeats.take(manager, booking, false);
      if (!holds) {
        throw new ConflictException(
          'The seats of this booking are no longer free; reject the payment with moneyReceived and send the money back',
          { errorCode: ErrorCode.SeatsLost },
        );
      }
      await this.bookingSeats.keep(
        manager,
        holds,
        new Date(Date.now() + 60_000),
      );
      await manager.update(Payments, payment.id, {
        status: PaymentStatus.Completed,
        paidAt: new Date(),
      });
      await this.writeLog(
        manager,
        payment,
        AuditAction.Confirm,
        user,
        context,
        {
          status: PaymentStatus.Completed,
        },
      );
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
    });
    return await this.paymentsService.findPayment(paymentId);
  }

  async reject(
    paymentId: number,
    details: RejectPaymentDto,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<Payments> {
    await this.run(async (manager) => {
      const { payment, booking } = await this.lockPayment(manager, paymentId);
      this.checkStatus(payment, PaymentStatus.Pending);
      const moneyReceived =
        details.moneyReceived === true ||
        payment.paymentMethod === PaymentMethod.SslCommerz;
      await manager.update(Payments, payment.id, {
        status: moneyReceived
          ? PaymentStatus.RefundDue
          : PaymentStatus.Rejected,
        paidAt: moneyReceived ? new Date() : null,
        note: details.reason,
      });
      await this.writeLog(manager, payment, AuditAction.Reject, user, context, {
        status: moneyReceived
          ? PaymentStatus.RefundDue
          : PaymentStatus.Rejected,
        reason: details.reason,
      });
      const active = {
        bookingId: booking.id,
        status: HoldStatus.Active,
      };
      if (moneyReceived) {
        await manager.update(SeatHolds, active, {
          status: HoldStatus.Cancelled,
        });
      } else {
        const minutes = Number(
          this.configService.get('HOLD_DURATION_MINUTES') ?? 15,
        );
        await manager.update(
          SeatHolds,
          { ...active, expiresAt: MoreThan(new Date()) },
          { expiresAt: new Date(Date.now() + minutes * 60_000) },
        );
      }
      await manager.update(Bookings, booking.id, {
        status: moneyReceived ? BookingStatus.Cancelled : BookingStatus.Pending,
      });
      await this.mailService.sendPaymentRejected(
        {
          to: booking.user.email,
          name: booking.user.name,
          bookingId: booking.id,
          amount: booking.totalAmount,
          reason: details.reason,
          refund: moneyReceived,
        },
        manager,
      );
    });
    return await this.paymentsService.findPayment(paymentId);
  }

  async markRefunded(
    paymentId: number,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<Payments> {
    await this.run(async (manager) => {
      const { payment } = await this.lockPayment(manager, paymentId);
      this.checkStatus(payment, PaymentStatus.RefundDue);
      await manager.update(Payments, payment.id, {
        status: PaymentStatus.Refunded,
      });
      await this.writeLog(manager, payment, AuditAction.Refund, user, context, {
        status: PaymentStatus.Refunded,
      });
    });
    return await this.paymentsService.findPayment(paymentId);
  }

  private async writeLog(
    manager: EntityManager,
    payment: Payments,
    action: AuditAction,
    user: JwtPayload,
    context: AuditContext,
    newValues: Record<string, unknown>,
  ): Promise<void> {
    await this.auditService.writeLog(
      {
        userId: user.id,
        action: action,
        entityName: 'payments',
        entityId: payment.id,
        oldValues: { status: payment.status },
        newValues: {
          ...newValues,
          amount: payment.amount,
          transactionId: payment.transactionId,
        },
        context: context,
      },
      manager,
    );
  }

  private async lockPayment(
    manager: EntityManager,
    paymentId: number,
  ): Promise<{ payment: Payments; booking: Bookings }> {
    const found = await manager.findOne(Payments, {
      where: { id: paymentId },
      relations: { booking: true },
    });
    if (!found) {
      throw new NotFoundException(`Payment with id ${paymentId} not found`);
    }
    const booking = await this.bookingSeats.lockBooking(
      manager,
      found.booking.id,
    );
    const payment = await manager.findOneByOrFail(Payments, { id: paymentId });
    return { payment: payment, booking: booking };
  }

  private async isUnpaidOfCancelledEvent(
    manager: EntityManager,
    booking: Bookings,
  ): Promise<boolean> {
    if (
      booking.status !== BookingStatus.Cancelled ||
      !booking.resource.cancelledAt
    ) {
      return false;
    }
    return !(await manager.existsBy(Payments, {
      booking: { id: booking.id },
      status: Not(In([PaymentStatus.Failed, PaymentStatus.Rejected])),
    }));
  }

  private checkStatus(payment: Payments, wanted: PaymentStatus): void {
    if (
      !REAL_MONEY.includes(payment.paymentMethod) ||
      payment.status !== wanted
    ) {
      throw new ConflictException(
        `Payment with id ${payment.id} is ${payment.status}, not ${wanted}`,
        { errorCode: ErrorCode.PaymentAlreadyChecked },
      );
    }
  }

  private async run<T>(
    work: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.dataSource.transaction(work);
    } catch (error) {
      const failed = error as { code?: string; constraint?: string };
      if (
        error instanceof QueryFailedError &&
        failed.code === '23505' &&
        failed.constraint === 'uq_payments_transaction_id'
      ) {
        throw new ConflictException('This transaction ID was already used', {
          errorCode: ErrorCode.TransactionIdUsed,
        });
      }
      throw error;
    }
  }

  private number(): string {
    return this.configService.get<string>('BKASH_NUMBER', '');
  }

  private reviewHours(): number {
    return Number(this.configService.get('PAYMENT_REVIEW_HOURS') ?? 12);
  }
}
