import { Api, PASSWORD } from './support/api.js';
import type { Person } from './support/api.js';

const FORM = {
  organizationName: 'Dhaka Live',
  phoneNumber: '01711223344',
  eventType: 'concert',
  description: 'We make four concerts a year in Dhaka.',
};

describe('Customers who want to sell tickets', () => {
  let api: Api;
  let admin: Person;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
  });

  afterAll(async () => {
    await api.stop();
  });

  const apply = async (who: Person, changes: object = {}) =>
    await api.call('post', '/organizer-requests', who, { ...FORM, ...changes });
  const applied = async (who: Person): Promise<number> => {
    const res = await apply(who);
    expect(res.status).toBe(201);
    return res.body.data.id as number;
  };
  const mine = async (who: Person) =>
    (await api.call('get', '/organizer-requests/me', who)).body.data;
  const answer = async (id: number, how: 'approve' | 'reject', who = admin) =>
    await api.call(
      'patch',
      `/organizer-requests/${id}/${how}`,
      who,
      how === 'reject' ? { reason: 'Please send your papers' } : undefined,
    );

  it('sends the request to every active admin', async () => {
    const other = api.newEmail('admin');
    const closed = api.newEmail('admin');
    for (const email of [other, closed]) {
      const made = await api.call('post', '/users', admin, {
        name: 'Second Admin',
        email,
        password: PASSWORD,
        role: 'admin',
      });
      expect(made.status).toBe(201);
      if (email === closed) {
        await api.call('patch', `/users/${made.body.data.id}`, admin, {
          isActive: false,
        });
      }
    }

    const customer = await api.customer();
    expect(await mine(customer)).toBeNull();
    const id = await applied(customer);
    expect(await mine(customer)).toMatchObject({
      ...FORM,
      id,
      status: 'pending',
      rejectReason: null,
    });

    const mail = api.mail.organizerRequests.at(-1);
    expect(mail?.email).toBe(customer.email);
    expect(mail?.admins).toEqual(expect.arrayContaining([admin.email, other]));
    expect(mail?.admins).not.toContain(closed);
  });

  it('makes the customer an organizer', async () => {
    const customer = await api.customer();
    const id = await applied(customer);

    const list = await api.call(
      'get',
      '/organizer-requests?status=pending&limit=100',
      admin,
    );
    expect(list.status).toBe(200);
    expect(
      list.body.data.find((row: { id: number }) => row.id === id),
    ).toMatchObject({ ...FORM, user: { email: customer.email } });
    expect(list.text).not.toContain('passwordHash');
    const all = await api.call('get', '/organizer-requests?limit=1', admin);
    expect(all.status).toBe(200);
    expect(all.body.data).toMatchObject([{ id }]);

    expect((await answer(id, 'approve')).status).toBe(200);
    expect(api.mail.organizerAnswers.at(-1)).toMatchObject({
      to: customer.email,
    });
    expect(api.mail.organizerAnswers.at(-1)?.rejectReason).toBeUndefined();

    const old = await api.call('get', '/auth/me', customer);
    expect(old.status).toBe(401);
    expect(old.body.code).toBe('SESSION_ENDED');
    const host = { ...customer, token: await api.login(customer.email) };
    await api.event(host);
    expect((await apply(host)).status).toBe(403);

    const logs = await api.db.query<{ entity_name: string; action: string }[]>(
      `SELECT entity_name, action FROM audit_logs
       WHERE user_id = $1 AND (entity_name = 'organizer_requests' AND entity_id = $2
          OR entity_name = 'users' AND entity_id = $3)`,
      [admin.id, String(id), String(customer.id)],
    );
    expect(logs).toEqual(
      expect.arrayContaining([
        { entity_name: 'organizer_requests', action: 'CONFIRM' },
        { entity_name: 'users', action: 'UPDATE' },
      ]),
    );
  });

  it('rejects with a reason, and the customer can apply again', async () => {
    const customer = await api.customer();
    const id = await applied(customer);
    expect((await answer(id, 'reject')).status).toBe(200);
    expect(api.mail.organizerAnswers.at(-1)).toMatchObject({
      to: customer.email,
      rejectReason: 'Please send your papers',
    });
    expect(await mine(customer)).toMatchObject({
      status: 'rejected',
      rejectReason: 'Please send your papers',
    });

    for (const how of ['approve', 'reject'] as const) {
      const again = await answer(id, how);
      expect(again.status).toBe(409);
      expect(again.body.code).toBe('ORGANIZER_REQUEST_ANSWERED');
    }
    expect(await applied(customer)).toBeGreaterThan(id);
  });

  it('keeps one waiting request, also with two clicks at once', async () => {
    const customer = await api.customer();
    const answers = await Promise.all([apply(customer), apply(customer)]);
    expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    const res = await apply(customer);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ORGANIZER_REQUEST_OPEN');
  });

  it('gives one answer when two admins click at once', async () => {
    const id = await applied(await api.customer());
    const answers = await Promise.all([
      answer(id, 'approve'),
      answer(id, 'reject'),
    ]);
    expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      200, 409,
    ]);
  });

  it('protects the tickets of a coming event', async () => {
    const event = await api.event(await api.organizer(admin));
    const holder = await api.customer();
    await api.hold(holder, event.seats[0]);
    expect((await apply(holder)).body.code).toBe('HAS_COMING_BOOKINGS');

    const customer = await api.customer();
    const id = await applied(customer);
    const bookingId = await api.book(customer, [event.seats[1]]);
    await api.pay(customer, bookingId);
    const refused = await answer(id, 'approve');
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('HAS_COMING_BOOKINGS');
    expect(await mine(customer)).toMatchObject({ status: 'pending' });
    expect((await api.call('get', '/tickets/me', customer)).status).toBe(200);

    await api.db.query(
      `UPDATE resources SET starts_at = now() - interval '3 hours',
              ends_at = now() - interval '1 hour' WHERE id = $1`,
      [event.id],
    );
    expect((await answer(id, 'approve')).status).toBe(200);
  });

  it('is closed for everybody else and checks the form', async () => {
    const customer = await api.customer();
    const organizer = await api.organizer(admin);
    expect((await apply(organizer)).status).toBe(403);
    expect((await apply(admin)).status).toBe(403);
    expect((await api.call('post', '/organizer-requests')).status).toBe(401);
    for (const changes of [
      { organizationName: '  a ' },
      { phoneNumber: '12345' },
      { eventType: 'wedding' },
      { description: 'too short' },
      { status: 'approved' },
    ]) {
      expect((await apply(customer, changes)).status).toBe(400);
    }

    const id = await applied(customer);
    for (const how of ['approve', 'reject'] as const) {
      expect((await answer(id, how, customer)).status).toBe(403);
      expect((await answer(id, how, organizer)).status).toBe(403);
    }
    expect(
      (await api.call('get', '/organizer-requests', customer)).status,
    ).toBe(403);
    expect((await answer(999_999, 'approve')).status).toBe(404);
  });
});
