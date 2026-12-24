import { IsEmail, IsString, Matches } from 'class-validator';
import { LowercaseEmail } from '../../common/decorators/lowercase-email.decorator.js';

export class VerifyEmailDto {
  @LowercaseEmail()
  @IsString()
  @IsEmail()
  email: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code: string;
}
