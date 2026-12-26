import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { Resources } from './entities/resources.entity.js';
import { PostponeResourceDto } from './dtos/postpone-resource.dto.js';
import { ResourcesService } from './resources.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuditEntry } from '../audit/audit.service.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { Bookings } from '../bookings/entities/bookings.entity.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { MailService } from '../mail/mail.service.js';
import type { EventRefund } from '../mail/mail.service.js';
import { Payments } from '../payments/entities/payments.entity.js';
import { Tickets } from '../tickets/entities/tickets.entity.js';
import { AuditAction } from '../common/enums/audit-action.enum.js';
import { BookingStatus } from '../common/enums/booking-status.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import { REAL_MONEY } from '../common/enums/payment-method.enum.js';
import { PaymentStatus } from '../common/enums/payment-status.enum.js';
import { Role } from '../common/enums/role.enum.js';
import { TicketStatus } from '../common/enums/ticket-status.enum.js';

const NO_REQUEST = { cancelRequestedAt: null, cancelRequestReason: null };

@Injectable()
export class EventStatusService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly resourcesService: ResourcesService,
    private readonly auditService: AuditService,
    private readonly mailService: MailService,
  ) {}

  async postpone(
    id: number,
    details: PostponeResourceDto,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<string> {
    const { startsAt, endsAt, reason } = details;
    const bookings = await this.dataSource.transaction(async (manager) => {
      const event = await this.lockEvent(manager, id, user);
      this.checkNotStarted(event);
      if (startsAt <= new Date(event.startsAt)) {
        throw new BadRequestException(
          'The new start must be later than the old one',
          { errorCode: ErrorCode.StartNotLater },
        );
      }
      this.resourcesService.checkDates(startsAt, endsAt);
      const bookings = await this.lockLiveBookings(manager, id);

      await manager
        .createQueryBuilder()
        .update(Tickets)
        .set({ status: TicketStatus.Issued, usedAt: null })
        .where('booking_id = ANY(:ids)', { ids: bookings.map((b) => b.id) })
        .andWhere('status = :used', { used: TicketStatus.Used })
        .execute();
      await manager.update(Resources, id, {
        startsAt: startsAt,
        endsAt: endsAt,
        postponedAt: new Date(),
        ...NO_REQUEST,
      });
      await this.auditService.writeLog(
        {
          userId: user.id,
          action: AuditAction.Update,
          entityName: 'resources',
          entityId: id,
          oldValues: { startsAt: event.startsAt, endsAt: event.endsAt },
          newValues: { startsAt, endsAt, reason },
          context: context,
        },
        manager,
      );
      await this.mailService.sendEventPostponed(
        bookings.map((booking) => ({
          to: booking.user.email,
          name: booking.user.name,
          bookingId: booking.id,
          resourceName: event.name,
          startsAt: event.startsAt,
          newStartsAt: startsAt,
          reason: reason,
        })),
        manager,
      );
      return bookings;
    });
    return `Resource postponed with id ${id}, ${bookings.length} booking(s) stay valid`;
  }

  async requestCancel(
    id: number,
    reason: string,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<string> {
    await this.dataSource.transaction(async (manager) => {
      const event = await this.lockEvent(manager, id, user);
      this.checkNotStarted(event);
      if (event.cancelRequestedAt) {
        throw new ConflictException('A cancel request is already open', {
          errorCode: ErrorCode.CancelRequested,
        });
      }
      await manager.update(Resources, id, {
        isAvailable: false,
        cancelRequestedAt: new Date(),
        cancelRequestReason: reason,
      });
      await this.auditService.writeLog(
        {
          userId: user.id,
          action: AuditAction.Update,
          entityName: 'resources',
          entityId: id,
          oldValues: { isAvailable: event.isAvailable },
          newValues: {
            isAvailable: false,
            cancelRequest: 'open',
            reason: reason,
          },
          context: context,
        },
        manager,
      );
      await this.mailService.sendCancelRequest(
        {
          resourceId: id,
          resourceName: event.name,
          startsAt: event.startsAt,
          organizerName: event.organizer.name,
          reason: reason,
        },
        manager,
      );
    });
    return `Cancel request sent for resource ${id}, ticket sales are stopped`;
  }

  async withdrawRequest(
    id: number,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<string> {
    await this.closeRequest(id, user, context);
    return `Cancel request withdrawn for resource ${id}`;
  }

  async rejectRequest(
    id: number,
    reason: string,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<string> {
    await this.closeRequest(id, user, context, reason);
    return `Cancel request rejected for resource ${id}`;
  }

  async cancel(
    id: number,
    reason: string,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<string> {
    const { bookings, refunds } = await this.dataSource.transaction(
      async (manager) => {
        const event = await this.lockEvent(manager, id, user);
        if (user.role !== Role.Admin) {
          this.checkNotStarted(event);
        } else if (new Date(event.endsAt) <= new Date()) {
          throw new ConflictException('This event is over', {
            errorCode: ErrorCode.EventOver,
          });
        }
        const bookings = await this.lockLiveBookings(manager, id);
        if (user.role !== Role.Admin) {
          await this.checkNobodyIsLeft(manager, id, bookings);
        }

        const refunds = await this.cancelBookings(
          manager,
          id,
          bookings,
          user,
          context,
        );
        await manager.update(Resources, id, {
          isAvailable: false,
          cancelledAt: new Date(),
          cancelReason: reason,
          ...NO_REQUEST,
        });
        await this.auditService.writeLog(
          {
            userId: user.id,
            action: AuditAction.Cancel,
            entityName: 'resources',
            entityId: id,
            oldValues: { isAvailable: event.isAvailable },
            newValues: { cancelled: true, reason, bookings: bookings.length },
            context: context,
          },
          manager,
        );
        await this.mailService.sendEventCancelled(
          bookings.map((booking) => ({
            to: booking.user.email,
            name: booking.user.name,
            bookingId: booking.id,
            resourceName: event.name,
            startsAt: event.startsAt,
            reason: reason,
            amount: booking.totalAmount,
            refund: refunds.get(booking.id) ?? 'none',
          })),
          manager,
        );
        if (event.organizer.id !== user.id) {
          await this.mailService.sendCancelAnswer(
            {
              to: event.organizer.email,
              name: event.organizer.name,
              resourceName: event.name,
              startsAt: event.startsAt,
              reason: reason,
              cancelled: true,
            },
            manager,
          );
        }
        return { bookings, refunds };
      },
    );

    const count = (kind: EventRefund) =>
      [...refunds.values()].filter((refund) => refund === kind).length;
    return `Resource cancelled with id ${id}: ${bookings.length} booking(s), ${count('later')} refund(s) to send, ${count('checking')} payment(s) to check`;
  }

  private async cancelBookings(
    manager: EntityManager,
    resourceId: number,
    bookings: Bookings[],
    user: JwtPayload,
    context: AuditContext,
  ): Promise<Map<number, EventRefund>> {
    const refunds = new Map<number, EventRefund>();
    const logs: AuditEntry[] = [];
    const log = (
      action: AuditAction,
      entityName: string,
      entityId: number,
      oldStatus: string,
      newStatus: string,
    ) =>
      logs.push({
        userId: user.id,
        action: action,
        entityName: entityName,
        entityId: entityId,
        oldValues: { status: oldStatus },
        newValues: { status: newStatus, resourceId: resourceId },
        context: context,
      });

    const closing: number[] = [];
    for (const booking of bookings) {
      if (booking.status === BookingStatus.Review) {
        refunds.set(booking.id, 'checking');
      } else {
        closing.push(booking.id);
        log(
          AuditAction.Cancel,
          'bookings',
          booking.id,
          booking.status,
          BookingStatus.Cancelled,
        );
      }
    }

    await manager
      .createQueryBuilder()
      .update(SeatHolds)
      .set({ status: HoldStatus.Cancelled })
      .where(
        'seat_id IN (SELECT s.id FROM seats s WHERE s.resource_id = :resourceId)',
        { resourceId },
      )
      .andWhere('status IN (:...open)', {
        open: [HoldStatus.Active, HoldStatus.Completed],
      })
      .execute();
    await manager
      .createQueryBuilder()
      .update(Tickets)
      .set({ status: TicketStatus.Cancelled })
      .where('booking_id = ANY(:closing)', { closing })
      .andWhere('status IN (:...valid)', {
        valid: [TicketStatus.Issued, TicketStatus.Used],
      })
      .execute();

    const payments = await manager
      .createQueryBuilder(Payments, 'payment')
      .innerJoinAndSelect('payment.booking', 'booking')
      .where('booking.id = ANY(:closing)', { closing })
      .andWhere('payment.status = :paid', { paid: PaymentStatus.Completed })
      .orderBy('payment.id', 'ASC')
      .getMany();
    for (const payment of payments) {
      const isRealMoney = REAL_MONEY.includes(payment.paymentMethod);
      const isFree = Number(payment.amount) === 0;
      refunds.set(
        payment.booking.id,
        isFree ? 'free' : isRealMoney ? 'later' : 'done',
      );
      log(
        AuditAction.Refund,
        'payments',
        payment.id,
        payment.status,
        isRealMoney ? PaymentStatus.RefundDue : PaymentStatus.Refunded,
      );
    }
    for (const isRealMoney of [true, false]) {
      await manager
        .createQueryBuilder()
        .update(Payments)
        .set({
          status: isRealMoney
            ? PaymentStatus.RefundDue
            : PaymentStatus.Refunded,
        })
        .where('id = ANY(:ids)', {
          ids: payments
            .filter(
              (payment) =>
                REAL_MONEY.includes(payment.paymentMethod) === isRealMoney,
            )
            .map((payment) => payment.id),
        })
        .execute();
    }

    await manager
      .createQueryBuilder()
      .update(Bookings)
      .set({ status: BookingStatus.Cancelled })
      .where('id = ANY(:closing)', { closing })
      .execute();
    await this.auditService.writeLogs(logs, manager);
    return refunds;
  }

  private async closeRequest(
    id: number,
    user: JwtPayload,
    context: AuditContext,
    rejectReason?: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const event = await this.lockEvent(manager, id, user);
      if (!event.cancelRequestedAt) {
        throw new ConflictException('There is no open cancel request', {
          errorCode: ErrorCode.NoCancelRequest,
        });
      }
      await manager.update(Resources, id, NO_REQUEST);
      await this.auditService.writeLog(
        {
          userId: user.id,
          action: AuditAction.Update,
          entityName: 'resources',
          entityId: id,
          oldValues: {
            cancelRequest: 'open',
            reason: event.cancelRequestReason,
          },
          newValues: rejectReason
            ? { cancelRequest: 'rejected', reason: rejectReason }
            : { cancelRequest: 'withdrawn' },
          context: context,
        },
        manager,
      );
      if (rejectReason) {
        await this.mailService.sendCancelAnswer(
          {
            to: event.organizer.email,
            name: event.organizer.name,
            resourceName: event.name,
            startsAt: event.startsAt,
            reason: rejectReason,
            cancelled: false,
          },
          manager,
        );
      }
    });
  }

  private async lockEvent(
    manager: EntityManager,
    id: number,
    user: JwtPayload,
  ): Promise<Resources> {
    const event = await this.resourcesService.lockOwnedResource(
      manager,
      id,
      user,
    );
    this.resourcesService.checkNotCancelled(event);
    return event;
  }

  private checkNotStarted(event: Resources): void {
    if (new Date(event.startsAt) <= new Date()) {
      throw new ConflictException('This resource has already started', {
        errorCode: ErrorCode.ResourceStarted,
      });
    }
  }

  private async checkNobodyIsLeft(
    manager: EntityManager,
    id: number,
    bookings: Bookings[],
  ): Promise<void> {
    const owesMoney = await manager.existsBy(Payments, {
      booking: { resource: { id: id } },
      status: In([PaymentStatus.Pending, PaymentStatus.RefundDue]),
    });
    if (bookings.length > 0 || owesMoney) {
      throw new ConflictException(
        `This event has ${bookings.length} booking(s) or open refunds; postpone it or send a cancel request to the admin`,
        { errorCode: ErrorCode.CancelNeedsAdmin },
      );
    }
  }

  private async lockLiveBookings(
    manager: EntityManager,
    resourceId: number,
  ): Promise<Bookings[]> {
    const bookings = await manager
      .createQueryBuilder(Bookings, 'booking')
      .innerJoinAndSelect('booking.user', 'user')
      .where('booking.resource_id = :resourceId', { resourceId })
      .andWhere('booking.status IN (:...open)', {
        open: [
          BookingStatus.Pending,
          BookingStatus.Review,
          BookingStatus.Confirmed,
        ],
      })
      .orderBy('booking.id', 'ASC')
      .setLock('pessimistic_write', undefined, ['booking'])
      .getMany();
    const kept: { id: number }[] = await manager.query(
      `SELECT booking_id AS "id" FROM seat_holds
       WHERE booking_id = ANY($1::int[])
       GROUP BY booking_id
       HAVING bool_and(status = 'active' AND expires_at > now())`,
      [bookings.map((booking) => booking.id)],
    );
    const keptIds = new Set(kept.map(({ id }) => id));
    return bookings.filter(
      (booking) =>
        booking.status !== BookingStatus.Pending || keptIds.has(booking.id),
    );
  }
}
