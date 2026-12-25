import { Field } from '../../common/decorators/field.decorator.js';
import { ResourceType } from '../../common/enums/resource-type.enum.js';
import { Place } from '../../locations/responses/location.response.js';
import { PersonName } from '../../users/responses/user.response.js';

export class ResourceSummary {
  @Field()
  id: number;

  @Field()
  name: string;

  @Field({ enum: ResourceType, enumName: 'ResourceType' })
  type: ResourceType;

  @Field({ type: String, nullable: true })
  posterUrl: string | null;

  @Field()
  startsAt: Date;

  @Field()
  endsAt: Date;

  @Field({ type: Date, nullable: true })
  postponedAt: Date | null;

  @Field({ type: Date, nullable: true })
  cancelledAt: Date | null;

  @Field({ type: String, nullable: true })
  cancelReason: string | null;

  @Field({ of: () => Place })
  location: Place;
}

export class ResourceWithOrganizer extends ResourceSummary {
  @Field({ of: () => PersonName })
  organizer: PersonName;
}

export class ResourceRow extends ResourceWithOrganizer {
  @Field()
  capacity: number;

  @Field()
  seatsPerRow: number;

  @Field()
  availableSeats: number;

  @Field()
  pricePerTicket: number;

  @Field()
  isAvailable: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

export class OwnResourceRow extends ResourceRow {
  @Field()
  ticketsSold: number;

  @Field({ type: Date, nullable: true })
  cancelRequestedAt: Date | null;

  @Field({ type: String, nullable: true })
  cancelRequestReason: string | null;
}

export class ResourceDetails extends ResourceRow {
  @Field({ type: String, nullable: true })
  description: string | null;
}
