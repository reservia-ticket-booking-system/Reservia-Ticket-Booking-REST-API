import type { Response } from 'supertest';
import { Api } from './support/api.js';
import type { Person } from './support/api.js';

const HOUR = 3_600_000;
const reason = 'The singer is ill';

describe('Cancelling and postponing an event', () => {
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

  const change = async (
    who: Person | null,
    id: number,
    path: string,
    body: object = { reason },
  ) => await api.call('patch', `/resources/${id}/${path}`, who, body);
  const refused = (res: Response, status: number, code: string) =>
    expect([res.status, res.body.code]).toEqual([status, code]);
  const read = async (path: string, who?: Person) =>
    (await api.call('get', path, who)).body.data;
  const sendBkash = async (who: Person, bookingId: number) =>
    await api.call('post', '/payments/bkash', who, {
      bookingId,
      transactionId: `EVT${Date.now().toString(36).slice(-5)}${String(++counter).padStart(3, '0')}`,
      senderNumber: '01812345678',
    });
  const decide = async (paymentId: number, action: string, body?: object) =>
    await api.call('patch', `/payments/${paymentId}/${action}`, admin, body);
  const paidByBkash = async (who: Person, seatId: number) => {
    const bookingId = await api.book(who, [seatId]);
    const paymentId = (await sendBkash(who, bookingId)).body.data.id as number;
    expect((await decide(paymentId, 'confirm')).status).toBe(200);
    return { bookingId, paymentId };
  };
  const newDates = (hours: number) => ({
    startsAt: new Date(Date.now() + hours * HOUR).toISOString(),
    endsAt: new Date(Date.now() + (hours + 2) * HOUR).toISOString(),
    reason,
  });
  const startsIn = async (id: number, hours: number) => {
    await api.db.query(
      `UPDATE resources SET starts_at = now() + $2 * interval '1 hour',
              ends_at = now() + ($2 + 2) * interval '1 hour' WHERE id = $1`,
      [id, hours],
    );
  };

  it('is only for the admin and the organizer of the event', async () => {
    const event = await api.event(organizer);
    const stranger = await api.organizer(admin);
    for (const path of ['cancel', 'postpone', 'cancel-request']) {
      const body = newDates(500);
      const sent = path === 'postpone' ? body : { reason };
      expect((await change(null, event.id, path, sent)).status).toBe(401);
      expect((await change(alice, event.id, path, sent)).status).toBe(403);
      refused(await change(stranger, event.id, path, sent), 403, 'NOT_YOURS');
    }
    expect(
      (await change(organizer, event.id, 'cancel-request/reject')).status,
    ).toBe(403);
    refused(
      await change(admin, event.id, 'cancel', { reason: '  no  ' }),
      400,
      'INVALID_VALUES',
    );
    expect((await change(admin, 999999, 'cancel')).status).toBe(404);
  });

  it('lets the organizer cancel while nobody has a booking', async () => {
    const event = await api.event(organizer);
    const holdId = await api.hold(alice, event.seats[0]);
    expect((await change(organizer, event.id, 'cancel')).status).toBe(200);

    expect(await read(`/resources/${event.id}`)).toMatchObject({
      isAvailable: false,
      cancelReason: reason,
      cancelledAt: expect.any(String),
    });
    const booking = await api.call('post', '/bookings', alice, {
      holdIds: [holdId],
    });
    refused(booking, 409, 'HOLD_ENDED');
    const hold = await api.call('post', '/holds', alice, {
      seatId: event.seats[1],
    });
    refused(hold, 409, 'RESOURCE_NOT_OPEN');

    refused(await change(admin, event.id, 'cancel'), 409, 'RESOURCE_CANCELLED');
    refused(
      await change(admin, event.id, 'postpone', newDates(500)),
      409,
      'RESOURCE_CANCELLED',
    );
    const reopen = await api.call('patch', `/resources/${event.id}`, admin, {
      isAvailable: true,
    });
    refused(reopen, 409, 'RESOURCE_CANCELLED');
  });

  it('sends the organizer to the admin when there are bookings', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    refused(
      await change(organizer, event.id, 'cancel'),
      409,
      'CANCEL_NEEDS_ADMIN',
    );

    expect((await change(organizer, event.id, 'cancel-request')).status).toBe(
      200,
    );
    expect(api.mail.cancelRequests).toContain(event.id);
    refused(
      await change(organizer, event.id, 'cancel-request'),
      409,
      'CANCEL_REQUESTED',
    );
    const open = await read('/resources/all?cancelRequested=true', admin);
    expect(open).toEqual([
      expect.objectContaining({
        id: event.id,
        isAvailable: false,
        cancelRequestReason: reason,
      }),
    ]);
    expect(await read(`/resources/${event.id}`)).not.toHaveProperty(
      'cancelRequestReason',
    );
    const reopen = async () =>
      await api.call('patch', `/resources/${event.id}`, organizer, {
        isAvailable: true,
      });
    refused(await reopen(), 409, 'CANCEL_REQUESTED');

    const rejected = await change(admin, event.id, 'cancel-request/reject', {
      reason: 'Choose a new date',
    });
    expect(rejected.status).toBe(200);
    expect(api.mail.cancelAnswers).toContainEqual(
      expect.objectContaining({ to: organizer.email, cancelled: false }),
    );
    expect((await read(`/bookings/${bookingId}`, alice)).status).toBe(
      'pending',
    );
    expect((await reopen()).status).toBe(200);

    await change(organizer, event.id, 'cancel-request');
    const withdraw = async () =>
      await api.call(
        'delete',
        `/resources/${event.id}/cancel-request`,
        organizer,
      );
    expect((await withdraw()).status).toBe(200);
    refused(await withdraw(), 409, 'NO_CANCEL_REQUEST');
  });

  it('lets the organizer cancel after the last refund', async () => {
    const event = await api.event(organizer);
    const { bookingId, paymentId } = await paidByBkash(alice, event.seats[0]);
    await api.call('patch', `/bookings/${bookingId}/cancel`, alice);
    refused(
      await change(organizer, event.id, 'cancel'),
      409,
      'CANCEL_NEEDS_ADMIN',
    );
    expect((await decide(paymentId, 'refunded')).status).toBe(200);
    expect((await change(organizer, event.id, 'cancel')).status).toBe(200);
  });

  it('cancels every booking and keeps the money right', async () => {
    const event = await api.event(organizer);
    const carol = await api.customer();
    const dave = await api.customer();
    const bkash = await paidByBkash(alice, event.seats[0]);
    const mock = await api.book(bob, event.seats.slice(1, 3));
    expect((await api.pay(bob, mock)).status).toBe(201);
    const waiting = await api.book(carol, [event.seats[3]]);
    const checking = await api.book(dave, [event.seats[4]]);
    const sent = (await sendBkash(dave, checking)).body.data.id as number;
    const expired = await api.book(carol, [event.seats[5]]);
    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() - interval '1 second' WHERE booking_id = $1`,
      [expired],
    );
    await api.db.query(
      `UPDATE tickets SET status = 'used', used_at = now() WHERE booking_id = $1`,
      [bkash.bookingId],
    );
    await startsIn(event.id, 1);

    const done = await change(admin, event.id, 'cancel');
    expect(done.status).toBe(200);
    expect(done.body.message + String(done.body.data)).toContain(
      '4 booking(s), 1 refund(s) to send, 1 payment(s) to check',
    );

    const paid = await read(`/bookings/${bkash.bookingId}`, alice);
    expect(paid).toMatchObject({
      status: 'cancelled',
      payments: [{ status: 'refund_due' }],
      tickets: [{ status: 'cancelled' }],
      resource: { cancelReason: reason },
    });
    expect(await read(`/bookings/${mock}`, bob)).toMatchObject({
      status: 'cancelled',
      payments: [{ status: 'refunded' }],
      tickets: [{ status: 'cancelled' }, { status: 'cancelled' }],
    });
    expect((await read(`/bookings/${waiting}`, carol)).status).toBe(
      'cancelled',
    );
    expect((await read(`/bookings/${expired}`, carol)).status).toBe('expired');
    expect((await read(`/bookings/${checking}`, dave)).status).toBe('review');

    const mails = api.mail.eventCancelled.filter((mail) =>
      [bkash.bookingId, mock, waiting, checking, expired].includes(
        mail.bookingId,
      ),
    );
    expect(mails.map(({ bookingId, refund }) => [bookingId, refund])).toEqual([
      [bkash.bookingId, 'later'],
      [mock, 'done'],
      [waiting, 'none'],
      [checking, 'checking'],
    ]);
    expect(api.mail.cancelAnswers).toContainEqual(
      expect.objectContaining({ to: organizer.email, cancelled: true }),
    );

    refused(await decide(sent, 'confirm'), 409, 'SEATS_LOST');
    const back = await decide(sent, 'reject', {
      reason: 'The event is cancelled',
      moneyReceived: true,
    });
    expect(back.body.data.status).toBe('refund_due');

    const late = await sendBkash(carol, waiting);
    expect(late.status).toBe(201);
    expect(late.body.data.seatsHeld).toBe(false);
    refused(
      await sendBkash(alice, bkash.bookingId),
      409,
      'BOOKING_NOT_PAYABLE',
    );

    const logs = await read(
      `/audit-logs?entityName=resources&entityId=${event.id}&action=CANCEL`,
      admin,
    );
    expect(logs).toHaveLength(1);
    expect(logs[0].newValues).toMatchObject({ reason, bookings: 4 });
    const refund = await read(
      `/audit-logs?entityName=payments&entityId=${bkash.paymentId}&action=REFUND`,
      admin,
    );
    expect(refund).toHaveLength(1);
  });

  it('closes at the start for the organizer and at the end for the admin', async () => {
    const event = await api.event(organizer);
    await startsIn(event.id, -1);
    refused(
      await change(organizer, event.id, 'cancel'),
      409,
      'RESOURCE_STARTED',
    );
    refused(
      await change(admin, event.id, 'postpone', newDates(300)),
      409,
      'RESOURCE_STARTED',
    );
    await startsIn(event.id, -3);
    refused(await change(admin, event.id, 'cancel'), 409, 'EVENT_OVER');
    await startsIn(event.id, -1);
    expect((await change(admin, event.id, 'cancel')).status).toBe(200);
  });

  it('postpones, keeps the tickets and lets people leave', async () => {
    const event = await api.event(organizer);
    const stays = await api.book(alice, [event.seats[0]]);
    const leaves = await api.book(bob, [event.seats[1]]);
    await api.pay(alice, stays);
    await api.pay(bob, leaves);
    await api.db.query(
      `UPDATE tickets SET status = 'used', used_at = now() WHERE booking_id = $1`,
      [stays],
    );
    await startsIn(event.id, 2);
    refused(
      await api.call('patch', `/bookings/${leaves}/cancel`, bob),
      409,
      'TOO_LATE_TO_CANCEL',
    );
    refused(
      await change(organizer, event.id, 'postpone', newDates(1)),
      400,
      'START_NOT_LATER',
    );
    refused(
      await change(organizer, event.id, 'postpone', {
        ...newDates(10),
        endsAt: newDates(9).startsAt,
      }),
      400,
      'END_BEFORE_START',
    );
    const dates = newDates(5);
    expect((await change(organizer, event.id, 'postpone', dates)).status).toBe(
      200,
    );
    expect(await read(`/resources/${event.id}`)).toMatchObject({
      startsAt: dates.startsAt,
      endsAt: dates.endsAt,
      postponedAt: expect.any(String),
    });
    expect(api.mail.postponed).toEqual(expect.arrayContaining([stays, leaves]));
    expect(await read(`/bookings/${stays}`, alice)).toMatchObject({
      status: 'confirmed',
      tickets: [{ status: 'issued', usedAt: null }],
    });
    expect(
      (await api.call('patch', `/bookings/${leaves}/cancel`, bob)).status,
    ).toBe(200);

    const later = await api.book(bob, [event.seats[2]]);
    await api.pay(bob, later);
    refused(
      await api.call('patch', `/bookings/${later}/cancel`, bob),
      409,
      'TOO_LATE_TO_CANCEL',
    );
  });

  it('leaves no valid booking when people buy in the same moment', async () => {
    for (let round = 0; round < 5; round++) {
      const event = await api.event(organizer);
      const people = [alice, bob, await api.customer(), await api.customer()];
      const booked = await Promise.all(
        people.slice(0, 2).map((who, i) => api.book(who, [event.seats[i]])),
      );
      const held = await Promise.all(
        people.slice(2).map((who, i) => api.hold(who, event.seats[i + 2])),
      );
      const [cancelled, ...rest] = await Promise.all([
        change(admin, event.id, 'cancel'),
        api.pay(alice, booked[0]),
        sendBkash(bob, booked[1]),
        ...held.map((holdId, i) =>
          api.call('post', '/bookings', people[i + 2], { holdIds: [holdId] }),
        ),
        api.call('patch', `/resources/${event.id}`, organizer, {
          isAvailable: true,
        }),
      ]);
      expect(cancelled.status).toBe(200);
      expect(rest.filter((res) => res.status >= 500)).toEqual([]);

      const [left] = await api.db.query(
        `SELECT
           (SELECT count(*)::int FROM bookings b WHERE b.resource_id = $1 AND b.status IN ('pending', 'confirmed')) AS bookings,
           (SELECT count(*)::int FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE b.resource_id = $1 AND t.status <> 'cancelled') AS tickets,
           (SELECT count(*)::int FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE b.resource_id = $1 AND p.status = 'completed') AS payments,
           (SELECT is_available FROM resources WHERE id = $1) AS open`,
        [event.id],
      );
      expect(left).toEqual({
        bookings: 0,
        tickets: 0,
        payments: 0,
        open: false,
      });
    }
  });
});
