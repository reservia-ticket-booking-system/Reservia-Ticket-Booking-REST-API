import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { BkashService } from './bkash.service.js';
import { BkashMatcher } from './bkash-matcher.service.js';
import { TicketIssuer } from './ticket-issuer.service.js';
import { Payments } from './entities/payments.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { MailModule } from '../mail/mail.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Payments]), MailModule, AuditModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, BkashService, BkashMatcher, TicketIssuer],
  exports: [PaymentsService, TypeOrmModule],
})
export class PaymentsModule {}
