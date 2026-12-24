import { Api } from './support/api.js';
import type { Person } from './support/api.js';

describe('bKash payment with a transaction ID', () => {
  let api: Api;
  let admin: Person;
  let organizer: Person;
  let alice: Person;
  let bob: Person;
  let counter = 0;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
    organizer = await api.organizer(admin);
  });

  beforeEach(async () => {
    alice = await api.customer();
    bob = await api.customer();
  });

  afterAll(async () => {
    await api.stop();
  });

  const newId = () => `TRX${String(++counter).padStart(7, '0')}`;
  const submit = async (
    who: Person,
    bookingId: number,
    transactionId = newId(),
  ) =>
    await api.call('post', '/payments/bkash', who, {
      bookingId,
      transactionId,
      senderNumber: '01812345678',
    });
  const decide = async (paymentId: number, action: string, body?: object) =>
    await api.call('patch', `/payments/${paymentId}/${action}`, admin, body);
  const status = async (who: Person, bookingId: number) =>
    (await api.call('get', `/bookings/${bookingId}`, who)).body.data
      .status as string;
  const holdRunsOut = async (bookingId: number) => {
    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() - interval '1 second' WHERE booking_id = $1`,
      [bookingId],
    );
  };

  it('tells the customer where to send the money', async () => {
    const res = await api.call('get', '/payments/methods', alice);
    expect(res.body.data.bkash).toEqual({
      enabled: true,
      number: '01700000000',
      action: 'Send Money',
      reviewHours: 12,
    });
  });

  it('gives the tickets after the admin confirms', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, event.seats.slice(0, 2));
    const sent = await submit(alice, bookingId, ' abc1234xyz ');
    expect(sent.status).toBe(201);
    expect(sent.body.data).toMatchObject({
      status: 'pending',
      transactionId: 'ABC1234XYZ',
      seatsHeld: true,
    });
    expect(api.mail.alerts).toContain(bookingId);
    expect(await status(alice, bookingId)).toBe('review');

    const other = await api.call('post', '/holds', bob, {
      seatId: event.seats[0],
    });
    expect(other.status).toBe(409);
    const cancel = await api.call(
      'patch',
      `/bookings/${bookingId}/cancel`,
      alice,
    );
    expect(cancel.status).toBe(409);
    expect((await submit(alice, bookingId)).status).toBe(409);

    const list = await api.call('get', '/payments?status=pending', admin);
    const id = sent.body.data.id as number;
    expect(list.body.data.map((row: { id: number }) => row.id)).toContain(id);

    const both = await Promise.all([
      decide(id, 'confirm'),
      decide(id, 'confirm'),
    ]);
    expect(both.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      200, 409,
    ]);
    const payment = await api.call('get', `/payments/${id}`, alice);
    expect(payment.body.data.status).toBe('completed');
    expect(payment.body.data.booking.status).toBe('confirmed');
    expect(payment.body.data.booking.tickets).toHaveLength(2);
    expect(api.mail.confirmed).toContain(bookingId);
    const logs = await api.call(
      'get',
      `/audit-logs?entityName=payments&entityId=${id}&action=CONFIRM`,
      admin,
    );
    expect(logs.body.data).toHaveLength(1);
    expect(logs.body.data[0].newValues.transactionId).toBe('ABC1234XYZ');
  });

  it('accepts a transaction ID only once', async () => {
    const event = await api.event(organizer);
    const first = await api.book(alice, [event.seats[0]]);
    const second = await api.book(bob, [event.seats[1]]);
    const id = newId();
    const answers = await Promise.all([
      submit(alice, first, id),
      submit(bob, second, id),
    ]);
    expect(answers.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
  });

  it('lets the customer correct a wrong transaction ID', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const id = newId();
    const wrong = await submit(alice, bookingId, id);
    const rejected = await decide(wrong.body.data.id, 'reject', {
      reason: 'No such transaction',
    });
    expect(rejected.body.data).toMatchObject({
      status: 'rejected',
      note: 'No such transaction',
    });
    expect(await status(alice, bookingId)).toBe('pending');
    const again = await submit(alice, bookingId, id);
    expect(again.status).toBe(201);
    expect((await decide(again.body.data.id, 'confirm')).status).toBe(200);
  });

  it('saves a customer who paid just after the hold ran out', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    await holdRunsOut(bookingId);
    const sent = await submit(alice, bookingId);
    expect(sent.body.data.seatsHeld).toBe(true);
    const other = await api.call('post', '/holds', bob, {
      seatId: event.seats[0],
    });
    expect(other.status).toBe(409);
    expect((await decide(sent.body.data.id, 'confirm')).status).toBe(200);
  });

  it('refunds when somebody else took the seat first', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    await holdRunsOut(bookingId);
    await api.hold(bob, event.seats[0]);
    const sent = await submit(alice, bookingId);
    expect(sent.status).toBe(201);
    expect(sent.body.data.seatsHeld).toBe(false);
    const id = sent.body.data.id as number;
    expect((await decide(id, 'confirm')).status).toBe(409);
    const rejected = await decide(id, 'reject', {
      reason: 'The seat was taken',
      moneyReceived: true,
    });
    expect(rejected.body.data.status).toBe('refund_due');
    expect(await status(alice, bookingId)).toBe('cancelled');
    const refunded = await decide(id, 'refunded');
    expect(refunded.body.data.status).toBe('refunded');
    expect((await decide(id, 'refunded')).status).toBe(409);
  });

  it('confirms late when the seat is still free', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const sent = await submit(alice, bookingId);
    await holdRunsOut(bookingId);
    expect(await status(alice, bookingId)).toBe('review');
    expect((await decide(sent.body.data.id, 'confirm')).status).toBe(200);
  });

  it('never sells one seat twice when both come together', async () => {
    for (let i = 0; i < 5; i++) {
      const event = await api.event(organizer);
      const bookingId = await api.book(alice, [event.seats[0]]);
      const sent = await submit(alice, bookingId);
      await holdRunsOut(bookingId);
      const [confirmed, held] = await Promise.all([
        decide(sent.body.data.id, 'confirm'),
        api.call('post', '/holds', bob, { seatId: event.seats[0] }),
      ]);
      expect(
        [confirmed.status === 200, held.status === 201].filter(Boolean),
      ).toHaveLength(1);
      if (held.status === 201) {
        await decide(sent.body.data.id, 'reject', { reason: 'Taken' });
      }
    }
  });

  it('waits for the admin to send back the money of a cancelled booking', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const sent = await submit(alice, bookingId);
    const id = sent.body.data.id as number;
    await decide(id, 'confirm');
    const cancel = await api.call(
      'patch',
      `/bookings/${bookingId}/cancel`,
      alice,
    );
    expect(cancel.status).toBe(200);
    const due = await api.call('get', `/payments/${id}`, alice);
    expect(due.body.data.status).toBe('refund_due');
    expect((await decide(id, 'refunded')).status).toBe(200);
  });

  it('limits unchecked payments of one customer', async () => {
    const event = await api.event(organizer);
    const bookings: number[] = [];
    for (const seat of event.seats.slice(0, 4)) {
      bookings.push(await api.book(alice, [seat]));
    }
    const answers = (
      await Promise.all(bookings.map((id) => submit(alice, id)))
    ).map((res) => res.status);
    expect(answers.sort((a, b) => a - b)).toEqual([201, 201, 201, 409]);
  });

  it('keeps the decisions for the admin and the booking for its owner', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    expect((await submit(bob, bookingId)).status).toBe(403);
    expect((await submit(alice, bookingId, 'bad id!')).status).toBe(400);
    const sent = await submit(alice, bookingId);
    for (const who of [alice, organizer]) {
      const res = await api.call(
        'patch',
        `/payments/${sent.body.data.id}/confirm`,
        who,
      );
      expect(res.status).toBe(403);
    }
  });
});
