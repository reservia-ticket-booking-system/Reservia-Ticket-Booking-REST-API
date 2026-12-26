import { Api } from './support/api.js';

describe('Own profile', () => {
  let api: Api;

  beforeAll(async () => {
    api = await Api.start();
  });

  afterAll(async () => {
    await api.stop();
  });

  it('changes only the name and the phone of the person', async () => {
    const person = await api.customer();
    const change = async (body: object) =>
      await api.call('patch', '/auth/me', person, body);
    const saved = await change({
      name: '  Nadia Islam ',
      phoneNumber: '01812345678',
    });
    expect(saved.status).toBe(200);
    expect(saved.body.data).toMatchObject({
      name: 'Nadia Islam',
      phoneNumber: '01812345678',
      email: person.email,
      role: 'customer',
    });
    expect(JSON.stringify(saved.body)).not.toMatch(/password/i);
    expect((await change({ name: 'Nadia' })).body.data.phoneNumber).toBe(
      '01812345678',
    );
    expect((await change({ phoneNumber: null })).body.data).toMatchObject({
      name: 'Nadia',
      phoneNumber: null,
    });
    for (const body of [
      {},
      { name: null },
      { name: '   ' },
      { phoneNumber: '123' },
      { role: 'admin' },
      { email: 'new@example.com' },
      { isActive: true },
    ]) {
      expect((await change(body)).status).toBe(400);
    }
    expect((await api.call('patch', '/auth/me', null, {})).status).toBe(401);
  });
});
