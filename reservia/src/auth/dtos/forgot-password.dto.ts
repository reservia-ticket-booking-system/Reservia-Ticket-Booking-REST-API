import { LowercaseEmail } from '../../common/decorators/lowercase-email.decorator.js';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class ForgotPasswordDto {
  @LowercaseEmail()
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email: string;
}
