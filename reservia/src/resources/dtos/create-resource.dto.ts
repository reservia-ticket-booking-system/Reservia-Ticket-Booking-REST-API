import { Type } from 'class-transformer';
import {IsBoolean,IsDate,IsEnum,IsInt,IsNotEmpty,IsNumber,IsOptional,IsString,Max,
  MaxLength,Min,MinLength,} from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator.js';
import { ResourceType } from '../../common/enums/resource-type.enum.js';
import { MayBeMissing } from '../../common/decorators/may-be-missing.decorator.js';
import { MAX_SEATS, MAX_SEATS_PER_ROW } from '../../seats/seat-rows.js';

export class CreateResourceDto {
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  @Type(() => Number)
  locationId: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(150)
  name: string;

  @Trim()
  @IsString()
  @MaxLength(3000)
  @IsOptional()
  description?: string | null;

  @IsEnum(ResourceType, {
    message: 'type must be one of these : concert, movie, bus, seminar, other',
  })
  @IsNotEmpty()
  type: ResourceType;

  @IsDate()
  @IsNotEmpty()
  @Type(() => Date)
  startsAt: Date;

  @IsDate()
  @IsNotEmpty()
  @Type(() => Date)
  endsAt: Date;

  @IsInt()
  @Min(1)
  @Max(MAX_SEATS)
  @IsNotEmpty()
  @Type(() => Number)
  capacity: number;

  @IsInt()
  @Min(1)
  @Max(MAX_SEATS_PER_ROW)
  @MayBeMissing()
  @Type(() => Number)
  seatsPerRow?: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsNotEmpty()
  @Type(() => Number)
  pricePerTicket: number;

  @IsBoolean()
  @MayBeMissing()
  isAvailable?: boolean;
}
