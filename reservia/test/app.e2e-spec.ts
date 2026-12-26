import { Api } from './support/api.js';

describe('App', () => {
  let api: Api;

  beforeAll(async () => {
    api = await Api.start();
  });

  afterAll(async () => {
    await api.stop();
  });

  it('answers in the common shape', async () => {
    const res = await api.call('get', '/');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'Hello World!',
      data: null,
    });
  });

  it('answers errors in the common shape', async () => {
    const res = await api.call('get', '/no-such-route');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, statusCode: 404 });
  });

  it('answers 400 to values the database cannot keep', async () => {
    for (const path of [
      '/resources/99999999999999',
      '/resources?search=%00',
      '/locations?city=%00',
    ]) {
      const res = await api.call('get', path);
      expect([path, res.status]).toEqual([path, 400]);
    }
  });
});
