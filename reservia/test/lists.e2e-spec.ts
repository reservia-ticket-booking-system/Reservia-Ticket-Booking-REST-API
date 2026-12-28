import { Api } from './support/api.js';
import type { Person } from './support/api.js';

type Row = {
  id: number;
  name: string;
  availableSeats: number;
  ticketsSold: number;
  pricePerTicket: number;
  location: { name: string };
  organizer: { id: number; name: string };
};

describe('Event list', () => {
  let api: Api;
  let organizer: Person;
  let customer: Person;
  let cheap: { id: number; seats: number[] };
  let middle: { id: number; seats: number[] };
  let dear: { id: number; seats: number[] };

  beforeAll(async () => {
    api = await Api.start();
    organizer = await api.organizer(await api.admin());
    customer = await api.customer();
    middle = await api.event(organizer, { price: 300, startsInHours: 300 });
    cheap = await api.event(organizer, { price: 99.5, startsInHours: 200 });
    dear = await api.event(organizer, { price: 1000, startsInHours: 100 });
  });

  afterAll(async () => {
    await api.stop();
  });

  const list = async (query = '') =>
    await api.call('get', `/resources/my?${query}`, organizer);
  const ids = async (query = '') =>
    ((await list(query)).body.data as Row[]).map((row) => row.id);
  const free = async (id: number) =>
    ((await list()).body.data as Row[]).find((row) => row.id === id)
      ?.availableSeats;

  it('sorts by date, price and age', async () => {
    const [c, m, d] = [cheap.id, middle.id, dear.id];
    expect(await ids()).toEqual([d, c, m]);
    expect(await ids('sort=soonest')).toEqual([d, c, m]);
    expect(await ids('sort=price_low')).toEqual([c, m, d]);
    expect(await ids('sort=price_high')).toEqual([d, m, c]);
    expect(await ids('sort=newest')).toEqual([d, c, m]);
    expect((await list('sort=random')).status).toBe(400);
  });

  it('filters by price, with the ends included', async () => {
    expect(await ids('minPrice=99.5&maxPrice=300&sort=price_low')).toEqual([
      cheap.id,
      middle.id,
    ]);
    expect(await ids('minPrice=300.01')).toEqual([dear.id]);
    expect(await ids('maxPrice=0')).toEqual([]);
    expect((await list('minPrice=300&maxPrice=100')).status).toBe(400);
    expect((await list('minPrice=-1')).status).toBe(400);
    expect((await list('maxPrice=abc')).status).toBe(400);
  });

  it('keeps the page numbers right with a sort', async () => {
    const first = await list('sort=price_low&limit=2');
    const second = await list('sort=price_low&limit=2&page=2');
    expect(first.body.meta).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
    expect(first.body.data[0].location.name).toMatch(/^Hall/);
    expect(second.body.data.map((row: Row) => row.id)).toEqual([dear.id]);
  });

  it('counts the free seats like the seat map does', async () => {
    expect(await free(middle.id)).toBe(10);
    await api.pay(customer, await api.book(customer, middle.seats.slice(0, 2)));
    expect(await free(middle.id)).toBe(8);
    const hold = await api.hold(customer, middle.seats[2]);
    expect(await free(middle.id)).toBe(7);
    await api.call('patch', `/seats/${middle.seats[9]}`, organizer, {
      status: 'blocked',
    });
    expect(await free(middle.id)).toBe(6);
    const map = await api.call('get', `/resources/${middle.id}/seat-map`);
    expect(map.body.data.summary.available).toBe(6);
    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() - interval '1 second' WHERE id = $1`,
      [hold],
    );
    expect(await free(middle.id)).toBe(7);
  });

  it('puts the best sold event first and forgets cancelled tickets', async () => {
    const cancelled = await api.book(customer, cheap.seats.slice(0, 3));
    await api.pay(customer, cancelled);
    expect(await ids('sort=popular')).toEqual([cheap.id, middle.id, dear.id]);
    await api.call('patch', `/bookings/${cancelled}/cancel`, customer);
    expect(await ids('sort=popular')).toEqual([middle.id, dear.id, cheap.id]);
    expect(await ids('sort=popular&limit=1&page=2')).toEqual([dear.id]);
    expect((await list('sort=popular&limit=1')).body.meta.total).toBe(3);
  });

  it('tells the organizer how many tickets are sold', async () => {
    const event = await api.event(organizer);
    const sold = async () =>
      ((await list('limit=100')).body.data as Row[]).find(
        ({ id }) => id === event.id,
      )?.ticketsSold;
    expect(await sold()).toBe(0);
    const booking = await api.book(customer, event.seats.slice(0, 3));
    expect(await sold()).toBe(0);
    await api.pay(customer, booking);
    expect(await sold()).toBe(3);
    await api.call('patch', `/bookings/${booking}/cancel`, customer);
    expect(await sold()).toBe(0);

    const open = await api.call('get', '/resources?limit=1');
    expect(open.body.data[0]).not.toHaveProperty('ticketsSold');
    const all = await api.call('get', '/resources/all', await api.admin());
    expect(all.body.data[0].ticketsSold).toEqual(expect.any(Number));
  });

  it('finds an event by its place and city too', async () => {
    const word = `Zz${Date.now().toString(36)}`;
    const place = async (name: string, city: string) => {
      const res = await api.call('post', '/locations', organizer, {
        name,
        city,
        address: word,
      });
      const startsAt = new Date(Date.now() + 86_400_000);
      const event = await api.call('post', '/resources', organizer, {
        locationId: res.body.data.id,
        name: 'Plain name',
        type: 'movie',
        startsAt,
        endsAt: new Date(startsAt.getTime() + 3_600_000),
        capacity: 1,
        pricePerTicket: 0,
      });
      return event.body.data.id as number;
    };
    const byPlace = await place(`${word} Arena`, 'Khulna');
    const byCity = await place(`Hall ${word.slice(2)}`, `${word}pur`);
    const find = async (query: string) => {
      const res = await api.call('get', `/resources?limit=100&${query}`);
      return (res.body.data as Row[]).map(({ id }) => id).sort((a, b) => a - b);
    };
    expect(await find(`search=${word.toLowerCase()}`)).toEqual([
      byPlace,
      byCity,
    ]);
    expect(await find(`search=${word}%20arena`)).toEqual([byPlace]);
    expect(await find(`search=${word}pur`)).toEqual([byCity]);
    expect(await find(`search=${word}&type=concert`)).toEqual([]);
    const bazar = await place(`${word}'s Bazar`, 'Barishal');
    for (const text of [`${word}s bazar`, `${word}'s`, `${word}’s Bazar`]) {
      expect(await find(`search=${encodeURIComponent(text)}`)).toEqual([bazar]);
    }
    const byOrganizer = await find('search=test%20organizer&city=barishal');
    expect(byOrganizer).toContain(bazar);
    expect(await find(`search=${word}%25`)).toEqual([]);
    await api.call('delete', `/resources/${bazar}`, organizer);
    for (const id of [byPlace, byCity]) {
      await api.call('delete', `/resources/${id}`, organizer);
    }
  });

  it('hides deleted events and shows the same list to everybody', async () => {
    const gone = await api.event(organizer);
    await api.call('delete', `/resources/${gone.id}`, organizer);
    expect(await ids()).not.toContain(gone.id);
    const open = await api.call('get', '/resources?limit=100&sort=newest');
    const row = (open.body.data as Row[]).find((r) => r.id === dear.id);
    expect(row?.availableSeats).toBe(10);
    expect(row?.organizer).toEqual({
      id: organizer.id,
      name: 'Test Organizer',
    });
  });

  it('keeps hidden and started events out of the public list', async () => {
    const admin = await api.admin();
    const hidden = await api.event(organizer);
    const started = await api.event(organizer);
    const over = await api.event(organizer);
    await api.call('patch', `/resources/${hidden.id}`, organizer, {
      isAvailable: false,
    });
    const move = async (id: number, from: number, to: number) => {
      await api.db.query(
        `UPDATE resources
         SET starts_at = now() + $2 * interval '1 hour',
             ends_at = now() + $3 * interval '1 hour'
         WHERE id = $1`,
        [id, from, to],
      );
    };
    await move(started.id, -1, 1);
    await move(over.id, -5, -3);

    const see = async (path: string, who?: Person) => {
      const res = await api.call('get', path, who);
      expect(res.status).toBe(200);
      const found = (res.body.data as Row[]).map((row) => row.id);
      return [hidden, started, over].map(({ id }) => found.includes(id));
    };
    const newest = 'sort=newest&limit=100';
    expect(await see(`/resources?${newest}`)).toEqual([false, false, false]);
    expect(await see(`/resources?${newest}`, admin)).toEqual([
      false,
      false,
      false,
    ]);
    expect(await see(`/resources/my?${newest}`, organizer)).toEqual([
      true,
      true,
      true,
    ]);
    expect(await see(`/resources/all?${newest}`, admin)).toEqual([
      true,
      true,
      true,
    ]);
    expect(await ids('time=past')).toEqual([over.id]);
    expect(await ids('time=upcoming')).toContain(started.id);
    expect(await ids('isAvailable=false')).toEqual([hidden.id]);
    expect(await ids('isAvailable=true')).not.toContain(hidden.id);

    const status = async (path: string, who?: Person) =>
      (await api.call('get', path, who)).status;
    expect(await status('/resources/all', organizer)).toBe(403);
    expect(await status('/resources/all')).toBe(401);
    expect(await status('/resources/my?isAvailable=yes', organizer)).toBe(400);
    expect(await status('/resources?isAvailable=false')).toBe(400);
    expect(await status(`/resources/${over.id}`)).toBe(200);
  });
});

