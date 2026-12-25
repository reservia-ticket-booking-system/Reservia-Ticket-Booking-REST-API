import { ConfigService } from '@nestjs/config';
import type { Redis } from 'ioredis';
import { IpBlockService } from './ip-block.service.js';

function fakeRedis() {
  const store = new Map<string, string>();
  const ttl = new Map<string, number>();
  return {
    store,
    ttl,
    get: vi.fn(async (k: string) => store.get(k) ?? null),
    set: vi.fn(async (k: string, v: string, _ex?: string, secs?: number) => {
      store.set(k, v);
      if (secs) ttl.set(k, secs);
      return 'OK';
    }),
    del: vi.fn(async (k: string) => (store.delete(k) ? 1 : 0)),
    incr: vi.fn(async (k: string) => {
      const n = Number(store.get(k) ?? 0) + 1;
      store.set(k, String(n));
      return n;
    }),
    expire: vi.fn(async () => 1),
    scan: vi.fn(async () => [
      '0',
      [...store.keys()]
        .filter((k) => k.startsWith('ipblock:'))
        .map((k) => `reservia:${k}`),
    ]),
    mget: vi.fn(async (...keys: string[]) =>
      keys.map((k) => store.get(k) ?? null),
    ),
  };
}

function makeService(env: Record<string, string> = {}) {
  const redis = fakeRedis();
  const config = new ConfigService({
    IP_BLOCK_AFTER_VIOLATIONS: '3',
    IP_BLOCK_MINUTES: '15',
    IP_BLOCK_WINDOW_MINUTES: '10',
    IP_ALLOWLIST: '10.0.0.1',
    ...env,
  });
  const service = new IpBlockService(redis as unknown as Redis, config);
  return { service, redis };
}

describe('IpBlockService', () => {
  it('blocks and unblocks an IP', async () => {
    const { service, redis } = makeService();
    await service.block('1.2.3.4', 'test', 7, 60);
    expect(redis.ttl.get('ipblock:1.2.3.4')).toBe(3600);
    expect((await service.getBlock('1.2.3.4'))?.blockedBy).toBe(7);
    expect(await service.unblock('1.2.3.4')).toBe(true);
    expect(await service.getBlock('1.2.3.4')).toBeNull();
    expect(await service.unblock('1.2.3.4')).toBe(false);
  });

  it('blocks without expiry when no minutes are given', async () => {
    const { service, redis } = makeService();
    const block = await service.block('1.2.3.4', 'test', 1);
    expect(block.expiresAt).toBeNull();
    expect(redis.ttl.has('ipblock:1.2.3.4')).toBe(false);
  });

  it('auto-blocks after the configured number of violations', async () => {
    const { service } = makeService();
    await service.recordViolation('5.6.7.8');
    await service.recordViolation('5.6.7.8');
    expect(await service.getBlock('5.6.7.8')).toBeNull();
    await service.recordViolation('5.6.7.8');
    const block = await service.getBlock('5.6.7.8');
    expect(block?.blockedBy).toBe('auto');
    expect(block?.expiresAt).not.toBeNull();
  });

  it('takes single addresses and ranges in the allowlist', () => {
    const { service } = makeService({
      IP_ALLOWLIST: '10.0.0.1, 10.244.0.0/16,fd00::/8',
    });
    const allowed = ['10.0.0.1', '10.244.7.9', 'fd00::5'];
    const others = ['10.0.0.2', '10.245.0.1', 'fe80::1', '1.2.3.4', 'unknown'];
    expect(allowed.every((ip) => service.isAllowlisted(ip))).toBe(true);
    expect(others.some((ip) => service.isAllowlisted(ip))).toBe(false);
  });

  it('does not start with a wrong address in the allowlist', () => {
    for (const wrong of [
      'website',
      '10.0.0.0/33',
      '10.0.0.0/',
      '10.0.0/8',
      '10.0.0.0/8/8',
    ]) {
      expect(() => makeService({ IP_ALLOWLIST: wrong })).toThrow(wrong);
    }
  });

  it('never blocks an allowlisted IP', async () => {
    const { service } = makeService();
    for (let i = 0; i < 5; i++) await service.recordViolation('10.0.0.1');
    expect(await service.getBlock('10.0.0.1')).toBeNull();
  });

  it('lists current blocks', async () => {
    const { service } = makeService();
    await service.block('1.1.1.1', 'a', 1, 5);
    await service.block('2.2.2.2', 'b', 1);
    const ips = (await service.list()).map((b) => b.ip).sort();
    expect(ips).toEqual(['1.1.1.1', '2.2.2.2']);
  });

  it('fails open when Redis is down', async () => {
    const { service, redis } = makeService();
    redis.get.mockRejectedValueOnce(new Error('down'));
    expect(await service.getBlock('1.2.3.4')).toBeNull();
  });
});
