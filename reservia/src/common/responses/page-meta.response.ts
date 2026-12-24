import { Field } from '../decorators/field.decorator.js';

export class PageMeta {
  @Field()
  page: number;

  @Field()
  limit: number;

  @Field()
  total: number;

  @Field()
  totalPages: number;
}
