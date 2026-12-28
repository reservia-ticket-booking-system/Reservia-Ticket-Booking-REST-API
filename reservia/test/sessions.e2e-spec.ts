import request from 'supertest';
import type { Response } from 'supertest';
import { Api, PASSWORD } from './support/api.js';
import type { Person } from './support/api.js';

const DAY = 86_400;

describe('Login sessions', () => {
  let api: Api;
  let admin: Person;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
  });

  afterAll(async () => {
    await api.stop();
  });

  const post = async (path: string, cookie = '', body: object = {}) =>
    await request(api.app.getHttpServer())
      .post(path)
      .set('Cookie', cookie)
      .send(body);
  const login = async (email: string, password = PASSWORD) =>
    await post('/auth/login', '', { email, password });
  const setCookie = (res: Response) =>
    ((res.headers['set-cookie'] as unknown as string[]) ?? [])[0] ?? '';
  const cookie = (res: Response) => setCookie(res).split(';')[0];
  const token = (res: Response) => res.body.data.accessToken as string;
  const me = async (person: Person, accessToken: string) =>
    (await api.call('get', '/auth/me', { ...person, token: accessToken }))
      .status;
  const makeOlder = async (person: Person, seconds: number) => {
    await api.db.query(
      `UPDATE sessions SET refreshed_at = refreshed_at - $2 * interval '1 second' WHERE user_id = $1`,
      [person.id, seconds],
    );
  };

  it('puts the long token in a protected cookie, not in the answer', async () => {
    const person = await api.customer();
    const res = await login(person.email);
    expect(Object.keys(res.body.data)).toEqual(['accessToken']);
    const header = setCookie(res);
    expect(header).toMatch(/^reservia_refresh=[0-9a-f-]{36}\.[\w-]{43};/);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Strict');
    expect(header).toContain('Path=/auth');
    expect(header).toContain(`Max-Age=${7 * DAY}`);
    const adminLogin = await login('admin@reservia.test', 'Admin@1234');
    expect(setCookie(adminLogin)).toContain(`Max-Age=${DAY};`);

    const secret = cookie(res).split('=')[1];
    const rows = await api.db.query(
      'SELECT * FROM sessions WHERE user_id = $1',
      [person.id],
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(JSON.stringify(rows)).not.toContain(secret);
  });

  it('gives a new token without a password and moves the end forward', async () => {
    const person = await api.customer();
    const first = await login(person.email);
    await api.db.query(
      `UPDATE sessions SET expires_at = now() + interval '1 hour' WHERE user_id = $1`,
      [person.id],
    );
    const second = await post('/auth/refresh', cookie(first));
    expect(second.status).toBe(200);
    expect(cookie(second)).not.toBe(cookie(first));
    expect(await me(person, token(second))).toBe(200);
    const [{ days }] = await api.db.query(
      `SELECT extract(epoch FROM max(expires_at) - now()) / 86400 AS days FROM sessions WHERE user_id = $1`,
      [person.id],
    );
    expect(Number(days)).toBeGreaterThan(6.9);
    expect((await post('/auth/refresh', cookie(second))).status).toBe(200);
  });

  it('survives two tabs that refresh at the same time', async () => {
    const person = await api.customer();
    const first = await login(person.email);
    const answers = await Promise.all(
      Array.from({ length: 5 }, () => post('/auth/refresh', cookie(first))),
    );
    expect(answers.map((res) => res.status)).toEqual([200, 200, 200, 200, 200]);
    const withCookie = answers.filter((res) => setCookie(res));
    expect(withCookie).toHaveLength(1);
    expect((await post('/auth/refresh', cookie(withCookie[0]))).status).toBe(
      200,
    );
  });

  it('closes the login when an old token is used again later', async () => {
    const person = await api.customer();
    const first = await login(person.email);
    const second = await post('/auth/refresh', cookie(first));
    await makeOlder(person, 31);
    const stolen = await post('/auth/refresh', cookie(first));
    expect(stolen.status).toBe(401);
    expect(setCookie(stolen)).toMatch(/^reservia_refresh=;/);
    expect((await post('/auth/refresh', cookie(second))).status).toBe(401);
    expect(await me(person, token(second))).toBe(401);
    expect(await me(person, person.token)).toBe(200);
  });

  it('refuses a missing, broken or finished cookie', async () => {
    const person = await api.customer();
    const res = await login(person.email);
    for (const value of [
      '',
      'reservia_refresh=',
      'reservia_refresh=hello',
      `reservia_refresh=${'-'.repeat(36)}.${'a'.repeat(43)}`,
      `reservia_refresh=00000000-0000-0000-0000-000000000000.${'a'.repeat(43)}`,
      'reservia_refresh=j:{"a":1}',
    ]) {
      expect((await post('/auth/refresh', value)).status).toBe(401);
    }
    await api.db.query(
      'UPDATE sessions SET expires_at = now() WHERE user_id = $1',
      [person.id],
    );
    expect(await me(person, token(res))).toBe(401);
    expect((await post('/auth/refresh', cookie(res))).status).toBe(401);
  });

  it('logs out one device at once and leaves the other alone', async () => {
    const person = await api.customer();
    const phone = await login(person.email);
    const laptop = await login(person.email);
    const out = await post('/auth/logout', cookie(phone));
    expect(out.status).toBe(200);
    expect(setCookie(out)).toMatch(/^reservia_refresh=;/);
    expect(await me(person, token(phone))).toBe(401);
    expect((await post('/auth/refresh', cookie(phone))).status).toBe(401);
    expect(await me(person, token(laptop))).toBe(200);

    const byToken = await api.call('post', '/auth/logout', {
      ...person,
      token: token(laptop),
    });
    expect(byToken.status).toBe(200);
    expect(await me(person, token(laptop))).toBe(401);
    expect((await post('/auth/logout')).status).toBe(200);
  });

  it('logs out every device', async () => {
    const person = await api.customer();
    const other = await api.customer();
    const phone = await login(person.email);
    const laptop = await login(person.email);
    expect((await post('/auth/logout-all')).status).toBe(401);
    const res = await api.call('post', '/auth/logout-all', {
      ...person,
      token: token(laptop),
    });
    expect(res.status).toBe(200);
    for (const old of [person.token, token(phone), token(laptop)]) {
      expect(await me(person, old)).toBe(401);
    }
    expect((await post('/auth/refresh', cookie(phone))).status).toBe(401);
    expect(await me(other, other.token)).toBe(200);
  });

  it('ends every login after a password change or a switched-off account', async () => {
    const person = await api.customer();
    const phone = await login(person.email);
    const wrong = await api.call('patch', '/auth/change-password', person, {
      currentPassword: 'Wrong@12345',
      newPassword: 'Other@12345',
    });
    expect(wrong.status).toBe(400);
    const changed = await api.call('patch', '/auth/change-password', person, {
      currentPassword: PASSWORD,
      newPassword: 'Changed@123',
    });
    expect(changed.status).toBe(200);
    expect(await me(person, token(phone))).toBe(401);
    expect((await post('/auth/refresh', cookie(phone))).status).toBe(401);

    const fresh = await login(person.email, 'Changed@123');
    expect(await me(person, token(fresh))).toBe(200);
    await api.call('patch', `/users/${person.id}`, admin, { isActive: false });
    expect(await me(person, token(fresh))).toBe(401);
    expect((await post('/auth/refresh', cookie(fresh))).status).toBe(401);
  });

  it('removes the logins of a deleted user', async () => {
    const person = await api.customer();
    const res = await api.call('delete', `/users/${person.id}`, admin);
    expect(res.status).toBe(200);
    expect(await me(person, person.token)).toBe(401);
  });
});

