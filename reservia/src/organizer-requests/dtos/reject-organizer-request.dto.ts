import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator.js';

export class RejectOrganizerRequestDto {
  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  reason: string;
}
