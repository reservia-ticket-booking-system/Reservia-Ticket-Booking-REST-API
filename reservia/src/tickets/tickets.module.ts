import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';
import { TicketCode } from './ticket-code.service.js';
import { Tickets } from './entities/tickets.entity.js';
import { AuditModule } from '../audit/audit.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Tickets]), AuditModule],
  controllers: [TicketsController],
  providers: [TicketsService, TicketCode],
  exports: [TicketsService, TypeOrmModule],
})
export class TicketsModule {}
