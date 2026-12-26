import type { CookieOptions, Request, Response } from 'express';
import type { LoginTokens } from './sessions.service.js';

const NAME = 'reservia_refresh';

const options = (): CookieOptions => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/auth',
});

export function readRefreshCookie(request: Request): string | undefined {
  const value = (request.cookies as Record<string, unknown>)[NAME];
  return typeof value === 'string' ? value : undefined;
}

export function sendTokens(
  response: Response,
  tokens: LoginTokens,
): { accessToken: string } {
  if (tokens.refreshToken) {
    response.cookie(NAME, tokens.refreshToken, {
      ...options(),
      maxAge: tokens.maxAge,
    });
  }
  return { accessToken: tokens.accessToken };
}

export function clearRefreshCookie(response: Response): void {
  response.clearCookie(NAME, options());
}
