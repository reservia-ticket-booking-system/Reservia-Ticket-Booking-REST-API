import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { BkashService } from './bkash.service.js';
import { BkashMatcher } from './bkash-matcher.service.js';
import { TicketIssuer } from './ticket-issuer.service.js';
import { BookingSeats } from './booking-seats.service.js';
import { OnlinePaymentsService } from './online-payments.service.js';
import { OnlinePaymentWatcher } from './online-payment-watcher.service.js';
import { SslCommerz } from './ssl-commerz.service.js';
import { OnlinePayments } from './entities/online-payments.entity.js';
import { Payments } from './entities/payments.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { MailModule } from '../mail/mail.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payments, OnlinePayments]),
    MailModule,
    AuditModule,
  ],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    BkashService,
    BkashMatcher,
    BookingSeats,
    TicketIssuer,
    SslCommerz,
    OnlinePaymentsService,
    OnlinePaymentWatcher,
  ],
  exports: [PaymentsService, TypeOrmModule],
})
export class PaymentsModule {}
