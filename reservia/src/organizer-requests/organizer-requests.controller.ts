import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AuditInfo } from '../audit/audit-context.decorator.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import { SkipAudit } from '../audit/skip-audit.decorator.js';
import { ForgotPasswordDto } from '../auth/dtos/forgot-password.dto.js';
import { VerifyEmailDto } from '../auth/dtos/verify-email.dto.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { IgnoreBadLogin } from '../common/decorators/ignore-bad-login.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import {
  ReturnsMessage,
  ReturnsPage,
} from '../common/decorators/returns.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { StrictRateLimit } from '../security/strict-rate-limit.decorator.js';
import { CreateOrganizerRequestDto } from './dtos/create-organizer-request.dto.js';
import { GetOrganizerRequestsQueryDto } from './dtos/get-organizer-requests-query.dto.js';
import { RejectOrganizerRequestDto } from './dtos/reject-organizer-request.dto.js';
import { OrganizerRequestsService } from './organizer-requests.service.js';
import { OrganizerRequest } from './responses/organizer-request.response.js';

@Controller('organizer-requests')
@SkipAudit()
export class OrganizerRequestsController {
  constructor(private readonly requestsService: OrganizerRequestsService) {}

  @ReturnsMessage()
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post()
  async create(@Body() request: CreateOrganizerRequestDto): Promise<string> {
    return await this.requestsService.create(request);
  }

  @ReturnsMessage()
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  async confirm(@Body() { email, code }: VerifyEmailDto): Promise<string> {
    return await this.requestsService.confirm(email, code);
  }

  @ReturnsMessage()
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post('resend-code')
  @HttpCode(HttpStatus.OK)
  async resendCode(@Body() { email }: ForgotPasswordDto): Promise<string> {
    return await this.requestsService.resendCode(email);
  }

  @ReturnsPage(OrganizerRequest)
  @Get()
  @Roles(Role.Admin)
  async getAll(@Query() query: GetOrganizerRequestsQueryDto) {
    return await this.requestsService.getAll(query);
  }

  @ReturnsMessage()
  @Patch(':id/approve')
  @Roles(Role.Admin)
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
  async reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() { reason }: RejectOrganizerRequestDto,
    @CurrentUser() admin: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.requestsService.reject(id, reason, admin, context);
  }
}
