import { Field } from '../../common/decorators/field.decorator.js';
import { SeatStatus } from '../../common/enums/seat-status.enum.js';

export class SeatPlace {
  @Field()
  id: number;

  @Field()
  seatNumber: string;

  @Field()
  rowLetter: string;

  @Field()
  columnNumber: number;

  @Field()
  isAccessible: boolean;
}

export class SeatResponse extends SeatPlace {
  @Field({ enum: SeatStatus, enumName: 'SeatStatus' })
  status: SeatStatus;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

export class SeatResource {
  @Field()
  id: number;

  @Field()
  name: string;
}

export class SeatDetails extends SeatResponse {
  @Field({ of: () => SeatResource })
  resource: SeatResource;
}
