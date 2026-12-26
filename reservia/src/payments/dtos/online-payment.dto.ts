import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Min } from 'class-validator';

export class StartOnlinePaymentDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  bookingId: number;
}

export class CheckOnlinePaymentDto {
  @Matches(/^RSV[0-9A-F]{24}$/, { message: 'transactionId is not valid' })
  transactionId: string;

  @IsOptional()
  @Matches(/^[\w-]{1,60}$/, { message: 'validationId is not valid' })
  validationId?: string;
}
