import { Field } from '../../common/decorators/field.decorator.js';

export class IpBlockResponse {
  @Field()
  ip: string;

  @Field()
  reason: string;

  @Field({ oneOf: [{ type: 'string', enum: ['auto'] }, { type: 'number' }] })
  blockedBy: 'auto' | number;

  @Field()
  blockedAt: string;

  @Field({ type: String, nullable: true })
  expiresAt: string | null;
}

export class UnblockedIp {
  @Field()
  ip: string;
}