describe('Ticket list', () => {
  let api: Api;

  beforeAll(async () => {
    api = await Api.start();
  });

  afterAll(async () => {
    await api.stop();
  });

  it('splits into past and upcoming events', async () => {
    const organizer = await api.organizer(await api.admin());
    const customer = await api.customer();
    const past = await api.event(organizer);
    const running = await api.event(organizer);
    const later = await api.event(organizer);
    for (const event of [past, running, later]) {
      const booking = await api.book(customer, [event.seats[0]]);
      expect((await api.pay(customer, booking)).status).toBe(201);
    }
    const move = async (id: number, from: number, to: number) => {
      await api.db.query(
        `UPDATE resources
         SET starts_at = now() + $2 * interval '1 hour',
             ends_at = now() + $3 * interval '1 hour'
         WHERE id = $1`,
        [id, from, to],
      );
    };
    await move(past.id, -5, -3);
    await move(running.id, -1, 1);

    const find = async (query: string) => {
      const res = await api.call('get', `/tickets/me?${query}`, customer);
      expect(res.status).toBe(200);
      const rows = res.body.data as {
        booking: { resource: { id: number } };
      }[];
      expect(res.body.meta.total).toBe(rows.length);
      return rows.map((row) => row.booking.resource.id);
    };
    expect(await find('')).toEqual([later.id, running.id, past.id]);
    expect(await find('time=past')).toEqual([past.id]);
    expect(await find('time=upcoming')).toEqual([later.id, running.id]);
    expect(await find('time=past&status=used')).toEqual([]);
    const bad = await api.call('get', '/tickets/me?time=now', customer);
    expect(bad.status).toBe(400);
  });
});

