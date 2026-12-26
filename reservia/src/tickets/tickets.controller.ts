import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { TicketsService } from './tickets.service.js';
import { ScanTicketDto } from './dtos/scan-ticket.dto.js';
import { TicketQueryDto } from './dtos/ticket-query.dto.js';
import { Tickets } from './entities/tickets.entity.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { SkipAudit } from '../audit/skip-audit.decorator.js';
import { AuditInfo } from '../audit/audit-context.decorator.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import {
  Returns,
  ReturnsMessage,
  ReturnsPage,
} from '../common/decorators/returns.decorator.js';
import {
  ScanResponse,
  TicketCodeKey,
  TicketDetails,
  TicketRow,
} from './responses/ticket.response.js';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @ReturnsPage(TicketRow)
  @Get('me')
  @Roles(Role.Customer)
  async getMyTickets(
    @Query() query: TicketQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return await this.ticketsService.getMyTickets(query, user);}

  @Returns(TicketDetails)
  @Get('number/:ticketNumber')
  @Roles(Role.Customer, Role.Organizer, Role.Admin)
  async getTicketByNumber(
    @Param('ticketNumber') ticketNumber: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<Tickets> {
    return await this.ticketsService.getTicketByNumber(ticketNumber, user);}

  @Returns(TicketCodeKey)
  @Get(':id/code-key')
  @Roles(Role.Customer)
  async getCodeKey(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return await this.ticketsService.getCodeKey(id, user);
  }

  @Returns(ScanResponse)
  @Post('scan')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.Organizer, Role.Admin)
  @SkipAudit()
  async scanTicket(
    @Body() scan: ScanTicketDto,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ) {
    return await this.ticketsService.scanTicket(scan, user, context);
  }

  @ReturnsMessage()
  @Patch(':id/use')
  @Roles(Role.Organizer, Role.Admin)
  @SkipAudit()
  async useTicket(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.ticketsService.useTicket(id, user, context);
  }
}
