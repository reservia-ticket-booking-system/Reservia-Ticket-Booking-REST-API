import { Field } from '../../common/decorators/field.decorator.js';
import { RequestStatus } from '../../common/enums/request-status.enum.js';
import { ResourceType } from '../../common/enums/resource-type.enum.js';
import {
  PersonContact,
  PersonName,
} from '../../users/responses/user.response.js';

export class OwnOrganizerRequest {
  @Field()
  id: number;

  @Field()
  organizationName: string;

  @Field()
  phoneNumber: string;

  @Field({ enum: ResourceType, enumName: 'ResourceType' })
  eventType: ResourceType;

  @Field()
  description: string;

  @Field({ enum: RequestStatus, enumName: 'RequestStatus' })
  status: RequestStatus;

  @Field({ type: String, nullable: true })
  rejectReason: string | null;

  @Field({ type: Date, nullable: true })
  decidedAt: Date | null;

  @Field()
  createdAt: Date;
}

export class OrganizerRequestRow extends OwnOrganizerRequest {
  @Field({ of: () => PersonContact })
  user: PersonContact;

  @Field({ of: () => PersonName, nullable: true })
  decidedBy: PersonName | null;
}
