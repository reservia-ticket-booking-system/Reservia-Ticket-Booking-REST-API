import { Api } from './support/api.js';
import type { Person } from './support/api.js';

describe('Error answers', () => {
  let api: Api;
  let admin: Person;
  let organizer: Person;
  let alice: Person;
  let bob: Person;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
    organizer = await api.organizer(admin);
    alice = await api.customer();
    bob = await api.customer();
  });

  afterAll(async () => {
    await api.stop();
  });

  type Call = Parameters<Api['call']>;
  const fail = async (...call: Call) => {
    const { status, body } = await api.call(...call);
    expect(body).toMatchObject({ success: false, statusCode: status });
    return [status, body.code];
  };

  it('names every wrong field', async () => {
    const res = await api.call('post', '/auth/register', null, {
      name: 'A',
      email: 'x',
      password: 'Test@12345',
      extra: 1,
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_VALUES');
    expect(res.body.fields).toEqual([
      { field: 'extra', messages: ['property extra should not exist'] },
      {
        field: 'name',
        messages: ['name must be longer than or equal to 3 characters'],
      },
      { field: 'email', messages: ['email must be an email'] },
    ]);
    expect(res.body.message).toEqual(
      res.body.fields.flatMap((f: { messages: string[] }) => f.messages),
    );
  });

  it('gives each reason of a refused seat its own code', async () => {
    const event = await api.event(organizer, { capacity: 10 });
    const hold = (who: Person, seat: number): Call => [
      'post',
      '/holds',
      who,
      { seatId: event.seats[seat] },
    ];
    await api.hold(alice, event.seats[0]);
    expect(await fail(...hold(bob, 0))).toEqual([409, 'SEAT_HELD']);
    await api.pay(bob, await api.book(bob, [event.seats[1]]));
    expect(await fail(...hold(alice, 1))).toEqual([409, 'SEAT_SOLD']);
    await api.call('patch', `/seats/${event.seats[2]}`, organizer, {
      status: 'blocked',
    });
    expect(await fail(...hold(alice, 2))).toEqual([409, 'SEAT_BLOCKED']);
    for (const seat of [3, 4, 5]) {
      await api.hold(alice, event.seats[seat]);
    }
    expect(await fail(...hold(alice, 6))).toEqual([409, 'SEAT_LIMIT']);
    await api.call('patch', `/resources/${event.id}`, organizer, {
      isAvailable: false,
    });
    expect(await fail(...hold(bob, 7))).toEqual([409, 'RESOURCE_NOT_OPEN']);
  });

  it('tells the reasons of a refused login apart', async () => {
    const email = api.newEmail('new');
    const password = 'Test@12345';
    await api.call('post', '/auth/register', null, {
      name: 'New Person',
      email,
      password,
    });
    const login = (body: object): Call => ['post', '/auth/login', null, body];
    expect(await fail(...login({ email, password }))).toEqual([
      403,
      'EMAIL_NOT_VERIFIED',
    ]);
    expect(await fail(...login({ email, password: 'Wrong@123' }))).toEqual([
      401,
      'WRONG_LOGIN',
    ]);
    expect(await fail('get', '/auth/me')).toEqual([401, 'UNAUTHORIZED']);
    expect(await fail('get', '/users', alice)).toEqual([403, 'FORBIDDEN']);
    expect(await fail('get', '/nothing')).toEqual([404, 'NOT_FOUND']);
  });

  it('points to the field when a rule breaks, not only a format', async () => {
    const wrong = await api.call('patch', '/auth/change-password', alice, {
      currentPassword: 'Other@12345',
      newPassword: 'Next@12345',
    });
    expect(wrong.body).toMatchObject({
      code: 'WRONG_PASSWORD',
      fields: [
        {
          field: 'currentPassword',
          messages: ['Current password is incorrect'],
        },
      ],
    });
    const taken = await api.call('post', '/auth/register', null, {
      name: 'Alice Again',
      email: alice.email,
      password: 'Test@12345',
    });
    expect(taken.body.code).toBe('EMAIL_TAKEN');
    expect(taken.body.fields[0].field).toBe('email');
  });

  it('refuses a login that has ended, also on open pages', async () => {
    const event = await api.event(organizer);
    const path = `/resources/${event.id}/seat-map`;
    const visitor = await api.customer();
    await api.hold(visitor, event.seats[0]);
    const mine = await api.call('get', path, visitor);
    expect(mine.body.data.seats[0].availability).toBe('Held by you');
    expect((await api.call('get', path)).status).toBe(200);

    await api.call('post', '/auth/logout', visitor);
    expect(await fail('get', path, visitor)).toEqual([401, 'SESSION_ENDED']);
    const broken = { ...visitor, token: 'a.b.c' };
    expect(await fail('get', path, broken)).toEqual([401, 'UNAUTHORIZED']);
    expect(await fail('get', '/resources', broken)).toEqual([
      401,
      'UNAUTHORIZED',
    ]);

    const again = await api.call('post', '/auth/login', broken, {
      email: visitor.email,
      password: 'Test@12345',
    });
    expect(again.status).toBe(200);
    expect((await api.call('post', '/auth/logout', broken)).status).toBe(200);
  });
});
