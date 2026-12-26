import { Field } from '../../common/decorators/field.decorator.js';

export class Place {
  @Field()
  id: number;

  @Field()
  name: string;

  @Field()
  city: string;

  @Field()
  address: string;

  @Field({ type: Number, nullable: true })
  latitude: number | null;

  @Field({ type: Number, nullable: true })
  longitude: number | null;
}

export class LocationResponse extends Place {
  @Field()
  isActive: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
