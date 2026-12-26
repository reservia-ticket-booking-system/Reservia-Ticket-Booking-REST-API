import { JwtService } from '@nestjs/jwt';
import { Redis } from 'ioredis';
import request from 'supertest';
import type { Response } from 'supertest';
import type { Api } from './support/api.js';

describe('Rate limit and IP blocking', () => {
  const changed = {
    IP_ALLOWLIST: '',
    REDIS_KEY_PREFIX: 'reservia-test-limit:',
    TRUST_PROXY: '1',
    RATE_LIMIT_MAX_REQUESTS: '4',
    RATE_LIMIT_MAX_REQUESTS_PER_IP: '6',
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
    for (const key of Object.keys(changed)) {
      if (before[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = before[key];
      }
    }
  });

  const open = async (times: number, ip: string, token?: string) => {
    const answers: Response[] = [];
    for (let i = 0; i < times; i++) {
      const req = request(api.app.getHttpServer())
        .get('/resources')
        .set('X-Forwarded-For', ip);
      answers.push(
        await (token ? req.set('Authorization', `Bearer ${token}`) : req),
      );
    }
    return answers;
  };
  const statuses = (answers: Response[]) => answers.map((res) => res.status);
  const ok = (times: number) => Array<number>(times).fill(200);

  it('counts visitors by address and never blocks them for reading', async () => {
    const answers = await open(14, '10.0.0.1');
    expect(statuses(answers)).toEqual([...ok(6), ...Array(8).fill(429)]);
    expect(Number(answers[13].headers['retry-after'])).toBeGreaterThan(0);
    expect(answers[13].body.code).toBe('TOO_MANY_REQUESTS');
    expect(statuses(await open(1, '10.0.0.2'))).toEqual([200]);
  });

  it('counts people who are logged in by account, not by address', async () => {
    const jwt = api.app.get(JwtService);
    const { id } = await api.db
      .query(`SELECT id FROM users WHERE email = 'admin@reservia.test'`)
      .then((rows: { id: number }[]) => rows[0]);
    const login = async () => {
      const res = await request(api.app.getHttpServer())
        .post('/auth/login')
        .set('X-Forwarded-For', '10.0.0.9')
        .send({ email: 'admin@reservia.test', password: 'Admin@1234' });
      return res.body.data.accessToken as string;
    };
    const token = await login();
    expect(statuses(await open(1, '10.0.0.1'))).toEqual([429]);
    expect(statuses(await open(4, '10.0.0.1', token))).toEqual(ok(4));
    expect(statuses(await open(1, '10.0.0.3', token))).toEqual([429]);

    const forged = await new JwtService({ secret: 'other' }).signAsync({ id });
    expect(statuses(await open(1, '10.0.0.1', forged))).toEqual([429]);
    expect(jwt.verify<{ id: number }>(token).id).toBe(id);
  });

  it('limits logins, then blocks the address', async () => {
    const login = async () =>
      (
        await api.call('post', '/auth/login', null, {
          email: 'nobody@example.com',
          password: 'Wrong@12345',
        })
      ).status;
    const seen: number[] = [];
    for (let i = 0; i < 6; i++) {
      seen.push(await login());
    }
    expect(seen).toEqual([401, 401, 401, 429, 429, 403]);
    expect((await api.call('get', '/resources')).status).toBe(403);
  });
});
