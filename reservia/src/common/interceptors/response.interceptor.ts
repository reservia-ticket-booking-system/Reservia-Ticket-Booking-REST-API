import {CallHandler,ExecutionContext,Injectable,NestInterceptor} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { isEventStream } from './is-event-stream.js';

export type ApiResponse = {
  success: true;
  message: string;
  data: unknown;
  meta?: unknown;
};

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse> {
    if (isEventStream(context)) {
      return next.handle() as Observable<ApiResponse>;
    }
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
            data: page.data,
            meta: page.meta,
          };
        }

        return { success: true, message: 'OK', data: result ?? null };
      }),
    );
  }
}
