import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { ResourceTime } from '../../common/enums/resource-time.enum.js';
import { ResourceQueryDto } from './resource-query.dto.js';

export class OwnResourceQueryDto extends ResourceQueryDto {
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;

  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  @IsOptional()
  cancelRequested?: boolean;

  @IsEnum(ResourceTime, { message: 'time must be upcoming or past' })
  @IsOptional()
  time?: ResourceTime;
}
