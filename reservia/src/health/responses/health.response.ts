import { Field } from '../../common/decorators/field.decorator.js';

export class HealthResponse {
  @Field({ enum: { Ok: 'ok', Degraded: 'degraded' } })
  status: 'ok' | 'degraded';

  @Field({ enum: { Up: 'up' } })
  database: 'up';

  @Field({ enum: { Up: 'up', Down: 'down' } })
  redis: 'up' | 'down';

  @Field()
  uptimeSeconds: number;
}
