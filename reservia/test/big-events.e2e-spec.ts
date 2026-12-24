import { Api } from './support/api.js';
import type { Person } from './support/api.js';

type Seat = { id: number; seatNumber: string; rowLetter: string };

describe('Big events', () => {
  let api: Api;
  let organizer: Person;
  let customer: Person;
  let locationId: number;

  beforeAll(async () => {
    api = await Api.start();
    organizer = await api.organizer(await api.admin());
    customer = await api.customer();
    const small = await api.event(organizer);
    const res = await api.call('get', `/resources/${small.id}`);
    locationId = res.body.data.location.id;
  });

  afterAll(async () => {
    await api.stop();
  });

  const create = async (capacity: number, seatsPerRow?: number) =>
    await api.call('post', '/resources', organizer, {
      locationId,
      name: 'Stadium Night',
      type: 'concert',
      startsAt: new Date(Date.now() + 200 * 3600_000),
      endsAt: new Date(Date.now() + 203 * 3600_000),
      pricePerTicket: 500,
      capacity,
      seatsPerRow,
    });

  it('sells an event with 5000 seats, row by row after Z', async () => {
    const event = await create(5000, 50);
    expect(event.status).toBe(201);
    expect(event.body.data.availableSeats).toBe(5000);

    const path = `/resources/${event.body.data.id}/seat-map`;
    const seats = (await api.call('get', path)).body.data.seats as Seat[];
    expect(seats).toHaveLength(5000);
    expect(new Set(seats.map((seat) => seat.seatNumber)).size).toBe(5000);
    const rows = [...new Set(seats.map((seat) => seat.rowLetter))];
    expect(rows).toHaveLength(100);
    expect(rows.slice(24, 29)).toEqual(['Y', 'Z', 'AA', 'AB', 'AC']);
    expect(rows.at(-1)).toBe('CV');

    const idOf = (name: string) =>
      seats.find((seat) => seat.seatNumber === name)!.id;
    const wanted = ['CV50', 'AA1', 'B10', 'B9'].map(idOf);
    const id = await api.book(customer, wanted);
    await api.pay(customer, id);
    const booking = await api.call('get', `/bookings/${id}`, customer);
    expect(booking.body.data).toMatchObject({
      status: 'confirmed',
      totalAmount: 2000,
      seatNumbers: ['B9', 'B10', 'AA1', 'CV50'],
    });
    const page = await api.call('get', `/resources/${event.body.data.id}`);
    expect(page.body.data.availableSeats).toBe(4996);

    const extra = await api.call('post', '/seats', organizer, {
      resourceId: event.body.data.id,
      rowLetter: 'CW',
      columnNumber: 1,
    });
    expect([extra.status, extra.body.code]).toEqual([409, 'RESOURCE_FULL']);
  });

  it('refuses more than 5000 seats and more than 702 rows', async () => {
    const many = await create(5001, 50);
    expect(many.status).toBe(400);
    expect(many.body.fields[0].field).toBe('capacity');
    const rows = await create(703, 1);
    expect([rows.status, rows.body.code]).toEqual([400, 'TOO_MANY_ROWS']);
    const full = await create(702, 1);
    expect(full.status).toBe(201);
  });

  it('takes seats in rows with two letters by hand', async () => {
    const event = await api.event(organizer);
    const add = async (rowLetter: string) =>
      await api.call('post', '/seats', organizer, {
        resourceId: event.id,
        rowLetter,
        columnNumber: 1,
      });
    expect((await add('AB')).body.data.seatNumber).toBe('AB1');
    expect((await add('ABC')).status).toBe(400);
    expect((await add('a')).status).toBe(400);
  });
});
