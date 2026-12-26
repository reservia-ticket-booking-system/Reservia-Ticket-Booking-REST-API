import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  Max,
  Min,
} from 'class-validator';
import { MayBeMissing } from '../../common/decorators/may-be-missing.decorator.js';
import { SeatStatus } from '../../common/enums/seat-status.enum.js';
import { MAX_SEATS } from '../seat-rows.js';

const MAX_ID = 2_147_483_647;

export class UpdateSeatsDto {
  @IsInt()
  @Min(1)
  @Max(MAX_ID)
  @Type(() => Number)
  resourceId: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_SEATS)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(MAX_ID, { each: true })
  @Type(() => Number)
  seatIds: number[];

  @IsEnum(SeatStatus, { message: 'status must be available or blocked' })
  @MayBeMissing()
  status?: SeatStatus;

  @IsBoolean()
  @MayBeMissing()
  isAccessible?: boolean;
}
