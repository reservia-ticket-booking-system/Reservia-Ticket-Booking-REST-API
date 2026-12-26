import { Type } from 'class-transformer';
import { IsInt, IsString, MaxLength, Min } from 'class-validator';

export class ScanTicketDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  resourceId: number;

  @IsString()
  @MaxLength(100)
  code: string;
}
