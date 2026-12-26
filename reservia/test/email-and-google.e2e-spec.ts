import { ConfigService } from '@nestjs/config';
import { GoogleTokenVerifier } from '../src/auth/google-token.verifier.js';
import { Api, PASSWORD } from './support/api.js';

describe('Email verification and Google login', () => {
  let api: Api;

  beforeAll(async () => {
    api = await Api.start();
  });

  afterAll(async () => {
    await api.stop();
  });

  const register = async (email: string, password = PASSWORD) =>
    await api.call('post', '/auth/register', null, {
      name: 'New Person',
      email,
      password,
    });
  const login = async (email: string, password = PASSWORD) =>
    await api.call('post', '/auth/login', null, { email, password });
  const verify = async (email: string, code: string | undefined) =>
    await api.call('post', '/auth/verify-email', null, { email, code });
  const google = async (idToken: string) =>
    await api.call('post', '/auth/google', null, { idToken });
  const wrongCode = (email: string) =>
    api.mail.codes.get(email) === '111111' ? '222222' : '111111';

  it('opens the account only after the code', async () => {
    const email = api.newEmail('verify');
    expect((await register(email)).status).toBe(201);
    expect((await login(email)).status).toBe(403);
    expect((await login(email, 'Wrong@12345')).status).toBe(401);
    expect((await verify(email, wrongCode(email))).status).toBe(400);
    const done = await verify(email, api.mail.codes.get(email));
    expect(done.status).toBe(200);
    const me = await api.call('get', '/auth/me', {
      id: 0,
      email,
      token: done.body.data.accessToken,
    });
    expect(me.body.data.email).toBe(email);
    expect((await login(email)).status).toBe(200);
    expect((await verify(email, api.mail.codes.get(email))).status).toBe(400);
  });

  it('does not care about capital letters in the email', async () => {
    const email = api.newEmail('capital');
    await register(email.toUpperCase());
    await verify(email, api.mail.codes.get(email));
    expect((await login(email.toUpperCase())).status).toBe(200);
    expect((await register(email)).status).toBe(409);
  });

  it('registers one email once when both come together', async () => {
    const email = api.newEmail('double');
    const answers = await Promise.all([register(email), register(email)]);
    expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
  });

  it('stops guessing after five wrong codes', async () => {
    const email = api.newEmail('guess');
    await register(email);
    for (let i = 0; i < 5; i++) {
      expect((await verify(email, wrongCode(email))).status).toBe(400);
    }
    expect((await verify(email, api.mail.codes.get(email))).status).toBe(400);
  });

  it('sends a new code after a minute and drops the old one', async () => {
    const email = api.newEmail('resend');
    await register(email);
    const sent = api.mail.codesSent;
    await api.call('post', '/auth/resend-code', null, { email });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(api.mail.codesSent).toBe(sent);
    await api.db.query(
      `UPDATE email_verifications SET created_at = now() - interval '2 minutes'
       WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
      [email],
    );
    await api.call('post', '/auth/resend-code', null, { email });
    await vi.waitFor(() => expect(api.mail.codesSent).toBe(sent + 1));
    expect((await verify(email, api.mail.codes.get(email))).status).toBe(200);
  });

  it('lets the owner register again when the first code ran out', async () => {
    const email = api.newEmail('again');
    await register(email);
    expect((await register(email, 'Other@12345')).status).toBe(409);
    await api.db.query(
      `UPDATE email_verifications SET expires_at = now() - interval '1 minute'
       WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
      [email],
    );
    expect((await verify(email, api.mail.codes.get(email))).status).toBe(400);
    expect((await register(email, 'Other@12345')).status).toBe(201);
    await verify(email, api.mail.codes.get(email));
    expect((await login(email)).status).toBe(401);
    expect((await login(email, 'Other@12345')).status).toBe(200);
  });

  it('creates an account with Google and finds it again', async () => {
    const email = api.newEmail('google');
    api.google.profiles.set('new', {
      googleId: `g-${email}`,
      email,
      name: 'Google Person',
      googleOwnsEmail: false,
    });
    const first = await google('new');
    expect(first.status).toBe(200);
    expect((await google('new')).status).toBe(200);
    const me = { id: 0, email, token: first.body.data.accessToken };
    const profile = await api.call('get', '/auth/me', me);
    expect(profile.body.data).toMatchObject({ email, role: 'customer' });
    expect((await login(email)).status).toBe(401);
    const change = await api.call('patch', '/auth/change-password', me, {
      currentPassword: 'Any@12345',
      newPassword: PASSWORD,
    });
    expect(change.status).toBe(400);
    expect((await google('unknown')).status).toBe(401);
  });

  it('links Google to a verified account of the same Gmail', async () => {
    const person = await api.customer();
    const profile = {
      googleId: `g-${person.email}`,
      email: person.email,
      name: 'Same Person',
      googleOwnsEmail: false,
    };
    api.google.profiles.set('link', profile);
    expect((await google('link')).status).toBe(409);
    api.google.profiles.set('link', { ...profile, googleOwnsEmail: true });
    expect((await google('link')).status).toBe(200);
    expect((await login(person.email)).status).toBe(200);
  });

  it('drops the password of a stranger who registered the email first', async () => {
    const email = api.newEmail('stranger');
    await register(email, 'Stranger@123');
    api.google.profiles.set('owner', {
      googleId: `g-${email}`,
      email,
      name: 'Real Owner',
      googleOwnsEmail: true,
    });
    expect((await google('owner')).status).toBe(200);
    expect((await login(email, 'Stranger@123')).status).toBe(401);
    expect((await verify(email, api.mail.codes.get(email))).status).toBe(400);
  });

  it('keeps a deactivated account closed for Google too', async () => {
    const email = api.newEmail('closed');
    api.google.profiles.set('closed', {
      googleId: `g-${email}`,
      email,
      name: 'Closed',
      googleOwnsEmail: true,
    });
    await google('closed');
    await api.db.query('UPDATE users SET is_active = false WHERE email = $1', [
      email,
    ]);
    expect((await google('closed')).status).toBe(401);
  });

  it('refuses a made-up Google token and works only when set up', async () => {
    const ready = new GoogleTokenVerifier(
      new ConfigService({ GOOGLE_CLIENT_ID: 'x' }),
    );
    await expect(ready.verify('made.up.token')).rejects.toMatchObject({
      status: 401,
    });
  });
});