describe('Payment search', () => {
  let api: Api;
  let admin: Person;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
  });

  afterAll(async () => {
    await api.stop();
  });

  it('finds a payment by transaction ID or bKash number', async () => {
    const organizer = await api.organizer(admin);
    const customer = await api.customer();
    const event = await api.event(organizer);
    const code = Date.now().toString(36).toUpperCase().slice(-6);
    const pay = async (seat: number, trx: string, senderNumber: string) => {
      const res = await api.call('post', '/payments/bkash', customer, {
        bookingId: await api.book(customer, [event.seats[seat]]),
        transactionId: trx,
        senderNumber,
      });
      expect(res.status).toBe(201);
    };
    await pay(0, `AA${code}11`, '01711223344');
    await pay(1, `BB${code}22`, '01899887766');
    const find = async (query: string) => {
      const res = await api.call('get', `/payments?limit=100&${query}`, admin);
      expect(res.status).toBe(200);
      const found = (res.body.data as { transactionId: string }[]).map(
        (row) => row.transactionId,
      );
      expect(res.body.meta.total).toBe(found.length);
      return found;
    };
    expect(await find(`search=AA${code}11`)).toEqual([`AA${code}11`]);
    expect(await find(`search=%20${code.toLowerCase()}%20`)).toHaveLength(2);
    expect(await find(`search=${code}22`)).toEqual([`BB${code}22`]);
    expect(await find('search=9988776')).toContain(`BB${code}22`);
    expect(await find(`search=${code}&status=completed`)).toEqual([]);
    expect(await find('search=___')).toEqual([]);
    for (const bad of ['ab', "x'%20OR%201=1", '%25%25%25']) {
      const res = await api.call('get', `/payments?search=${bad}`, admin);
      expect(res.status).toBe(400);
    }
    const res = await api.call('get', `/payments?search=${code}`, customer);
    expect(res.status).toBe(403);
  });
});
