import { Field } from '../../common/decorators/field.decorator.js';
import { Role } from '../../common/enums/role.enum.js';

export class PersonName {
  @Field()
  id: number;

  @Field()
  name: string;
}

export class PersonContact extends PersonName {
  @Field()
  email: string;

  @Field({ type: String, nullable: true })
  phoneNumber: string | null;
}

export class UserResponse extends PersonContact {
  @Field({ enum: Role, enumName: 'Role' })
  role: Role;

  @Field()
  isActive: boolean;

  @Field({ type: Date, nullable: true })
  emailVerifiedAt: Date | null;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
