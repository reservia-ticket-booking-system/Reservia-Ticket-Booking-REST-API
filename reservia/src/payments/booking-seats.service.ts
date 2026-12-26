import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { In, MoreThan, Not } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { Bookings } from '../bookings/entities/bookings.entity.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import { SeatStatus } from '../common/enums/seat-status.enum.js';
import { TicketStatus } from '../common/enums/ticket-status.enum.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { Resources } from '../resources/entities/resources.entity.js';
import { Seats } from '../seats/entities/seats.entity.js';
import { Tickets } from '../tickets/entities/tickets.entity.js';

const SOLD = In([TicketStatus.Issued, TicketStatus.Used]);

@Injectable()
export class BookingSeats {
  constructor(private readonly configService: ConfigService) {}

  async lockBooking(manager: EntityManager, id: number): Promise<Bookings> {
    const booking = await manager
      .createQueryBuilder(Bookings, 'booking')
      .innerJoinAndSelect('booking.user', 'user')
      .innerJoinAndSelect('booking.resource', 'resource')
      .withDeleted()
      .where('booking.id = :id', { id: id })
      .setLock('pessimistic_write', undefined, ['booking'])
      .getOne();
    if (!booking) {
      throw new NotFoundException(`Booking with id ${id} not found`);
    }
    booking.resource = await manager.findOneOrFail(Resources, {
      where: { id: booking.resource.id },
      withDeleted: true,
    });
    return booking;
  }

  async take(
    manager: EntityManager,
    booking: Bookings,
    checkLimit: boolean,
  ): Promise<SeatHolds[] | null> {
    const resource = booking.resource;
    if (
      resource.deletedAt ||
      resource.cancelledAt ||
      (checkLimit && !resource.isAvailable) ||
      new Date(resource.startsAt) <= new Date()
    ) {
      return null;
    }
    const mine = await manager.find(SeatHolds, {
      where: { bookingId: booking.id },
      relations: { seat: true },
      order: { id: 'ASC' },
    });
    if (mine.length === 0) {
      return null;
    }
    const seatIds = mine.map((hold) => hold.seat.id);
    const seats = await manager.find(Seats, {
      where: { id: In(seatIds) },
      order: { id: 'ASC' },
      lock: { mode: 'pessimistic_write' },
    });
    const current = await manager.find(SeatHolds, {
      where: { bookingId: booking.id },
      relations: { seat: true },
      order: { id: 'ASC' },
    });
    const now = new Date();
    if (
      current.every(
        (hold) =>
          hold.status === HoldStatus.Active && new Date(hold.expiresAt) > now,
      )
    ) {
      return current;
    }

    const taken =
      seats.some((seat) => seat.status === SeatStatus.Blocked) ||
      (await manager.exists(SeatHolds, {
        where: {
          seat: { id: In(seatIds) },
          id: Not(In(current.map((hold) => hold.id))),
          status: HoldStatus.Active,
          expiresAt: MoreThan(now),
        },
      })) ||
      (await manager.exists(Tickets, {
        where: { seat: { id: In(seatIds) }, status: SOLD },
      }));
    if (taken) {
      return null;
    }
    if (checkLimit && (await this.isOverLimit(manager, booking, current))) {
      return null;
    }

    await manager
      .createQueryBuilder()
      .update(SeatHolds)
      .set({ status: HoldStatus.Expired })
      .where('seat_id IN (:...seatIds)', { seatIds: seatIds })
      .andWhere('status = :status', { status: HoldStatus.Active })
      .andWhere('expires_at <= now()')
      .execute();
    return current;
  }

  async keep(
    manager: EntityManager,
    holds: SeatHolds[],
    until: Date,
  ): Promise<void> {
    await manager.update(
      SeatHolds,
      { id: In(holds.map((hold) => hold.id)) },
      { status: HoldStatus.Active, expiresAt: until },
    );
  }

  private async isOverLimit(
    manager: EntityManager,
    booking: Bookings,
    holds: SeatHolds[],
  ): Promise<boolean> {
    const max = Number(this.configService.get('MAX_SEATS_PER_CUSTOMER') ?? 4);
    const otherHolds = await manager.count(SeatHolds, {
      where: {
        id: Not(In(holds.map((hold) => hold.id))),
        user: { id: booking.user.id },
        seat: { resource: { id: booking.resource.id } },
        status: HoldStatus.Active,
        expiresAt: MoreThan(new Date()),
      },
    });
    const tickets = await manager.count(Tickets, {
      where: {
        booking: {
          user: { id: booking.user.id },
          resource: { id: booking.resource.id },
        },
        status: SOLD,
      },
    });
    return otherHolds + tickets + holds.length > max;
  }
}
