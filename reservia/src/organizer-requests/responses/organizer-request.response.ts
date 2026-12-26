import { Field } from '../../common/decorators/field.decorator.js';
import { RequestStatus } from '../../common/enums/request-status.enum.js';
import { PersonName } from '../../users/responses/user.response.js';

export class OrganizerRequest {
  @Field()
  id: number;

  @Field()
  organizationName: string;

  @Field()
  email: string;

  @Field()
  phoneNumber: string;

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

  @Field({ of: () => PersonName, nullable: true })
  decidedBy: PersonName | null;
}
