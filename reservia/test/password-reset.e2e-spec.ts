import { Api, PASSWORD } from './support/api.js';
import type { Person } from './support/api.js';

const NEW_PASSWORD = 'Fresh@12345';

describe('Password reset', () => {
  let api: Api;

  beforeAll(async () => {
    api = await Api.start();
  });

  afterAll(async () => {
    await api.stop();
  });

  const forgot = async (email: string) =>
    await api.call('post', '/auth/forgot-password', null, { email });

  const reset = async (token: string, newPassword = NEW_PASSWORD) =>
    await api.call('post', '/auth/reset-password', null, {
      token,
      newPassword,
    });

  const askForToken = async (person: Person): Promise<string> => {
    const before = api.mail.resetLinks.length;
    expect((await forgot(person.email)).status).toBe(200);
    await vi.waitFor(() =>
      expect(api.mail.resetLinks).toHaveLength(before + 1),
    );
    const link = new URL(api.mail.resetLinks[before]);
    expect(link.pathname).toBe('/reset-password');
    return link.searchParams.get('token') ?? '';
  };

  it('sets a new password with the link, only once', async () => {
    const person = await api.customer();
    const token = await askForToken(person);
    expect((await reset(token)).status).toBe(200);
    expect((await reset(token)).status).toBe(400);

    const old = await api.call('post', '/auth/login', null, {
      email: person.email,
      password: PASSWORD,
    });
    expect(old.status).toBe(401);
    await api.login(person.email, NEW_PASSWORD);
  });

  it('ends the old sessions after a reset', async () => {
    const person = await api.customer();
    const token = await askForToken(person);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await reset(token);
    expect((await api.call('get', '/auth/me', person)).status).toBe(401);
    person.token = await api.login(person.email, NEW_PASSWORD);
    expect((await api.call('get', '/auth/me', person)).status).toBe(200);
  });

  it('refuses an expired link', async () => {
    const person = await api.customer();
    const token = await askForToken(person);
    await api.db.query(
      `UPDATE password_resets SET expires_at = now() - interval '1 second' WHERE user_id = $1`,
      [person.id],
    );
    expect((await reset(token)).status).toBe(400);
  });

  it('uses a link only once when it is opened twice together', async () => {
    const person = await api.customer();
    const token = await askForToken(person);
    const answers = await Promise.all([reset(token), reset(token)]);
    expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([200, 400]);
  });

  it('does not tell whether an email is registered', async () => {
    const person = await api.customer();
    const before = api.mail.resetLinks.length;
    const unknown = await forgot('nobody@example.com');
    await askForToken(person);
    const again = await forgot(person.email);
    expect(unknown.status).toBe(again.status);
    expect(unknown.body).toEqual(again.body);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(api.mail.resetLinks).toHaveLength(before + 1);
  });

  it('keeps only a hash of the token', async () => {
    const person = await api.customer();
    const token = await askForToken(person);
    const [row] = await api.db.query(
      'SELECT token_hash FROM password_resets WHERE user_id = $1',
      [person.id],
    );
    expect(row.token_hash).not.toBe(token);
  });

  it('takes a long password', async () => {
    const person = await api.customer();
    const password = `Long@1${'a'.repeat(66)}`;
    expect((await reset(await askForToken(person), password)).status).toBe(200);
    const res = await api.call('post', '/auth/login', undefined, {
      email: person.email,
      password,
    });
    expect(res.status).toBeLessThan(300);
  });

  it('refuses a weak password and a broken token', async () => {
    expect((await reset('a'.repeat(64), 'weak')).status).toBe(400);
    expect((await reset('broken')).status).toBe(400);
    expect(
      (await reset('a'.repeat(64), `Long@1${'a'.repeat(67)}`)).status,
    ).toBe(400);
  });
});
