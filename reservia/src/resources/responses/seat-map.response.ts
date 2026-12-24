import { ApiProperty } from '@nestjs/swagger';
import { Field } from '../../common/decorators/field.decorator.js';
import { SeatAvailability } from '../../common/enums/seat-availability.enum.js';
import { SeatPlace } from '../../seats/responses/seat.response.js';

const AVAILABILITY = { enum: SeatAvailability, enumName: 'SeatAvailability' };

export class SeatMapResource {
  @Field()
  id: number;

  @Field()
  name: string;

  @Field()
  startsAt: Date;

  @Field()
  pricePerTicket: number;

  @Field()
  capacity: number;

  @Field()
  location: string;
}

export class SeatMapSummary {
  @Field()
  available: number;

  @Field()
  heldByYou: number;

  @Field()
  unavailable: number;

  @Field()
  blocked: number;
}

export class SeatMapSeat extends SeatPlace {
  @Field(AVAILABILITY)
  availability: SeatAvailability;

  @Field({ required: false })
  holdId?: number;

  @Field({ required: false })
  remainingSeconds?: number;
}

export class SeatMapResponse {
  @Field({ of: () => SeatMapResource })
  resource: SeatMapResource;

  @Field({ of: () => SeatMapSummary })
  summary: SeatMapSummary;

  @Field({ of: () => SeatMapSeat, isArray: true })
  seats: SeatMapSeat[];
}

export class LiveSeat {
  @ApiProperty()
  id: number;

  @ApiProperty(AVAILABILITY)
  availability: SeatAvailability;
}

export class LiveSeatsMessage {
  @ApiProperty({ type: [LiveSeat] })
  seats: LiveSeat[];
}
