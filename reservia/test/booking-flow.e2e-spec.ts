import { Api } from './support/api.js';
import type { Person } from './support/api.js';

describe('Booking flow', () => {
  let api: Api;
  let organizer: Person;
  let alice: Person;
  let bob: Person;

  beforeAll(async () => {
    api = await Api.start();
    organizer = await api.organizer(await api.admin());
    alice = await api.customer();
    bob = await api.customer();
  });

  afterAll(async () => {
    await api.stop();
  });

  it('goes from hold to a checked-in ticket', async () => {
    const event = await api.event(organizer, { startsInHours: 5 });
    const bookingId = await api.book(alice, event.seats.slice(0, 2));
    const paid = await api.pay(alice, bookingId);
    expect(paid.status).toBe(201);
    expect(Number(paid.body.data.amount)).toBe(201);
    expect(paid.body.data.booking.status).toBe('confirmed');
    const [ticket] = paid.body.data.booking.tickets;
    expect(api.mail.confirmed).toContain(bookingId);

    const use = `/tickets/${ticket.id}/use`;
    expect((await api.call('patch', use, organizer)).status).toBe(200);
    expect((await api.call('patch', use, organizer)).status).toBe(409);

    await api.db.query(
      `UPDATE resources SET starts_at = now() + interval '3 days', ends_at = now() + interval '4 days' WHERE id = $1`,
      [event.id],
    );
    const cancel = await api.call(
      'patch',
      `/bookings/${bookingId}/cancel`,
      alice,
    );
    expect([cancel.status, cancel.body.code]).toEqual([409, 'TICKET_USED']);
  });

  it('gives one seat to only one of many customers', async () => {
    const event = await api.event(organizer);
    for (const seatId of event.seats.slice(0, 4)) {
      const answers = await Promise.all(
        [alice, bob, alice, bob].map((who) =>
          api.call('post', '/holds', who, { seatId }),
        ),
      );
      expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([
        201, 409, 409, 409,
      ]);
    }
  });

  it('does not let the organizer block a seat somebody is holding', async () => {
    const event = await api.event(organizer);
    const [first, second] = event.seats;
    const block = (seatId: number) =>
      api.call('patch', `/seats/${seatId}`, organizer, { status: 'blocked' });
    const holdId = await api.hold(alice, first);

    const refused = await block(first);
    expect([refused.status, refused.body.code]).toEqual([409, 'SEAT_HELD']);
    const seat = await api.call('get', `/seats/${first}`);
    const replaced = await api.call('put', `/seats/${first}`, organizer, {
      rowLetter: seat.body.data.rowLetter,
      columnNumber: seat.body.data.columnNumber,
      status: 'blocked',
    });
    expect(replaced.body.code).toBe('SEAT_HELD');
    const marked = await api.call('patch', `/seats/${first}`, organizer, {
      isAccessible: true,
    });
    expect(marked.status).toBe(200);
    const booked = await api.call('post', '/bookings', alice, {
      holdIds: [holdId],
    });
    expect(booked.status).toBe(201);

    const secondHold = await api.hold(bob, second);
    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() - interval '1 second' WHERE id = $1`,
      [secondHold],
    );
    expect((await block(second)).status).toBe(200);
  });

  it('never holds and blocks one seat in the same moment', async () => {
    const event = await api.event(organizer, { capacity: 12 });
    const buyers = [alice, bob, await api.customer()];
    const pairs = await Promise.all(
      event.seats.map((seatId, i) =>
        Promise.all([
          api.call('post', '/holds', buyers[i % 3], { seatId }),
          api.call('patch', `/seats/${seatId}`, organizer, {
            status: 'blocked',
          }),
        ]),
      ),
    );
    for (const [hold, block] of pairs) {
      expect([hold.status, block.status]).toSatisfy(
        ([held, blocked]: number[]) =>
          (held === 201 && blocked === 409) ||
          (held === 409 && blocked === 200),
      );
    }
  });

  it('serves many buyers in the same moment', async () => {
    const event = await api.event(organizer, { capacity: 30 });
    const buyers: Person[] = [];
    for (let i = 0; i < 30; i++) {
      buyers.push(await api.customer());
    }
    const holds = await Promise.all(
      buyers.map((who, i) => api.hold(who, event.seats[i])),
    );
    const bookings = await Promise.all(
      buyers.map((who, i) =>
        api.call('post', '/bookings', who, { holdIds: [holds[i]] }),
      ),
    );
    expect(bookings.every((res) => res.status === 201)).toBe(true);
    const payments = await Promise.all(
      buyers.map((who, i) => api.pay(who, bookings[i].body.data.id as number)),
    );
    expect(payments.every((res) => res.status === 201)).toBe(true);
    const map = await api.call('get', `/resources/${event.id}/seat-map`);
    expect(map.body.data.summary).toMatchObject({
      available: 0,
      unavailable: 30,
    });
  });

  it('releases a hold only while it is not booked', async () => {
    const event = await api.event(organizer);
    for (const seatId of event.seats.slice(0, 5)) {
      const holdId = await api.hold(alice, seatId);
      const [release, booking] = await Promise.all([
        api.call('delete', `/holds/${holdId}`, alice),
        api.call('post', '/bookings', alice, { holdIds: [holdId] }),
      ]);
      expect([release.status, booking.status].sort((a, b) => a - b)).toEqual(
        release.status === 200 ? [200, 409] : [201, 409],
      );
      if (booking.status === 201) {
        await api.call(
          'patch',
          `/bookings/${booking.body.data.id}/cancel`,
          alice,
        );
      }
    }
  });

  it('never lets one customer hold more than four seats at once', async () => {
    const event = await api.event(organizer);
    const answers = await Promise.all(
      event.seats
        .slice(0, 8)
        .map((seatId) => api.call('post', '/holds', alice, { seatId })),
    );
    expect(answers.filter((res) => res.status === 201)).toHaveLength(4);
    expect(answers.filter((res) => res.status === 409)).toHaveLength(4);
  });

  it('charges once when the pay button is pressed twice', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const answers = await Promise.all([
      api.pay(alice, bookingId),
      api.pay(alice, bookingId),
    ]);
    expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    const [row] = await api.db.query(
      'SELECT COUNT(*)::int AS count FROM tickets WHERE booking_id = $1',
      [bookingId],
    );
    expect(row.count).toBe(1);
  });

  it('expires a booking when its hold runs out and frees the seat', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() - interval '1 second' WHERE booking_id = $1`,
      [bookingId],
    );
    const seen = await api.call('get', `/bookings/${bookingId}`, alice);
    expect(seen.body.data.status).toBe('expired');
    expect((await api.pay(alice, bookingId)).status).toBe(409);
    await api.hold(bob, event.seats[0]);
  });

  it('locks date, place and price only while a booking is alive', async () => {
    const event = await api.event(organizer);
    const change = (pricePerTicket: number) =>
      api.call('patch', `/resources/${event.id}`, organizer, {
        pricePerTicket,
      });
    const bookingId = await api.book(alice, [event.seats[0]]);
    const refused = await change(200);
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('RESOURCE_HAS_BOOKINGS');

    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() - interval '1 second' WHERE booking_id = $1`,
      [bookingId],
    );
    expect((await change(200)).status).toBe(200);

    const paidId = await api.book(bob, [event.seats[0]]);
    expect((await api.pay(bob, paidId)).status).toBe(201);
    expect((await change(300)).status).toBe(409);
  });

  it('filters bookings by the state that is shown', async () => {
    const person = await api.customer();
    const event = await api.event(organizer);
    const kept = await api.book(person, [event.seats[0]]);
    const lost = await api.book(person, event.seats.slice(1, 3));
    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() - interval '1 second'
       WHERE id = (SELECT max(id) FROM seat_holds WHERE booking_id = $1)`,
      [lost],
    );
    const list = async (status: string) => {
      const res = await api.call(
        'get',
        `/bookings/me?status=${status}`,
        person,
      );
      expect(res.body.meta.total).toBe(res.body.data.length);
      return res.body.data.map((item: { id: number; status: string }) => [
        item.id,
        item.status,
      ]);
    };
    expect(await list('pending')).toEqual([[kept, 'pending']]);
    expect(await list('expired')).toEqual([[lost, 'expired']]);
    expect(await list('confirmed')).toEqual([]);
    const stats = await api.call('get', '/stats/me', person);
    expect(stats.body.data.pending).toBe(1);
  });

  it('refunds a cancelled booking and frees the seat', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const paid = await api.pay(alice, bookingId);
    const cancel = await api.call(
      'patch',
      `/bookings/${bookingId}/cancel`,
      alice,
    );
    expect(cancel.status).toBe(200);
    expect(api.mail.cancelled).toContain(bookingId);
    const payment = await api.call(
      'get',
      `/payments/${paid.body.data.id}`,
      alice,
    );
    expect(payment.body.data.status).toBe('refunded');
    await api.hold(bob, event.seats[0]);
  });

  it('refuses to cancel a paid booking within 24 hours of the start', async () => {
    const event = await api.event(organizer, { startsInHours: 5 });
    const bookingId = await api.book(alice, [event.seats[0]]);
    await api.pay(alice, bookingId);
    const cancel = await api.call(
      'patch',
      `/bookings/${bookingId}/cancel`,
      alice,
    );
    expect(cancel.status).toBe(409);
  });
});
