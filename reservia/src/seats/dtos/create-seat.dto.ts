import { Type } from 'class-transformer';
import {IsBoolean,IsEnum,IsInt,IsNotEmpty,Matches,Max,Min,} from 'class-validator';
import { SeatStatus } from '../../common/enums/seat-status.enum.js';
import { MayBeMissing } from '../../common/decorators/may-be-missing.decorator.js';

export class CreateSeatDto {
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  @Type(() => Number)
  resourceId: number;

  @Matches(/^[A-Z]$/, { message: 'rowLetter must be one capital letter A-Z' })
  @IsNotEmpty()
  rowLetter: string;

  @IsInt()
  @Min(1)
  @Max(50)
  @IsNotEmpty()
  @Type(() => Number)
  columnNumber: number;

  @IsEnum(SeatStatus, { message: 'status must be available or blocked' })
  @MayBeMissing()
  status?: SeatStatus;

  @IsBoolean()
  @MayBeMissing()
  isAccessible?: boolean;
}