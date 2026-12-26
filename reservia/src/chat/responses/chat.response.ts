import { Field } from '../../common/decorators/field.decorator.js';

export class ChatStateResponse {
  @Field()
  isOn: boolean;
}

export class ChatAnswerResponse {
  @Field()
  text: string;

  @Field()
  questionsLeft: number;
}
