import { Field } from '../../common/decorators/field.decorator.js';
import { HoldStatus } from '../../common/enums/hold-status.enum.js';
import { ResourceSummary } from '../../resources/responses/resource.response.js';
import { SeatPlace } from '../../seats/responses/seat.response.js';
import { PersonContact } from '../../users/responses/user.response.js';

export class HoldInBooking {
  @Field()
  id: number;

  @Field({ enum: HoldStatus, enumName: 'HoldStatus' })
  status: HoldStatus;

  @Field()
  expiresAt: Date;

  @Field({ type: Number, nullable: true })
  bookingId: number | null;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field({ of: () => SeatPlace })
  seat: SeatPlace;
}

export class HeldSeat extends SeatPlace {
  @Field({ of: () => ResourceSummary })
  resource: ResourceSummary;
}

export class HoldResponse extends HoldInBooking {
  @Field()
  remainingSeconds: number;

  @Field({ of: () => HeldSeat })
  declare seat: HeldSeat;
}

export class HoldWithUser extends HoldResponse {
  @Field({ of: () => PersonContact })
  user: PersonContact;
}
