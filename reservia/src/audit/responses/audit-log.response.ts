import { Field } from '../../common/decorators/field.decorator.js';
import { AuditAction } from '../../common/enums/audit-action.enum.js';
import { Role } from '../../common/enums/role.enum.js';
import { PersonName } from '../../users/responses/user.response.js';

const VALUES = {
  type: 'object',
  nullable: true,
  additionalProperties: true,
} as const;

export class AuditUser extends PersonName {
  @Field()
  email: string;

  @Field({ enum: Role, enumName: 'Role' })
  role: Role;
}

export class AuditLogResponse {
  @Field()
  id: number;

  @Field({ enum: AuditAction, enumName: 'AuditAction' })
  action: AuditAction;

  @Field()
  entityName: string;

  @Field()
  entityId: string;

  @Field(VALUES)
  oldValues: Record<string, unknown> | null;

  @Field(VALUES)
  newValues: Record<string, unknown> | null;

  @Field({ type: String, nullable: true })
  ipAddress: string | null;

  @Field({ type: String, nullable: true })
  requestId: string | null;

  @Field()
  createdAt: Date;

  @Field({ of: () => AuditUser, nullable: true })
  user: AuditUser | null;
}
