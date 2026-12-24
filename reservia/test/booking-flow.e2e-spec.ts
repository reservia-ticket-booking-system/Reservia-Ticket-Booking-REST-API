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
    const event = await api.event(organizer);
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
    const cancel = await api.call(
      'patch',
      `/bookings/${bookingId}/cancel`,
      alice,
    );
    expect(cancel.status).toBe(409);
  });

  it('gives one seat to only one of many customers', async () => {
    const event = await api.event(organizer);
    for (const seatId of event.seats.slice(0, 4)) {
      const answers = await Promise.all(
        [alice, bob, alice, bob].map((who) =>
          api.call('post', '/holds/create-hold', who, { seatId }),
        ),
      );
      expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([
        201, 409, 409, 409,
      ]);
    }
  });

  it('never lets one customer hold more than four seats at once', async () => {
    const event = await api.event(organizer);
    const answers = await Promise.all(
      event.seats
        .slice(0, 8)
        .map((seatId) =>
          api.call('post', '/holds/create-hold', alice, { seatId }),
        ),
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
    expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([201, 409]);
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

  it('answers a payment and a cancel without waiting for the mail', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(bob, [event.seats[0]]);
    api.mail.hang = true;
    try {
      expect((await api.pay(bob, bookingId)).status).toBe(201);
      const cancel = await api.call(
        'patch',
        `/bookings/${bookingId}/cancel`,
        bob,
      );
      expect(cancel.status).toBe(200);
    } finally {
      api.mail.hang = false;
    }
  });
});
