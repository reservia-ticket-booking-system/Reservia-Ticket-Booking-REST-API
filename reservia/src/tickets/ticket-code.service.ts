import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { ErrorCode } from '../common/enums/error-code.enum.js';

export const STEP_SECONDS = 30;
const PATTERN = /^RSV1\.([A-Z0-9-]{4,30})\.(\d{1,12})\.([\w-]{22})$/;

@Injectable()
export class TicketCode {
  private readonly secret: string;

  constructor(config: ConfigService) {
    this.secret =
      config.get<string>('TICKET_CODE_SECRET') ||
      config.getOrThrow<string>('JWT_SECRET');
  }

  keyOf(ticketNumber: string): string {
    return createHmac('sha256', this.secret)
      .update(`ticket-code:${ticketNumber}`)
      .digest('base64url');
  }

  create(ticketNumber: string, now = Date.now()): string {
    const step = this.stepAt(now);
    return `RSV1.${ticketNumber}.${step}.${this.sign(ticketNumber, step)}`;
  }

  read(code: string, now = Date.now()): string {
    const [, ticketNumber, step, signature] = PATTERN.exec(code.trim()) ?? [];
    if (
      !ticketNumber ||
      !timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(this.sign(ticketNumber, Number(step))),
      )
    ) {
      throw new BadRequestException('This is not a Reservia ticket', {
        errorCode: ErrorCode.NotATicket,
      });
    }
    if (Math.abs(this.stepAt(now) - Number(step)) > 1) {
      throw new ConflictException(
        'This code is old, it may be a screenshot; ask to open the ticket again',
        { errorCode: ErrorCode.TicketCodeOld },
      );
    }
    return ticketNumber;
  }

  private stepAt(time: number): number {
    return Math.floor(time / 1000 / STEP_SECONDS);
  }

  private sign(ticketNumber: string, step: number): string {
    return createHmac('sha256', this.keyOf(ticketNumber))
      .update(`${ticketNumber}.${step}`)
      .digest()
      .subarray(0, 16)
      .toString('base64url');
  }
}
