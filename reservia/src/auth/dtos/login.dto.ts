import { LowercaseEmail } from '../../common/decorators/lowercase-email.decorator.js';


import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @LowercaseEmail()
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
  
}