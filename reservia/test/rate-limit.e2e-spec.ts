import { Redis } from 'ioredis';
import type { Api } from './support/api.js';

describe('Rate limit and IP blocking', () => {
  const changed = {
    IP_ALLOWLIST: '',
    REDIS_KEY_PREFIX: 'reservia-test-limit:',
    RATE_LIMIT_AUTH_MAX_REQUESTS: '3',
    IP_BLOCK_AFTER_VIOLATIONS: '2',
  };
  const before = { ...process.env };
  let api: Api;

  const clean = async () => {
    const redis = new Redis({
      host: process.env.REDIS_HOST ?? 'localhost',
      port: Number(process.env.REDIS_PORT ?? 6379),
      password: process.env.REDIS_PASSWORD || undefined,
      db: Number(process.env.REDIS_DB ?? 0),
    });
    const keys = await redis.keys(`${changed.REDIS_KEY_PREFIX}*`);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
    await redis.quit();
  };

  beforeAll(async () => {
    Object.assign(process.env, changed);
    await clean();
    const support = await import('./support/api.js');
    api = await support.Api.start();
  });

  afterAll(async () => {
    await api.stop();
    await clean();
    Object.assign(process.env, {
      IP_ALLOWLIST: before.IP_ALLOWLIST,
      REDIS_KEY_PREFIX: before.REDIS_KEY_PREFIX,
    });
  });

  it('limits logins, then blocks the address', async () => {
    const login = async () =>
      (
        await api.call('post', '/auth/login', null, {
          email: 'nobody@example.com',
          password: 'Wrong@12345',
        })
      ).status;
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      statuses.push(await login());
    }
    expect(statuses).toEqual([401, 401, 401, 429, 429, 403]);
    expect((await api.call('get', '/resources')).status).toBe(403);
  });
});
