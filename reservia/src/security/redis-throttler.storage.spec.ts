import { Redis } from 'ioredis';
import { RedisThrottlerStorage } from './redis-throttler.storage.js';

// Runs the Lua script against a real Redis. Skipped when none is reachable
// (CI starts a Redis service for it).
const redis = new Redis({
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
  keyPrefix: `test:${Date.now()}:`,
  lazyConnect: true,
  enableOfflineQueue: false,
  maxRetriesPerRequest: 0,
  retryStrategy: () => null,
});
// no Redis is fine: the tests are skipped, so keep the error quiet
redis.on('error', () => undefined);
const available = await redis
  .connect()
  .then(() => true)
  .catch(() => false);

describe.skipIf(!available)('RedisThrottlerStorage (real Redis)', () => {
  const storage = new RedisThrottlerStorage(redis);

  afterAll(async () => {
    await redis.quit();
  });

  it('counts hits and blocks after the limit', async () => {
    const key = 'client-a';
    for (let i = 1; i <= 3; i++) {
      const r = await storage.increment(key, 60_000, 3, 30_000, 'default');
      expect(r.totalHits).toBe(i);
      expect(r.isBlocked).toBe(false);
      expect(r.timeToExpire).toBeGreaterThan(0);
    }
    const blocked = await storage.increment(key, 60_000, 3, 30_000, 'default');
    expect(blocked.isBlocked).toBe(true);
    expect(blocked.timeToBlockExpire).toBe(30);
  });

  it('keeps separate counters per throttler name', async () => {
    const a = await storage.increment('client-b', 60_000, 1, 1000, 'default');
    const b = await storage.increment('client-b', 60_000, 1, 1000, 'auth');
    expect(a.totalHits).toBe(1);
    expect(b.totalHits).toBe(1);
  });
});

if (!available) {
  redis.disconnect();
}
