import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dtos/pagination-query.dto.js';
import { RequestStatus } from '../../common/enums/request-status.enum.js';

export class GetOrganizerRequestsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(RequestStatus, {
    message: 'status must be pending, approved or rejected',
  })
  status?: RequestStatus;
}
