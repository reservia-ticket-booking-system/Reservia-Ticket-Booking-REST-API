import { isIPv6 } from 'node:net';
import type { Request } from 'express';

export function clientIp(req: Pick<Request, 'ip' | 'socket'>): string {
  const ip = req.ip ?? req.socket?.remoteAddress ?? 'unknown';
  return ip.startsWith('::ffff:') ? ip.slice(7) : ip;
}

export function networkOf(ip: string): string {
  if (!isIPv6(ip)) {
    return ip;
  }
  const [start, end] = ip
    .split('%')[0]
    .split('::')
    .map((part) => part.split(':').filter(Boolean));
  const zeros = Array<string>(8 - start.length - (end?.length ?? 0)).fill('0');
  const network = [...start, ...zeros, ...(end ?? [])].slice(0, 4);
  return `${network.map((group) => parseInt(group, 16).toString(16)).join(':')}::/64`;
}
