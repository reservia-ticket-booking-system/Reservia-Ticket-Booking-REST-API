import {
  IsMobilePhone,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { MayBeMissing } from '../../common/decorators/may-be-missing.decorator.js';
import { Trim } from '../../common/decorators/trim.decorator.js';

export class UpdateProfileDto {
  @Trim()
  @MayBeMissing()
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsMobilePhone('bn-BD')
  phoneNumber?: string | null;
}
