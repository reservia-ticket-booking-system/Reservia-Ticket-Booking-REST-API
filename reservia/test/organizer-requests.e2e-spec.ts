import { Api, PASSWORD } from './support/api.js';
import type { Person } from './support/api.js';

const FORM = {
  organizationName: 'Dhaka Live',
  phoneNumber: '01711223344',
  description: 'We make four concerts a year in Dhaka.',
};

describe('Organizers who want to sell tickets', () => {
  let api: Api;
  let admin: Person;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
  });

  afterAll(async () => {
    await api.stop();
  });

  const apply = async (email: string, changes: object = {}) =>
    await api.call('post', '/organizer-requests', null, {
      ...FORM,
      email,
      ...changes,
    });
  const confirm = async (email: string, code = api.mail.codes.get(email)) =>
    await api.call('post', '/organizer-requests/confirm', null, {
      email,
      code,
    });
  const resend = async (email: string) =>
    await api.call('post', '/organizer-requests/resend-code', null, { email });
  const list = async (query = 'limit=100') =>
    await api.call('get', `/organizer-requests?${query}`, admin);
  const requestOf = async (email: string) =>
    (await list()).body.data.find(
      (row: { email: string }) => row.email === email,
    );
  const applied = async (email = api.newEmail('group')) => {
    expect((await apply(email)).status).toBe(201);
    expect((await confirm(email)).status).toBe(200);
    return { email, id: (await requestOf(email)).id as number };
  };
  const answer = async (id: number, how: 'approve' | 'reject', who = admin) =>
    await api.call(
      'patch',
      `/organizer-requests/${id}/${how}`,
      who,
      how === 'reject' ? { reason: 'Please send your papers' } : undefined,
    );
  const tokenFor = (email: string) => {
    const mail = api.mail.organizerAnswers.findLast(({ to }) => to === email);
    return new URL(mail?.passwordLink ?? '').searchParams.get('token');
  };
  const makeOld = async (email: string, minutes: number) =>
    await api.db.query(
      `UPDATE organizer_requests
       SET code_sent_at = now() - make_interval(mins => $2) WHERE email = $1`,
      [email, minutes],
    );

  it('tells every active admin, but only after the code', async () => {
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

    const email = api.newEmail('group');
    const before = api.mail.organizerRequests.length;
    expect((await apply(email.toUpperCase())).status).toBe(201);
    expect(api.mail.organizerRequests).toHaveLength(before);
    expect(await requestOf(email)).toBeUndefined();

    expect((await confirm(email)).status).toBe(200);
    const mail = api.mail.organizerRequests.at(-1);
    expect(mail?.email).toBe(email);
    expect(mail?.admins).toEqual(expect.arrayContaining([admin.email, other]));
    expect(mail?.admins).not.toContain(closed);
    expect(await requestOf(email)).toMatchObject({
      ...FORM,
      email,
      status: 'pending',
      decidedBy: null,
    });
    expect((await list()).text).not.toContain('codeHash');

    const again = await apply(email);
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('ORGANIZER_REQUEST_OPEN');
  });

  it('opens an organizer account after a yes', async () => {
    const { email, id } = await applied();
    const early = await api.call('post', '/auth/login', null, {
      email,
      password: PASSWORD,
    });
    expect(early.body.code).toBe('WRONG_LOGIN');

    expect((await answer(id, 'approve')).status).toBe(200);
    const token = tokenFor(email);
    const saved = await api.call('post', '/auth/reset-password', null, {
      token,
      newPassword: PASSWORD,
    });
    expect(saved.status).toBe(200);
    const host = {
      email,
      token: await api.login(email),
    } as Person;
    const me = await api.call('get', '/auth/me', host);
    expect(me.body.data).toMatchObject({
      name: FORM.organizationName,
      phoneNumber: FORM.phoneNumber,
      role: 'organizer',
    });
    await api.event(host);
    expect((await apply(email)).body.code).toBe('EMAIL_TAKEN');

    const logs = await api.db.query<{ entity_name: string; action: string }[]>(
      `SELECT entity_name, action FROM audit_logs
       WHERE user_id = $1 AND (entity_name = 'organizer_requests' AND entity_id = $2
          OR entity_name = 'users' AND entity_id = $3)`,
      [admin.id, String(id), String(me.body.data.id)],
    );
    expect(logs).toEqual(
      expect.arrayContaining([
        { entity_name: 'organizer_requests', action: 'CONFIRM' },
        { entity_name: 'users', action: 'CREATE' },
      ]),
    );
  });

  it('rejects with a reason, and a new request is possible', async () => {
    const { email, id } = await applied();
    expect((await answer(id, 'reject')).status).toBe(200);
    expect(api.mail.organizerAnswers.at(-1)).toMatchObject({
      to: email,
      rejectReason: 'Please send your papers',
    });
    expect(await requestOf(email)).toMatchObject({
      status: 'rejected',
      rejectReason: 'Please send your papers',
      decidedBy: { id: admin.id },
    });
    const users = await api.db.query<object[]>(
      'SELECT id FROM users WHERE email = $1',
      [email],
    );
    expect(users).toHaveLength(0);

    for (const how of ['approve', 'reject'] as const) {
      const again = await answer(id, how);
      expect(again.status).toBe(409);
      expect(again.body.code).toBe('ORGANIZER_REQUEST_ANSWERED');
    }
    expect((await applied(email)).id).toBeGreaterThan(id);
  });

  it('checks the code', async () => {
    const email = api.newEmail('group');
    await apply(email);
    const code = api.mail.codes.get(email) ?? '';
    const wrong = code === '111111' ? '222222' : '111111';
    for (let tries = 0; tries < 5; tries++) {
      const refused = await confirm(email, wrong);
      expect(refused.status).toBe(400);
      expect(refused.body.code).toBe('WRONG_EMAIL_CODE');
    }
    expect((await confirm(email, code)).status).toBe(400);

    const sent = api.mail.codesSent;
    expect((await resend(email)).status).toBe(200);
    expect(api.mail.codesSent).toBe(sent);
    await makeOld(email, 2);
    expect((await resend(email)).status).toBe(200);
    expect(api.mail.codesSent).toBe(sent + 1);
    await makeOld(email, 11);
    expect((await confirm(email)).status).toBe(400);
    await resend(email);
    expect((await confirm(email)).status).toBe(200);
    expect((await confirm(email)).status).toBe(400);

    const known = await resend(email);
    const unknown = await resend(api.newEmail('nobody'));
    expect(unknown.body.message).toBe(known.body.message);
  });

  it('lets a typing mistake be corrected before the code', async () => {
    const email = api.newEmail('group');
    await apply(email, { phoneNumber: '01811111111' });
    const sent = api.mail.codesSent;
    expect((await apply(email)).status).toBe(201);
    expect(api.mail.codesSent).toBe(sent);
    expect((await confirm(email)).status).toBe(200);
    expect(await requestOf(email)).toMatchObject(FORM);
  });

  it('forgets a request that nobody confirmed for a day', async () => {
    const email = api.newEmail('group');
    await apply(email);
    await makeOld(email, 25 * 60);
    await apply(api.newEmail('group'));
    const rows = await api.db.query<object[]>(
      'SELECT id FROM organizer_requests WHERE email = $1',
      [email],
    );
    expect(rows).toHaveLength(0);
  });

  it('works once with two clicks at the same time', async () => {
    const email = api.newEmail('group');
    const sent = api.mail.codesSent;
    const both = await Promise.all([apply(email), apply(email)]);
    expect(both.map((res) => res.status)).toEqual([201, 201]);
    expect(api.mail.codesSent).toBe(sent + 1);
    const confirmed = await Promise.all([confirm(email), confirm(email)]);
    expect(confirmed.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      200, 400,
    ]);

    const { id } = await requestOf(email);
    const answers = await Promise.all([
      answer(id, 'approve'),
      answer(id, 'reject'),
    ]);
    expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      200, 409,
    ]);
  });

  it('keeps customer accounts as they are', async () => {
    const customer = await api.customer();
    const refused = await apply(customer.email);
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('EMAIL_TAKEN');

    const { email, id } = await applied();
    const register = async () =>
      await api.call('post', '/auth/register', null, {
        name: 'Rahim',
        email,
        password: PASSWORD,
      });
    expect((await register()).status).toBe(201);
    const code = api.mail.codes.get(email);
    await api.call('post', '/auth/verify-email', null, { email, code });
    const late = await answer(id, 'approve');
    expect(late.status).toBe(409);
    expect(late.body.code).toBe('EMAIL_TAKEN');
    expect(await requestOf(email)).toMatchObject({ status: 'pending' });
    expect((await answer(id, 'reject')).status).toBe(200);
  });

  it('takes over an account that nobody confirmed', async () => {
    const { email, id } = await applied();
    await api.call('post', '/auth/register', null, {
      name: 'Stranger',
      email,
      password: 'Stranger@123',
    });
    expect((await answer(id, 'approve')).status).toBe(200);
    const login = await api.call('post', '/auth/login', null, {
      email,
      password: 'Stranger@123',
    });
    expect(login.body.code).toBe('WRONG_LOGIN');
    const code = api.mail.codes.get(email);
    const verified = await api.call('post', '/auth/verify-email', null, {
      email,
      code,
    });
    expect(verified.status).toBe(400);
  });

  it('checks the form and is closed for everybody but admins', async () => {
    const email = api.newEmail('group');
    for (const changes of [
      { organizationName: '  a ' },
      { email: 'not-an-email' },
      { phoneNumber: '12345' },
      { description: 'short' },
      { status: 'approved' },
    ]) {
      expect((await apply(email, changes)).status).toBe(400);
    }
    expect((await list('status=unconfirmed')).status).toBe(400);
    expect((await list('status=pending')).status).toBe(200);

    const { id } = await applied(email);
    const customer = await api.customer();
    const organizer = await api.organizer(admin);
    for (const who of [customer, organizer]) {
      expect((await answer(id, 'approve', who)).status).toBe(403);
      expect((await answer(id, 'reject', who)).status).toBe(403);
      expect((await api.call('get', '/organizer-requests', who)).status).toBe(
        403,
      );
    }
    expect((await answer(999_999, 'approve')).status).toBe(404);

    const hidden = api.newEmail('group');
    await apply(hidden);
    const [row] = await api.db.query<{ id: number }[]>(
      'SELECT id FROM organizer_requests WHERE email = $1',
      [hidden],
    );
    expect((await answer(row.id, 'approve')).status).toBe(404);
  });
});
