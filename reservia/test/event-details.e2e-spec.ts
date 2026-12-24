import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import request from 'supertest';
import { Api } from './support/api.js';
import type { Person } from './support/api.js';

const UPLOADS = process.env.UPLOAD_DIR ?? '';

describe('Event description and poster', () => {
  let api: Api;
  let admin: Person;
  let organizer: Person;
  let other: Person;
  let customer: Person;
  let eventId: number;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
    organizer = await api.organizer(admin);
    other = await api.organizer(admin);
    customer = await api.customer();
  });

  beforeEach(async () => {
    eventId = (await api.event(organizer)).id;
  });

  afterAll(async () => {
    await api.stop();
    rmSync(UPLOADS, { recursive: true, force: true });
  });

  const picture = (width = 2400, height = 1200) =>
    sharp({
      create: { width, height, channels: 3, background: '#d2410f' },
    });
  const upload = async (who: Person | null, image: Buffer, name = 'a.png') => {
    const req = request(api.app.getHttpServer()).put(
      `/resources/${eventId}/poster`,
    );
    if (who) {
      req.set('Authorization', `Bearer ${who.token}`);
    }
    return await req.attach('poster', image, name);
  };
  const file = (url: string) => join(UPLOADS, url.replace('/uploads/', ''));

  it('shows the description on the event page only', async () => {
    const saved = await api.call('patch', `/resources/${eventId}`, organizer, {
      description: '  Doors open at 5 PM.  ',
    });
    expect(saved.status).toBe(200);
    const one = await api.call('get', `/resources/${eventId}`);
    expect(one.body.data.description).toBe('Doors open at 5 PM.');
    expect(one.body.data.location.name).toMatch(/^Hall/);
    const list = await api.call('get', '/resources?limit=100');
    const row = list.body.data.find((e: { id: number }) => e.id === eventId);
    expect(row).not.toHaveProperty('description');
    expect(row.posterUrl).toBeNull();
  });

  it('keeps the description on other changes and clears it with null', async () => {
    const change = async (body: object) =>
      (await api.call('patch', `/resources/${eventId}`, organizer, body))
        .status;
    const now = async () =>
      (await api.call('get', `/resources/${eventId}`)).body.data.description;
    expect(await change({ description: 'Hello' })).toBe(200);
    expect(await change({ name: 'New name' })).toBe(200);
    expect(await now()).toBe('Hello');
    expect(await change({ description: null })).toBe(200);
    expect(await now()).toBeNull();
    expect(await change({ description: 'x'.repeat(3001) })).toBe(400);
  });

  it('stores a small clean picture and serves it', async () => {
    const image = await picture()
      .withExif({ IFD0: { Copyright: 'SECRET-PLACE' } })
      .jpeg()
      .toBuffer();
    expect(image.includes('SECRET-PLACE')).toBe(true);
    const res = await upload(organizer, image, '../../evil.php');
    expect(res.status).toBe(200);
    const url = res.body.data.posterUrl as string;
    expect(url).toMatch(/^\/uploads\/posters\/[0-9a-f-]{36}\.webp$/);

    const served = await request(api.app.getHttpServer()).get(url);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toBe('image/webp');
    expect(served.headers['cache-control']).toContain('immutable');
    expect(served.headers['x-content-type-options']).toBe('nosniff');
    expect(served.headers['cross-origin-resource-policy']).toBe('cross-origin');
    const stored = served.body as Buffer;
    expect(stored.includes('SECRET-PLACE')).toBe(false);
    expect(await sharp(stored).metadata()).toMatchObject({
      format: 'webp',
      width: 1600,
      height: 800,
    });
  });

  it('removes the old file when the poster changes or goes', async () => {
    const image = await picture(300, 200).png().toBuffer();
    const first = (await upload(organizer, image)).body.data.posterUrl;
    const second = (await upload(admin, image)).body.data.posterUrl;
    expect(existsSync(file(first))).toBe(false);
    expect(existsSync(file(second))).toBe(true);
    const path = `/resources/${eventId}/poster`;
    expect((await api.call('delete', path, other)).status).toBe(403);
    expect((await api.call('delete', path, organizer)).status).toBe(200);
    expect(existsSync(file(second))).toBe(false);
    expect((await api.call('delete', path, organizer)).status).toBe(404);
    const event = await api.call('get', `/resources/${eventId}`);
    expect(event.body.data.posterUrl).toBeNull();
  });

  it('refuses everything that is not a normal picture', async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    const broken = Buffer.concat([
      Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
      Buffer.from('not a picture'),
    ]);
    const bomb = await picture(9000, 9000).png().toBuffer();
    for (const image of [Buffer.from('hello'), svg, broken, bomb]) {
      expect((await upload(organizer, image, 'a.png')).status).toBe(400);
    }
    const big = Buffer.alloc(5 * 1024 * 1024 + 1);
    expect((await upload(organizer, big)).status).toBe(413);
    const none = await api.call(
      'put',
      `/resources/${eventId}/poster`,
      organizer,
      {},
    );
    expect(none.status).toBe(400);
    const event = await api.call('get', `/resources/${eventId}`);
    expect(event.body.data.posterUrl).toBeNull();
  });

  it('lets only the owner or an admin change the poster', async () => {
    const image = await picture(300, 200).webp().toBuffer();
    expect((await upload(null, image)).status).toBe(401);
    expect((await upload(customer, image)).status).toBe(403);
    expect((await upload(other, image)).status).toBe(403);
    expect((await upload(organizer, image)).status).toBe(200);
  });

  it('does not show other files of the server', async () => {
    for (const path of [
      '/uploads/',
      '/uploads/posters/',
      '/uploads/..%2fpackage.json',
      '/uploads/%2e%2e/package.json',
    ]) {
      const res = await request(api.app.getHttpServer()).get(path);
      expect([400, 403, 404]).toContain(res.status);
    }
  });
});
