import { Field } from '../../common/decorators/field.decorator.js';
import { PaymentStatus } from '../../common/enums/payment-status.enum.js';
import { ResourceType } from '../../common/enums/resource-type.enum.js';

const RESOURCE_TYPE = { enum: ResourceType, enumName: 'ResourceType' };

export class SalesTotals {
  @Field()
  revenue: number;

  @Field()
  bookings: number;

  @Field()
  tickets: number;
}

export class SalesDay extends SalesTotals {
  @Field()
  date: string;
}

export class UsersDay {
  @Field()
  date: string;

  @Field()
  users: number;
}

export class TypeCount {
  @Field(RESOURCE_TYPE)
  type: ResourceType;

  @Field()
  tickets: number;
}

export class StatusCount {
  @Field({ enum: PaymentStatus, enumName: 'PaymentStatus' })
  status: PaymentStatus;

  @Field()
  count: number;

  @Field()
  amount: number;
}

export class BusyHour {
  @Field()
  weekday: number;

  @Field()
  hour: number;

  @Field()
  bookings: number;
}

export class PricePoint {
  @Field()
  id: number;

  @Field()
  name: string;

  @Field(RESOURCE_TYPE)
  type: ResourceType;

  @Field()
  price: number;

  @Field()
  capacity: number;

  @Field()
  ticketsSold: number;
}

export class EventSales {
  @Field()
  id: number;

  @Field()
  name: string;

  @Field()
  startsAt: Date;

  @Field()
  capacity: number;

  @Field()
  ticketsSold: number;

  @Field()
  revenue: number;
}

export class SalesStats {
  @Field()
  days: number;

  @Field({ of: () => SalesTotals })
  totals: SalesTotals;

  @Field({ of: () => SalesTotals })
  previousTotals: SalesTotals;

  @Field({ of: () => SalesDay, isArray: true })
  salesPerDay: SalesDay[];

  @Field({ of: () => TypeCount, isArray: true })
  ticketsByType: TypeCount[];

  @Field({ of: () => BusyHour, isArray: true })
  busyHours: BusyHour[];

  @Field({ of: () => PricePoint, isArray: true })
  priceVsSales: PricePoint[];
}

export class AdminStats extends SalesStats {
  @Field()
  activeUsers: number;

  @Field({ type: Number, nullable: true })
  blockedIps: number | null;

  @Field({ of: () => UsersDay, isArray: true })
  newUsersPerDay: UsersDay[];

  @Field({ of: () => StatusCount, isArray: true })
  paymentsByStatus: StatusCount[];

  @Field({ of: () => EventSales, isArray: true })
  topEvents: EventSales[];
}

export class OrganizerStats extends SalesStats {
  @Field()
  liveEvents: number;

  @Field()
  fillRatePercent: number;

  @Field({ of: () => EventSales, isArray: true })
  upcomingEvents: EventSales[];
}

export class CustomerStats {
  @Field()
  upcoming: number;

  @Field()
  confirmed: number;

  @Field()
  pending: number;

  @Field()
  spent: number;

  @Field({ of: () => TypeCount, isArray: true })
  ticketsByType: TypeCount[];
}
