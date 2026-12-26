import { Field } from '../../common/decorators/field.decorator.js';
import { BookingStatus } from '../../common/enums/booking-status.enum.js';
import { PaymentMethod } from '../../common/enums/payment-method.enum.js';
import { PaymentStatus } from '../../common/enums/payment-status.enum.js';
import { SmsMatch } from '../../common/enums/sms-match.enum.js';
import { ResourceSummary } from '../../resources/responses/resource.response.js';
import { TicketInBooking } from '../../tickets/responses/ticket.response.js';
import { PersonContact } from '../../users/responses/user.response.js';

export class PaymentInBooking {
  @Field()
  id: number;

  @Field()
  amount: number;

  @Field({ enum: PaymentMethod, enumName: 'PaymentMethod' })
  paymentMethod: PaymentMethod;

  @Field({ enum: PaymentStatus, enumName: 'PaymentStatus' })
  status: PaymentStatus;

  @Field({ type: String, nullable: true })
  transactionId: string | null;

  @Field({ type: String, nullable: true })
  senderNumber: string | null;

  @Field({ type: String, nullable: true })
  note: string | null;

  @Field({ type: Date, nullable: true })
  paidAt: Date | null;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

export class PaymentBooking {
  @Field()
  id: number;

  @Field({ enum: BookingStatus, enumName: 'BookingStatus' })
  status: BookingStatus;

  @Field()
  totalAmount: number;

  @Field({ of: () => PersonContact })
  user: PersonContact;

  @Field({ of: () => ResourceSummary })
  resource: ResourceSummary;
}

export class PaymentRow extends PaymentInBooking {
  @Field({ of: () => PaymentBooking })
  booking: PaymentBooking;
}

export class PaymentBookingWithTickets extends PaymentBooking {
  @Field({ of: () => TicketInBooking, isArray: true })
  tickets: TicketInBooking[];
}

export class PaymentDetails extends PaymentInBooking {
  @Field({ of: () => PaymentBookingWithTickets })
  booking: PaymentBookingWithTickets;
}

export class BkashPaymentResponse extends PaymentDetails {
  @Field()
  seatsHeld: boolean;
}

export class BkashMethod {
  @Field()
  enabled: boolean;

  @Field({ type: String, nullable: true })
  number: string | null;

  @Field()
  action: string;

  @Field()
  reviewHours: number;
}

export class MockMethod {
  @Field()
  enabled: boolean;
}

export class OnlineMethod {
  @Field()
  enabled: boolean;

  @Field()
  isTest: boolean;
}

export class OnlinePaymentStart {
  @Field()
  url: string;
}

export class OnlinePaymentCheck {
  @Field()
  bookingId: number;

  @Field()
  isPaid: boolean;
}

export class PaymentMethodsResponse {
  @Field({ of: () => BkashMethod })
  bkash: BkashMethod;

  @Field({ of: () => OnlineMethod })
  online: OnlineMethod;

  @Field({ of: () => MockMethod })
  mock: MockMethod;
}

export class SmsResult {
  @Field({ enum: SmsMatch, enumName: 'SmsMatch' })
  result: SmsMatch;

  @Field()
  message: string;

  @Field({ type: String, nullable: true })
  transactionId: string | null;

  @Field({ type: Number, nullable: true })
  amount: number | null;

  @Field({ type: Number, nullable: true })
  paymentId: number | null;

  @Field({ type: Number, nullable: true })
  bookingId: number | null;
}

export class SmsMatchResponse {
  @Field()
  confirmed: number;

  @Field({ of: () => SmsResult, isArray: true })
  results: SmsResult[];
}
