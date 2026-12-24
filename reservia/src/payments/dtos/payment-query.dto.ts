import { IsEnum, IsOptional, Matches } from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator.js';
import { PaginationQueryDto } from '../../common/dtos/pagination-query.dto.js';
import { PaymentStatus } from '../../common/enums/payment-status.enum.js';

export class PaymentQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(PaymentStatus, {
    message:
      'status must be pending, completed, failed, rejected, refund_due or refunded',
  })
  status?: PaymentStatus;

  @Trim()
  @IsOptional()
  @Matches(/^[\w+-]{3,100}$/, {
    message:
      'search must be at least 3 letters or numbers of a transaction ID or a bKash number',
  })
  search?: string;
}
