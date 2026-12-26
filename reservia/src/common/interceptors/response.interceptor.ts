import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Type } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, map } from 'rxjs';
import { RETURNS_KEY } from '../decorators/returns.decorator.js';
import { pickFields } from '../pick-fields.js';
import { isEventStream } from './is-event-stream.js';

export type ApiResponse = {
  success: true;
  message: string;
  data: unknown;
  meta?: unknown;
};

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse> {
    if (isEventStream(context)) {
      return next.handle() as Observable<ApiResponse>;
    }
    const type = this.reflector.get<Type | null | undefined>(
      RETURNS_KEY,
      context.getHandler(),
    );
    return next.handle().pipe(
      map((result: unknown) => {
        if (typeof result === 'string') {
          return { success: true, message: result, data: null };
        }
        if (
          result !== null &&
          typeof result === 'object' &&
          'data' in result &&
          'meta' in result
        ) {
          const page = result as { data: unknown; meta: unknown };
          return {
            success: true,
            message: 'OK',
            data: this.pick(type, page.data),
            meta: page.meta,
          };
        }

        return { success: true, message: 'OK', data: this.pick(type, result) };
      }),
    );
  }

  private pick(type: Type | null | undefined, data: unknown): unknown {
    return (type ? pickFields(type, data) : data) ?? null;
  }
}
