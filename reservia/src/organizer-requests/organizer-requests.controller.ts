import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AuditInfo } from '../audit/audit-context.decorator.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import { SkipAudit } from '../audit/skip-audit.decorator.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import {
  Returns,
  ReturnsMessage,
  ReturnsPage,
} from '../common/decorators/returns.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { CreateOrganizerRequestDto } from './dtos/create-organizer-request.dto.js';
import { GetOrganizerRequestsQueryDto } from './dtos/get-organizer-requests-query.dto.js';
import { RejectOrganizerRequestDto } from './dtos/reject-organizer-request.dto.js';
import { OrganizerRequests } from './entities/organizer-requests.entity.js';
import { OrganizerRequestsService } from './organizer-requests.service.js';
import {
  OrganizerRequestRow,
  OwnOrganizerRequest,
} from './responses/organizer-request.response.js';

@Controller('organizer-requests')
export class OrganizerRequestsController {
  constructor(private readonly requestsService: OrganizerRequestsService) {}

  @Returns(OwnOrganizerRequest)
  @Post()
  @Roles(Role.Customer)
  async create(
    @Body() request: CreateOrganizerRequestDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<OrganizerRequests> {
    return await this.requestsService.create(request, user.id);
  }

  @Returns(OwnOrganizerRequest)
  @Get('me')
  @Roles(Role.Customer)
  async getMine(
    @CurrentUser() user: JwtPayload,
  ): Promise<OrganizerRequests | null> {
    return await this.requestsService.getNewestOf(user.id);
  }

  @ReturnsPage(OrganizerRequestRow)
  @Get()
  @Roles(Role.Admin)
  async getAll(@Query() query: GetOrganizerRequestsQueryDto) {
    return await this.requestsService.getAll(query);
  }

  @ReturnsMessage()
  @Patch(':id/approve')
  @Roles(Role.Admin)
  @SkipAudit()
  async approve(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() admin: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.requestsService.approve(id, admin, context);
  }

  @ReturnsMessage()
  @Patch(':id/reject')
  @Roles(Role.Admin)
  @SkipAudit()
  async reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() { reason }: RejectOrganizerRequestDto,
    @CurrentUser() admin: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.requestsService.reject(id, reason, admin, context);
  }
}
