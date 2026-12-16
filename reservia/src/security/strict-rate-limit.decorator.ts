import { SetMetadata } from '@nestjs/common';

export const STRICT_RATE_LIMIT_KEY = 'strictRateLimit';

// Adds the stricter "auth" rate limit (RATE_LIMIT_AUTH_*) to a route, on top
// of the default limit. Use it on login, register and password routes.
export const StrictRateLimit = () => SetMetadata(STRICT_RATE_LIMIT_KEY, true);
