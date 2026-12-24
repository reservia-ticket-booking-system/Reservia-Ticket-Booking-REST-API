import { Transform, Type } from 'class-transformer';
import { IsInt, IsMobilePhone, Matches, Min } from 'class-validator';

export class BkashPaymentDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  bookingId: number;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @Matches(/^[A-Z0-9]{8,12}$/, {
    message: 'transactionId must be 8 to 12 letters and numbers',
  })
  transactionId: string;

  @IsMobilePhone('bn-BD')
  senderNumber: string;
}
