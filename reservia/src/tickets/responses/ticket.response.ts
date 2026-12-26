import { Field } from '../../common/decorators/field.decorator.js';
import { BookingStatus } from '../../common/enums/booking-status.enum.js';
import { TicketStatus } from '../../common/enums/ticket-status.enum.js';
import {
  ResourceSummary,
  ResourceWithOrganizer,
} from '../../resources/responses/resource.response.js';
import { SeatPlace } from '../../seats/responses/seat.response.js';
import { PersonContact } from '../../users/responses/user.response.js';

export class TicketInBooking {
  @Field()
  id: number;

  @Field()
  ticketNumber: string;

  @Field()
  price: number;

  @Field({ enum: TicketStatus, enumName: 'TicketStatus' })
  status: TicketStatus;

  @Field({ type: Date, nullable: true })
  usedAt: Date | null;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field({ of: () => SeatPlace })
  seat: SeatPlace;
}

export class TicketBooking {
  @Field()
  id: number;

  @Field({ enum: BookingStatus, enumName: 'BookingStatus' })
  status: BookingStatus;

  @Field()
  totalAmount: number;

  @Field({ of: () => ResourceSummary })
  resource: ResourceSummary;
}

export class TicketRow extends TicketInBooking {
  @Field({ of: () => TicketBooking })
  booking: TicketBooking;
}

export class TicketBookingWithUser extends TicketBooking {
  @Field({ of: () => ResourceWithOrganizer })
  declare resource: ResourceWithOrganizer;

  @Field({ of: () => PersonContact })
  user: PersonContact;
}

export class TicketDetails extends TicketInBooking {
  @Field({ of: () => TicketBookingWithUser })
  booking: TicketBookingWithUser;
}

export class TicketCodeKey {
  @Field()
  ticketNumber: string;

  @Field()
  key: string;

  @Field()
  stepSeconds: number;

  @Field()
  serverTime: number;
}

export class ScanResponse {
  @Field()
  ticketNumber: string;

  @Field()
  seatNumber: string;

  @Field()
  customerName: string;

  @Field()
  usedAt: Date;
}
