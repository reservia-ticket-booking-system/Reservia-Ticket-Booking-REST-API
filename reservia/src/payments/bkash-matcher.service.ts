import {
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payments } from './entities/payments.entity.js';
import { BkashService } from './bkash.service.js';
import { lastElevenDigits, readBkashSms } from './bkash-sms.js';
import type { BkashSms } from './bkash-sms.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { PaymentMethod } from '../common/enums/payment-method.enum.js';
import { PaymentStatus } from '../common/enums/payment-status.enum.js';
import { SmsMatch } from '../common/enums/sms-match.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

const MAX_MESSAGES = 50;

export type SmsResult = {
  result: SmsMatch;
  message: string;
  transactionId: string | null;
  amount: number | null;
  paymentId: number | null;
  bookingId: number | null;
};

@Injectable()
export class BkashMatcher {
  private readonly logger = new Logger('BkashMatcher');

  constructor(
    @InjectRepository(Payments)
    private readonly paymentsRepo: Repository<Payments>,
    private readonly bkashService: BkashService,
  ) {}

  async match(
    text: string,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<{ confirmed: number; results: SmsResult[] }> {
    const messages = readBkashSms(text);
    if (messages.length === 0) {
      throw new BadRequestException('No bKash message was found in this text', {
        errorCode: ErrorCode.NoSmsFound,
      });
    }
    if (messages.length > MAX_MESSAGES) {
      throw new BadRequestException(
        `Send at most ${MAX_MESSAGES} messages at a time`,
        { errorCode: ErrorCode.TooManySms },
      );
    }
    const results: SmsResult[] = [];
    for (const message of messages) {
      results.push(await this.matchOne(message, user, context));
    }
    return {
      confirmed: results.filter((item) => item.result === SmsMatch.Confirmed)
        .length,
      results: results,
    };
  }

  private async matchOne(
    sms: BkashSms,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<SmsResult> {
    const { money } = sms;
    const answer = (
      result: SmsMatch,
      message: string,
      payment: Payments | null = null,
    ): SmsResult => ({
      result: result,
      message: message,
      transactionId: money?.transactionId ?? null,
      amount: money?.amount ?? null,
      paymentId: payment?.id ?? null,
      bookingId: payment?.booking.id ?? null,
    });

    if (!money) {
      return answer(
        SmsMatch.Unreadable,
        `This is not a message about received money: "${sms.text}"`,
      );
    }
    const payment = await this.paymentsRepo.findOne({
      where: {
        transactionId: money.transactionId,
        paymentMethod: PaymentMethod.Bkash,
      },
      relations: { booking: true },
      order: { id: 'DESC' },
    });
    if (!payment) {
      return answer(
        SmsMatch.NotFound,
        'No customer has sent this transaction ID yet',
      );
    }
    if (payment.status !== PaymentStatus.Pending) {
      return answer(
        SmsMatch.AlreadyChecked,
        `This payment is already ${payment.status}`,
        payment,
      );
    }
    if (Number(payment.amount) !== money.amount) {
      return answer(
        SmsMatch.AmountDiffers,
        `The booking costs ${payment.amount}, the message says ${money.amount}`,
        payment,
      );
    }
    if (lastElevenDigits(payment.senderNumber) !== money.senderNumber) {
      return answer(
        SmsMatch.SenderDiffers,
        `The customer wrote ${payment.senderNumber}, the message says ${money.senderNumber}`,
        payment,
      );
    }

    try {
      await this.bkashService.confirm(payment.id, user, context);
      return answer(SmsMatch.Confirmed, 'Payment confirmed', payment);
    } catch (error) {
      if (error instanceof HttpException) {
        return answer(SmsMatch.NotConfirmed, error.message, payment);
      }
      this.logger.error(error);
      return answer(
        SmsMatch.NotConfirmed,
        'Something went wrong, try this one by hand',
        payment,
      );
    }
  }
}
