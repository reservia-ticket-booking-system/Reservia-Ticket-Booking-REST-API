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
import { PaymentsService } from './payments.service.js';
import { CreatePaymentDto } from './dtos/create-payment.dto.js';
import { PaymentQueryDto } from './dtos/payment-query.dto.js';
import { BkashService } from './bkash.service.js';
import { BkashMatcher } from './bkash-matcher.service.js';
import { MatchSmsDto } from './dtos/match-sms.dto.js';
import { BkashPaymentDto } from './dtos/bkash-payment.dto.js';
import {
  CheckOnlinePaymentDto,
  StartOnlinePaymentDto,
} from './dtos/online-payment.dto.js';
import { OnlinePaymentsService } from './online-payments.service.js';
import { RejectPaymentDto } from './dtos/reject-payment.dto.js';
import { Payments } from './entities/payments.entity.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { SkipAudit } from '../audit/skip-audit.decorator.js';
import { AuditInfo } from '../audit/audit-context.decorator.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import {
  Returns,
  ReturnsPage,
} from '../common/decorators/returns.decorator.js';
import {
  BkashPaymentResponse,
  OnlinePaymentCheck,
  OnlinePaymentStart,
  PaymentDetails,
  PaymentMethodsResponse,
  PaymentRow,
  SmsMatchResponse,
} from './responses/payment.response.js';

@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly bkashService: BkashService,
    private readonly bkashMatcher: BkashMatcher,
    private readonly onlinePayments: OnlinePaymentsService,
  ) {}

  @Returns(PaymentDetails)
  @Post()
  @Roles(Role.Customer)
  async createPayment(
    @Body() payment: CreatePaymentDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<Payments> {
    return await this.paymentsService.createPayment(payment, user);
  }

  @Returns(PaymentMethodsResponse)
  @Get('methods')
  getMethods() {
    return this.bkashService.getMethods();
  }

  @Returns(BkashPaymentResponse)
  @Post('bkash')
  @Roles(Role.Customer)
  async payWithBkash(
    @Body() payment: BkashPaymentDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<Payments & { seatsHeld: boolean }> {
    return await this.bkashService.submit(payment, user);
  }

  @Returns(OnlinePaymentStart)
  @Post('online')
  @Roles(Role.Customer)
  @SkipAudit()
  async payOnline(
    @Body() { bookingId }: StartOnlinePaymentDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return await this.onlinePayments.start(bookingId, user);
  }

  @Returns(OnlinePaymentCheck)
  @Post('online/check')
  @HttpCode(HttpStatus.OK)
  @Public()
  @SkipAudit()
  async checkOnlinePayment(
    @Body() { transactionId, validationId }: CheckOnlinePaymentDto,
  ) {
    return await this.onlinePayments.check(transactionId, validationId);
  }

  @Returns(SmsMatchResponse)
  @Post('bkash/match')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.Admin)
  @SkipAudit()
  async matchMessages(
    @Body() body: MatchSmsDto,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ) {
    return await this.bkashMatcher.match(body.messages, user, context);
  }

  @Returns(PaymentDetails)
  @Patch(':id/confirm')
  @Roles(Role.Admin)
  async confirmPayment(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<Payments> {
    return await this.bkashService.confirm(id, user, context);
  }

  @Returns(PaymentDetails)
  @Patch(':id/reject')
  @Roles(Role.Admin)
  async rejectPayment(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: RejectPaymentDto,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<Payments> {
    return await this.bkashService.reject(id, body, user, context);
  }

  @Returns(PaymentDetails)
  @Patch(':id/refunded')
  @Roles(Role.Admin)
  async markRefunded(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<Payments> {
    return await this.bkashService.markRefunded(id, user, context);
  }

  @ReturnsPage(PaymentRow)
  @Get()
  @Roles(Role.Admin)
  async getAllPayments(@Query() query: PaymentQueryDto) {
    return await this.paymentsService.getAllPayments(query);
  }

  @Returns(PaymentDetails)
  @Get(':id')
  @Roles(Role.Customer, Role.Admin)
  async getPaymentById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ): Promise<Payments> {
    return await this.paymentsService.getPaymentById(id, user);
  }
}