describe('Wrong passwords', () => {
  let api: Api;

  beforeAll(async () => {
    api = await Api.start();
    api.app.set('trust proxy', 1);
  });

  afterAll(async () => {
    await api.stop();
  });

  let block = 0;
  const newIp = () => `198.51.${Math.floor(Math.random() * 250)}.${++block}`;
  const login = async (email: string, password: string, ip: string) =>
    await request(api.app.getHttpServer())
      .post('/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password });

  it('stops one address after 5 wrong tries, the owner can still log in', async () => {
    const person = await api.customer();
    const [bad, home] = [newIp(), newIp()];
    for (let i = 0; i < 5; i++) {
      expect((await login(person.email, 'Wrong@123', bad)).status).toBe(401);
    }
    const stopped = await login(person.email, PASSWORD, bad);
    expect(stopped.status).toBe(429);
    expect(stopped.body.message).toMatch(/try again in 15 minute/);
    const wait = Number(stopped.headers['retry-after']);
    expect(wait).toBeGreaterThan(890);
    expect(wait).toBeLessThanOrEqual(900);
    expect((await login(person.email, PASSWORD, home)).status).toBe(200);
  });

  it('forgets the wrong tries after a right password', async () => {
    const person = await api.customer();
    const ip = newIp();
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 3; i++) {
        expect((await login(person.email, 'Wrong@123', ip)).status).toBe(401);
      }
      expect((await login(person.email, PASSWORD, ip)).status).toBe(200);
    }
  });

  it('lets the owner in while many addresses guess the password', async () => {
    const person = await api.customer();
    const guessers = Array.from({ length: 20 }, newIp);
    const guess = async () => {
      const answers = await Promise.all(
        guessers.map((ip) => login(person.email, 'Wrong@123', ip)),
      );
      return answers.map(({ status }) => status);
    };
    expect(await guess()).toEqual(Array(20).fill(401));
    expect(await guess()).toEqual(Array(20).fill(429));
    expect(api.mail.locked).toEqual([person.email]);
    const logs = await api.call(
      'get',
      `/audit-logs?entityName=users&entityId=${person.id}`,
      await api.admin(),
    );
    expect(logs.body.data[0]).toMatchObject({
      action: 'UPDATE',
      newValues: { login: 'Too many wrong tries' },
    });

    const home = newIp();
    expect((await login(person.email, PASSWORD, home)).status).toBe(200);
    expect((await login(person.email, 'Wrong@123', home)).status).toBe(401);
    expect((await login(person.email, PASSWORD, home)).status).toBe(429);
    const me = await api.call('get', '/auth/me', person);
    expect(me.status).toBe(200);

    await api.call('post', '/auth/forgot-password', null, {
      email: person.email,
    });
    await vi.waitFor(() => expect(api.mail.resetLinks).toHaveLength(1));
    const reset = await api.call('post', '/auth/reset-password', null, {
      token: api.mail.resetLinks[0].split('token=')[1],
      newPassword: 'Changed@123',
    });
    expect(reset.status).toBe(200);
    expect((await login(person.email, 'Changed@123', newIp())).status).toBe(
      200,
    );
  });

  it('counts a whole IPv6 network as one address', async () => {
    const person = await api.customer();
    const answers: number[] = [];
    for (let i = 1; i <= 6; i++) {
      const ip = `2001:db8:a:7::${i}`;
      answers.push((await login(person.email, 'Wrong@123', ip)).status);
    }
    expect(answers).toEqual([401, 401, 401, 401, 401, 429]);
  });

  it('treats an unknown email the same way and sends no mail', async () => {
    const email = api.newEmail('nobody');
    const ip = newIp();
    const answers: number[] = [];
    for (let i = 0; i < 6; i++) {
      answers.push((await login(email, 'Wrong@123', ip)).status);
    }
    expect(answers).toEqual([401, 401, 401, 401, 401, 429]);
    expect(api.mail.locked).not.toContain(email);
  });
});
