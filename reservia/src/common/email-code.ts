import { createHmac, randomInt, timingSafeEqual } from 'crypto';

export const CODE_RESEND_WAIT_MS = 60_000;
export const MAX_WRONG_CODES = 5;

export function newEmailCode(): string {
  return String(randomInt(1_000_000)).padStart(6, '0');
}

export function hashEmailCode(
  secret: string,
  owner: string | number,
  code: string,
): string {
  return createHmac('sha256', secret).update(`${owner}:${code}`).digest('hex');
}

export function isSameHash(one: string, other: string): boolean {
  return timingSafeEqual(Buffer.from(one), Buffer.from(other));
}
