import { Type } from 'class-transformer';
import { IsDate } from 'class-validator';
import { EventReasonDto } from './event-reason.dto.js';

export class PostponeResourceDto extends EventReasonDto {
  @IsDate()
  @Type(() => Date)
  startsAt: Date;

  @IsDate()
  @Type(() => Date)
  endsAt: Date;
}
