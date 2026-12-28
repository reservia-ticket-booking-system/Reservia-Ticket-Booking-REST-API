import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/, { message: 'token is not valid' })
  token: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\da-zA-Z]).{8,72}$/, {
    message:
      'newPassword should have at least one lowercase, one uppercase, one number, one special char and length should be between 8 to 72 char',
  })
  newPassword: string;
}
