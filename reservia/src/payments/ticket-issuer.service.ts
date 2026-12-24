import { Injectable } from '@nestjs/common';
import { randomInt } from 'crypto';
import type { EntityManager } from 'typeorm';
import { Bookings } from '../bookings/entities/bookings.entity.js';
import { Tickets } from '../tickets/entities/tickets.entity.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { BookingStatus } from '../common/enums/booking-status.enum.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import { TicketStatus } from '../common/enums/ticket-status.enum.js';

@Injectable()
export class TicketIssuer {
  async issue(
    manager: EntityManager,
    booking: Bookings,
    holds: SeatHolds[],
  ): Promise<Tickets[]> {
    const priceInCents = Math.round(
      (Number(booking.totalAmount) * 100) / holds.length,
    );
    const tickets = holds.map((hold) =>
      manager.create(Tickets, {
        booking: { id: booking.id },
        seat: { id: hold.seat.id },
        ticketNumber: this.newTicketNumber(),
        price: priceInCents / 100,
        status: TicketStatus.Issued,
      }),
    );
    await manager.save(tickets);
    await manager.update(Bookings, booking.id, {
      status: BookingStatus.Confirmed,
    });
    await manager.update(
      SeatHolds,
      { bookingId: booking.id, status: HoldStatus.Active },
      { status: HoldStatus.Completed },
    );
    return tickets;
  }

  private newTicketNumber(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars[randomInt(chars.length)];
    }
    return `RSV-${code.slice(0, 4)}-${code.slice(4)}`;
  }
}
