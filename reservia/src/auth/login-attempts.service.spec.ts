import { ConfigService } from '@nestjs/config';
import type { Redis } from 'ioredis';
import { networkOf } from '../security/client-ip.js';
import { LoginAttemptsService } from './login-attempts.service.js';
import { LoginCounters } from './login-counters.js';

const limits = { ip: 5, account: 20, lockMs: 900_000 };

describe('Wrong passwords without Redis', () => {
  const down = () => Promise.reject(new Error('Redis is down'));
  let attempts: LoginAttemptsService;

  beforeEach(() => {
    attempts = new LoginAttemptsService(
      { eval: down, del: down } as unknown as Redis,
      new ConfigService({}),
    );
  });

  it('stops one address after 5 tries, not the others', async () => {
    for (let i = 0; i < 5; i++) {
      await attempts.start('a@reservia.test', '10.0.0.1');
    }
    await expect(
      attempts.start('a@reservia.test', '10.0.0.1'),
    ).rejects.toMatchObject({ retryAfterSeconds: 900 });
    await attempts.start('a@reservia.test', '10.0.0.2');
    await attempts.start('b@reservia.test', '10.0.0.1');
  });

  it('keeps the owner in after 20 tries from others', async () => {
    const last: boolean[] = [];
    for (let i = 1; i <= 20; i++) {
      const { isLast } = await attempts.start('a@reservia.test', `10.0.1.${i}`);
      last.push(isLast);
    }
    expect(last.indexOf(true)).toBe(19);
    await expect(attempts.start('a@reservia.test', '10.0.1.1')).rejects.toThrow(
      'Too many wrong passwords',
    );
    await attempts.start('a@reservia.test', '10.0.2.1');
    await attempts.succeed('a@reservia.test', '10.0.2.1');
    await attempts.start('a@reservia.test', '10.0.2.1');
  });

  it('starts again after a password reset', async () => {
    for (let i = 0; i < 5; i++) {
      await attempts.start('a@reservia.test', '10.0.0.1');
    }
    await attempts.clear('a@reservia.test', '10.0.0.1');
    await attempts.start('a@reservia.test', '10.0.0.1');
  });
});

describe('LoginCounters', () => {
  it('forgets after the time is over', () => {
    const counters = new LoginCounters();
    for (let i = 0; i < 5; i++) {
      counters.start(['ip', 'account'], limits, 0);
    }
    expect(counters.start(['ip', 'account'], limits, 899_000)).toEqual([
      1000, 0,
    ]);
    expect(counters.start(['ip', 'account'], limits, 900_000)).toEqual([0, 1]);
  });

  it('never keeps more than 10,000 counters', () => {
    const counters = new LoginCounters();
    for (let i = 0; i < 6000; i++) {
      counters.start([`ip-${i}`, `account-${i}`], limits, 0);
    }
    expect(counters.size).toBe(10_000);
  });
});

describe('networkOf', () => {
  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['2001:db8:a:7::1', '2001:db8:a:7::/64'],
    ['2001:0db8:000a:0007:1:2:3:4', '2001:db8:a:7::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['::1', '0:0:0:0::/64'],
    ['fe80::1%eth0', 'fe80:0:0:0::/64'],
    ['unknown', 'unknown'],
  ])('%s belongs to %s', (ip, network) => {
    expect(networkOf(ip)).toBe(network);
  });
});
