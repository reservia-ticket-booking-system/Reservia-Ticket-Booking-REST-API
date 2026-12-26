import { Field } from '../../common/decorators/field.decorator.js';
import { BookingStatus } from '../../common/enums/booking-status.enum.js';
import { PaymentMethod } from '../../common/enums/payment-method.enum.js';
import { PaymentStatus } from '../../common/enums/payment-status.enum.js';
import { HoldInBooking } from '../../holds/responses/hold.response.js';
import { PaymentInBooking } from '../../payments/responses/payment.response.js';
import {
  ResourceSummary,
  ResourceWithOrganizer,
} from '../../resources/responses/resource.response.js';
import { TicketInBooking } from '../../tickets/responses/ticket.response.js';
import { PersonContact } from '../../users/responses/user.response.js';

export class LastPayment {
  @Field()
  id: number;

  @Field({ enum: PaymentMethod, enumName: 'PaymentMethod' })
  paymentMethod: PaymentMethod;

  @Field({ enum: PaymentStatus, enumName: 'PaymentStatus' })
  status: PaymentStatus;

  @Field({ type: String, nullable: true })
  note: string | null;
}

export class BookingRow {
  @Field()
  id: number;

  @Field({ enum: BookingStatus, enumName: 'BookingStatus' })
  status: BookingStatus;

  @Field()
  totalAmount: number;

  @Field({ type: String, isArray: true })
  seatNumbers: string[];

  @Field({ type: Date, nullable: true })
  expiresAt: Date | null;

  @Field({ type: Number, nullable: true })
  remainingSeconds: number | null;

  @Field({ of: () => LastPayment, nullable: true })
  lastPayment: LastPayment | null;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field({ of: () => PersonContact })
  user: PersonContact;

  @Field({ of: () => ResourceSummary })
  resource: ResourceSummary;
}

export class BookingDetails extends BookingRow {
  @Field({ of: () => ResourceWithOrganizer })
  declare resource: ResourceWithOrganizer;

  @Field({ of: () => TicketInBooking, isArray: true })
  tickets: TicketInBooking[];

  @Field({ of: () => PaymentInBooking, isArray: true })
  payments: PaymentInBooking[];

  @Field({ of: () => HoldInBooking, isArray: true })
  holds: HoldInBooking[];
}
