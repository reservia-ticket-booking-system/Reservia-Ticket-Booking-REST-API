import {
  IsEmail,
  IsMobilePhone,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { LowercaseEmail } from '../../common/decorators/lowercase-email.decorator.js';
import { Trim } from '../../common/decorators/trim.decorator.js';

export class CreateOrganizerRequestDto {
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  organizationName: string;

  @LowercaseEmail()
  @IsString()
  @IsEmail()
  @MaxLength(150)
  email: string;

  @IsMobilePhone('bn-BD')
  phoneNumber: string;

  @Trim()
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  description: string;
}
