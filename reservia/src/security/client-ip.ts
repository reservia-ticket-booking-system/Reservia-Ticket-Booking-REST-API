import type { Request } from 'express';

// req.ip already honours the TRUST_PROXY setting (X-Forwarded-For behind
// nginx). IPv4-mapped IPv6 addresses (::ffff:1.2.3.4) are shown as IPv4.
export function clientIp(req: Pick<Request, 'ip' | 'socket'>): string {
  const ip = req.ip ?? req.socket?.remoteAddress ?? 'unknown';
  return ip.startsWith('::ffff:') ? ip.slice(7) : ip;
}
