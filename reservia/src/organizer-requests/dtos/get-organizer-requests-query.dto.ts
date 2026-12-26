import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dtos/pagination-query.dto.js';
import { RequestStatus } from '../../common/enums/request-status.enum.js';

export const SHOWN_STATUSES = [
  RequestStatus.Pending,
  RequestStatus.Approved,
  RequestStatus.Rejected,
];

export class GetOrganizerRequestsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(SHOWN_STATUSES, {
    message: 'status must be pending, approved or rejected',
  })
  status?: RequestStatus;
}
