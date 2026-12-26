import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { TooManyLoginAttempts } from '../../auth/login-attempts.service.js';
import { ErrorCode } from '../enums/error-code.enum.js';
import type { FieldError } from '../pipes/app-validation.pipe.js';

type Answer = { statusCode: HttpStatus; message: string; code?: ErrorCode };

const FIELD_OF: Partial<Record<string, string>> = {
  [ErrorCode.EmailTaken]: 'email',
  [ErrorCode.WrongEmailCode]: 'code',
  [ErrorCode.WrongPassword]: 'currentPassword',
  [ErrorCode.SamePassword]: 'newPassword',
  [ErrorCode.StartInPast]: 'startsAt',
  [ErrorCode.StartNotLater]: 'startsAt',
  [ErrorCode.EndBeforeStart]: 'endsAt',
  [ErrorCode.TooManyRows]: 'seatsPerRow',
  [ErrorCode.WrongPriceRange]: 'minPrice',
  [ErrorCode.WrongDateRange]: 'from',
  [ErrorCode.LocationNotActive]: 'locationId',
  [ErrorCode.PosterMissing]: 'poster',
  [ErrorCode.PosterNotReadable]: 'poster',
  [ErrorCode.TransactionIdUsed]: 'transactionId',
};

const BAD_VALUE: Answer = {
  statusCode: HttpStatus.BAD_REQUEST,
  message: 'A value is too large, too long or not readable',
};
const SAME_MOMENT: Answer = {
  statusCode: HttpStatus.CONFLICT,
  message: 'Someone changed this at the same moment, please try again',
  code: ErrorCode.ChangedAtSameMoment,
};
const DATABASE_BUSY: Answer = {
  statusCode: HttpStatus.SERVICE_UNAVAILABLE,
  message: 'The service is busy, please try again in a moment',
};

const DATABASE_ANSWERS: Record<string, Answer> = {
  '23505': {
    statusCode: HttpStatus.CONFLICT,
    message: 'A record with this value already exists',
  },
  '23503': {
    statusCode: HttpStatus.CONFLICT,
    message: 'This record is linked to other records',
  },
  '23514': {
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'A value breaks a database rule',
  },
  '22001': BAD_VALUE,
  '22003': BAD_VALUE,
  '22007': BAD_VALUE,
  '22008': BAD_VALUE,
  '22021': BAD_VALUE,
  '22P02': BAD_VALUE,
  '22P05': BAD_VALUE,
  '40001': SAME_MOMENT,
  '40P01': SAME_MOMENT,
  '53300': DATABASE_BUSY,
  '57P01': DATABASE_BUSY,
  '57P03': DATABASE_BUSY,
  ECONNREFUSED: DATABASE_BUSY,
  ECONNRESET: DATABASE_BUSY,
};
const NO_CONNECTION =
  /^(timeout exceeded when trying to connect|Connection terminated)/;

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('AllExceptionsFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let code: string | undefined;
    let fields: FieldError[] | undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      if (exception instanceof TooManyLoginAttempts) {
        response.setHeader('Retry-After', exception.retryAfterSeconds);
      }
      code = exception.errorCode;
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else {
        const details = body as {
          message?: string | string[];
          fields?: FieldError[];
        };
        message = details.message ?? message;
        fields = details.fields;
      }
    } else {
      const answer = this.databaseAnswer(exception);
      if (answer) {
        ({ statusCode, message, code } = answer);
      }
      if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
        this.logger.error(exception);
      }
    }

    response.status(statusCode).json({
      success: false,
      statusCode: statusCode,
      error: this.errorName(statusCode),
      code: code ?? HttpStatus[statusCode] ?? ErrorCode.InternalServerError,
      message: message,
      fields: fields ?? this.fieldOf(code, message),
      path: request.originalUrl,
      requestId: request.headers['x-request-id'] ?? null,
      timestamp: new Date().toISOString(),
    });
  }

  private fieldOf(
    code: string | undefined,
    message: string | string[],
  ): FieldError[] {
    const field = FIELD_OF[code ?? ''];
    return field ? [{ field: field, messages: [message].flat() }] : [];
  }

  private databaseAnswer(exception: unknown): Answer | undefined {
    const { code, message } = (exception ?? {}) as {
      code?: string;
      message?: string;
    };
    if (NO_CONNECTION.test(message ?? '')) {
      return DATABASE_BUSY;
    }
    return DATABASE_ANSWERS[code ?? ''];
  }

  private errorName(statusCode: number): string {
    const name = HttpStatus[statusCode] ?? 'INTERNAL_SERVER_ERROR';
    return name
      .split('_')
      .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
      .join(' ');
  }
}
