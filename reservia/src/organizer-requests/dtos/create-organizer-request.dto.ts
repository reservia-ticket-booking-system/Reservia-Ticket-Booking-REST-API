import {
  IsEnum,
  IsMobilePhone,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator.js';
import { ResourceType } from '../../common/enums/resource-type.enum.js';

export class CreateOrganizerRequestDto {
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  organizationName: string;

  @IsMobilePhone('bn-BD')
  phoneNumber: string;

  @IsEnum(ResourceType, {
    message: 'eventType must be concert, movie, bus, seminar or other',
  })
  eventType: ResourceType;

  @Trim()
  @IsString()
  @MinLength(20)
  @MaxLength(1000)
  description: string;
}
