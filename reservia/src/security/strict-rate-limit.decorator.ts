import { SetMetadata } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';

const STRICT_RATE_LIMIT_KEY = 'strictRateLimit';

export const StrictRateLimit = () => SetMetadata(STRICT_RATE_LIMIT_KEY, true);

export function isStrict(context: ExecutionContext): boolean {
  return (
    Reflect.getMetadata(STRICT_RATE_LIMIT_KEY, context.getHandler()) === true
  );
}
