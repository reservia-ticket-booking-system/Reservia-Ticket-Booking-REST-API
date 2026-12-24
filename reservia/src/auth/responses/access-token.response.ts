import { Field } from '../../common/decorators/field.decorator.js';

export class AccessToken {
  @Field()
  accessToken: string;
}
