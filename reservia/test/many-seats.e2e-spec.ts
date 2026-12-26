import { Api } from './support/api.js';
import type { Person } from './support/api.js';

describe('Changing many seats at once', () => {
  let api: Api;
  let admin: Person;
  let organizer: Person;
  let customer: Person;
  let event: { id: number; seats: number[] };

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
    organizer = await api.organizer(admin);
    customer = await api.customer();
  });

  beforeEach(async () => {
    event = await api.event(organizer, { capacity: 30 });
  });

  afterAll(async () => {
    await api.stop();
  });

  const change = async (who: Person | null, body: object) =>
    await api.call('patch', '/seats', who, { resourceId: event.id, ...body });
  const map = async () =>
    (await api.call('get', `/resources/${event.id}/seat-map`)).body.data as {
      summary: { blocked: number; available: number };
      seats: { id: number; isAccessible: boolean }[];
    };

  it('blocks, opens and marks seats', async () => {
    const row = event.seats.slice(0, 10);
    const blocked = await change(organizer, {
      seatIds: row,
      status: 'blocked',
    });
    expect(blocked.status).toBe(200);
    expect((await map()).summary).toMatchObject({ blocked: 10, available: 20 });

    const both = await change(admin, {
      seatIds: row.slice(0, 4),
      status: 'available',
      isAccessible: true,
    });
    expect(both.status).toBe(200);
    const after = await map();
    expect(after.summary).toMatchObject({ blocked: 6, available: 24 });
    expect(
      after.seats.filter((seat) => seat.isAccessible).map((seat) => seat.id),
    ).toEqual(row.slice(0, 4));
  });

  it('changes nothing when one of the seats is held', async () => {
    const hold = await api.hold(customer, event.seats[3]);
    const seatIds = event.seats.slice(0, 5);
    const refused = await change(organizer, { seatIds, status: 'blocked' });
    expect([refused.status, refused.body.code]).toEqual([409, 'SEAT_HELD']);
    expect(refused.body.message).toContain('A4');
    expect((await map()).summary.blocked).toBe(0);
    expect(
      (await change(organizer, { seatIds, isAccessible: true })).status,
    ).toBe(200);

    await api.call('delete', `/holds/${hold}`, customer);
    const again = await change(organizer, { seatIds, status: 'blocked' });
    expect(again.status).toBe(200);
    expect((await map()).summary.blocked).toBe(5);
  });

  it('counts a seat once when it is deleted twice in the same moment', async () => {
    const path = `/seats/${event.seats[0]}`;
    const answers = await Promise.all([
      api.call('delete', path, organizer),
      api.call('delete', path, admin),
    ]);
    expect(answers.map(({ status }) => status).sort((a, b) => a - b)).toEqual([
      200, 404,
    ]);
    const { body } = await api.call('get', `/resources/${event.id}`);
    expect(body.data.capacity).toBe(29);
  });

  it('never blocks a seat that is held in the same moment', async () => {
    const [seat] = event.seats;
    const [held, blocked] = await Promise.all([
      api.call('post', '/holds', customer, { seatId: seat }),
      change(organizer, { seatIds: event.seats, status: 'blocked' }),
    ]);
    expect([held.status, blocked.status].filter((s) => s < 300)).toHaveLength(
      1,
    );
  });

  it('refuses strangers, foreign seats and useless requests', async () => {
    const other = await api.organizer(admin);
    const foreign = await api.event(organizer);
    const good = { seatIds: [event.seats[0]], status: 'blocked' };
    expect((await change(null, good)).status).toBe(401);
    expect((await change(customer, good)).status).toBe(403);
    expect((await change(other, good)).body.code).toBe('NOT_YOURS');

    const mixed = await change(organizer, {
      ...good,
      seatIds: [event.seats[0], foreign.seats[0]],
    });
    expect(mixed.status).toBe(404);
    expect((await map()).summary.blocked).toBe(0);

    const nothing = await change(organizer, { seatIds: good.seatIds });
    expect(nothing.body.code).toBe('NOTHING_TO_CHANGE');
    for (const bad of [
      { ...good, seatIds: [] },
      { ...good, seatIds: [event.seats[0], event.seats[0]] },
      { ...good, seatIds: ['x'] },
      { ...good, seatIds: [3_000_000_000] },
      { ...good, status: 'sold' },
      { ...good, status: null },
      { ...good, rowLetter: 'B' },
    ]) {
      expect((await change(organizer, bad)).status).toBe(400);
    }
  });

  it('takes a whole big hall in one request', async () => {
    const big = await api.event(organizer, { capacity: 5000 });
    const res = await api.call('patch', '/seats', organizer, {
      resourceId: big.id,
      seatIds: big.seats,
      status: 'blocked',
    });
    expect(res.status).toBe(200);
    const after = await api.call('get', `/resources/${big.id}/seat-map`);
    expect(after.body.data.summary.blocked).toBe(5000);
  });
});
