import { OnlinePaymentWatcher } from '../src/payments/online-payment-watcher.service.js';
import { Api } from './support/api.js';
import type { Person } from './support/api.js';
import { PaymentGateway } from './support/payment-gateway.js';

const PRICE = 100.5;

describe('Online payment with SSLCommerz', () => {
  const gateway = new PaymentGateway();
  let api: Api;
  let admin: Person;
  let organizer: Person;
  let alice: Person;
  let bob: Person;

  beforeAll(async () => {
    await gateway.start();
    api = await Api.start();
    admin = await api.admin();
    organizer = await api.organizer(admin);
  });

  beforeEach(async () => {
    gateway.isDown = false;
    gateway.refuses = false;
    alice = await api.customer();
    bob = await api.customer();
  });

  afterAll(async () => {
    await api.stop();
    await gateway.stop();
  });

  const start = async (who: Person, bookingId: number) => {
    const res = await api.call('post', '/payments/online', who, { bookingId });
    expect(res.status).toBe(201);
    return (res.body.data.url as string).split('/').pop()!;
  };
  const check = async (transactionId: string, validationId?: string) =>
    await api.call('post', '/payments/online/check', null, {
      transactionId,
      validationId,
    });
  const booking = async (who: Person, bookingId: number) =>
    (await api.call('get', `/bookings/${bookingId}`, who)).body.data as {
      status: string;
      remainingSeconds: number | null;
      tickets: unknown[];
      payments: { id: number; status: string; paymentMethod: string }[];
    };
  const holdEnds = async (bookingId: number, inSeconds: number) => {
    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() + $2 * interval '1 second' WHERE booking_id = $1`,
      [bookingId, inSeconds],
    );
  };

  it('gives the tickets at once, without an admin', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, event.seats.slice(0, 2));
    const id = await start(alice, bookingId);
    const order = Object.fromEntries(gateway.orders.at(-1)!);
    expect(order).toMatchObject({
      store_id: 'test-store',
      total_amount: '201.00',
      currency: 'BDT',
      num_of_item: '2',
      success_url: `http://localhost:3001/api/payments/online/${id}/success`,
      ipn_url: `http://localhost:3001/api/payments/online/${id}/ipn`,
    });
    expect(id.length).toBeLessThanOrEqual(30);

    const validationId = gateway.pay(id, 2 * PRICE);
    const answers = await Promise.all([
      check(id, validationId),
      check(id),
      check(id, validationId),
    ]);
    for (const { status, body } of answers) {
      expect(status).toBe(200);
      expect(body.data).toEqual({ bookingId, isPaid: true });
    }
    const paid = await booking(alice, bookingId);
    expect(paid.status).toBe('confirmed');
    expect(paid.tickets).toHaveLength(2);
    expect(paid.payments).toHaveLength(1);
    expect(paid.payments[0]).toMatchObject({
      status: 'completed',
      paymentMethod: 'sslcommerz',
      transactionId: id,
    });
    expect(api.mail.confirmed.filter((one) => one === bookingId)).toHaveLength(
      1,
    );

    const { questions } = gateway;
    expect((await check(id)).body.data.isPaid).toBe(true);
    expect(gateway.questions).toBe(questions);
  });

  it('gives nothing when SSLCommerz knows no payment', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const id = await start(alice, bookingId);
    expect((await check(id)).body.data).toEqual({ bookingId, isPaid: false });
    gateway.pay(id, PRICE, { status: 'FAILED' });
    expect((await check(id)).body.data.isPaid).toBe(false);
    expect((await booking(alice, bookingId)).status).toBe('pending');
  });

  it('does not accept the payment of another booking', async () => {
    const event = await api.event(organizer);
    const paidId = await start(alice, await api.book(alice, [event.seats[0]]));
    const other = await api.book(bob, [event.seats[1]]);
    const otherId = await start(bob, other);
    const validationId = gateway.pay(paidId, PRICE);
    expect((await check(otherId, validationId)).body.data.isPaid).toBe(false);
    expect((await booking(bob, other)).status).toBe('pending');
  });

  it('finds the payment when the customer never comes back', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const id = await start(alice, bookingId);
    gateway.pay(id, PRICE);
    await api.db.query(
      `UPDATE online_payments SET next_check_at = now() WHERE transaction_id = $1`,
      [id],
    );
    await api.app.get(OnlinePaymentWatcher).checkWaiting();
    expect((await booking(alice, bookingId)).status).toBe('confirmed');
    const [row] = await api.db.query<{ next_check_at: Date | null }[]>(
      `SELECT next_check_at FROM online_payments WHERE transaction_id = $1`,
      [id],
    );
    expect(row.next_check_at).toBeNull();
  });

  it('checks again later when SSLCommerz does not answer', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const id = await start(alice, bookingId);
    gateway.pay(id, PRICE);
    gateway.isDown = true;
    expect((await check(id)).body.data).toEqual({ bookingId, isPaid: false });
    gateway.isDown = false;
    expect((await check(id)).body.data.isPaid).toBe(true);
  });

  it('stops asking about a payment after a day', async () => {
    const event = await api.event(organizer);
    const id = await start(alice, await api.book(alice, [event.seats[0]]));
    await api.db.query(
      `UPDATE online_payments SET next_check_at = now(), created_at = now() - interval '25 hours' WHERE transaction_id = $1`,
      [id],
    );
    await api.app.get(OnlinePaymentWatcher).checkWaiting();
    const [row] = await api.db.query<{ next_check_at: Date | null }[]>(
      `SELECT next_check_at FROM online_payments WHERE transaction_id = $1`,
      [id],
    );
    expect(row.next_check_at).toBeNull();
  });

  it('lets an admin look at a risky or wrong payment', async () => {
    const event = await api.event(organizer);
    const risky = await api.book(alice, [event.seats[0]]);
    const riskyId = await start(alice, risky);
    gateway.pay(riskyId, PRICE, { risk_level: '1' });
    await check(riskyId);
    const waiting = await booking(alice, risky);
    expect(waiting.status).toBe('review');
    expect(waiting.payments[0].status).toBe('pending');
    expect(api.mail.alerts).toContain(risky);
    const confirmed = await api.call(
      'patch',
      `/payments/${waiting.payments[0].id}/confirm`,
      admin,
    );
    expect(confirmed.status).toBe(200);
    expect((await booking(alice, risky)).status).toBe('confirmed');

    const wrong = await api.book(bob, [event.seats[1]]);
    const wrongId = await start(bob, wrong);
    gateway.pay(wrongId, 10);
    await check(wrongId);
    const wrongPayment = (await booking(bob, wrong)).payments[0];
    expect(wrongPayment.status).toBe('pending');
    const rejected = await api.call(
      'patch',
      `/payments/${wrongPayment.id}/reject`,
      admin,
      { reason: 'Wrong amount' },
    );
    expect(rejected.body.data.status).toBe('refund_due');
    expect((await booking(bob, wrong)).status).toBe('cancelled');
  });

  it('gives the seats to a late payment when they are still free', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const id = await start(alice, bookingId);
    await holdEnds(bookingId, -1);
    gateway.pay(id, PRICE);
    await check(id);
    expect((await booking(alice, bookingId)).status).toBe('confirmed');
  });

  it('sends the money back when somebody else has the seat', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const id = await start(alice, bookingId);
    await holdEnds(bookingId, -1);
    await api.hold(bob, event.seats[0]);
    gateway.pay(id, PRICE);
    await check(id);
    const late = await booking(alice, bookingId);
    expect(late.status).toBe('cancelled');
    expect(late.payments[0].status).toBe('refund_due');
    expect(api.mail.moneyComesBack).toContain(bookingId);
    const refunded = await api.call(
      'patch',
      `/payments/${late.payments[0].id}/refunded`,
      admin,
    );
    expect(refunded.body.data.status).toBe('refunded');
  });

  it('sends the second payment of one booking back', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const ids = [await start(alice, bookingId), await start(alice, bookingId)];
    ids.forEach((id) => gateway.pay(id, PRICE));
    await Promise.all(ids.map((id) => check(id)));
    const paid = await booking(alice, bookingId);
    expect(paid.status).toBe('confirmed');
    expect(paid.tickets).toHaveLength(1);
    expect(paid.payments.map(({ status }) => status).sort()).toEqual([
      'completed',
      'refund_due',
    ]);
  });

  it('sends the money back after the booking was cancelled', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const id = await start(alice, bookingId);
    await api.call('patch', `/bookings/${bookingId}/cancel`, alice);
    gateway.pay(id, PRICE);
    await check(id);
    const cancelled = await booking(alice, bookingId);
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.payments[0].status).toBe('refund_due');
  });

  it('owes the money when a paid booking is cancelled', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const id = await start(alice, bookingId);
    gateway.pay(id, PRICE);
    await check(id);
    await api.call('patch', `/bookings/${bookingId}/cancel`, alice);
    expect((await booking(alice, bookingId)).payments[0].status).toBe(
      'refund_due',
    );
  });

  it('gives new time only for the first try', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    await holdEnds(bookingId, 60);
    await start(alice, bookingId);
    const first = (await booking(alice, bookingId)).remainingSeconds;
    expect(first).toBeGreaterThan(800);
    await holdEnds(bookingId, 60);
    await start(alice, bookingId);
    const second = (await booking(alice, bookingId)).remainingSeconds;
    expect(second).toBeLessThanOrEqual(60);
  });

  it('says so when the payment page cannot be opened', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const pay = async () =>
      await api.call('post', '/payments/online', alice, { bookingId });
    gateway.refuses = true;
    const refused = await pay();
    expect(refused.status).toBe(503);
    expect(refused.body.code).toBe('ONLINE_PAYMENT_NOT_STARTED');
    expect(JSON.stringify(refused.body)).not.toContain('Store is not active');
    gateway.isDown = true;
    expect((await pay()).status).toBe(503);
    expect((await booking(alice, bookingId)).status).toBe('pending');
  });

  it('starts only for the owner, in time and with a price', async () => {
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    const pay = async (who: Person | null, id: number) =>
      await api.call('post', '/payments/online', who, { bookingId: id });
    expect((await pay(null, bookingId)).status).toBe(401);
    expect((await pay(admin, bookingId)).status).toBe(403);
    expect((await pay(bob, bookingId)).body.code).toBe('NOT_YOURS');
    await holdEnds(bookingId, -1);
    expect((await pay(alice, bookingId)).body.code).toBe('BOOKING_EXPIRED');
    const free = await api.event(organizer, { price: 0 });
    const freeId = await api.book(alice, [free.seats[0]]);
    expect((await pay(alice, freeId)).body.code).toBe('BOOKING_FREE');
  });

  it('refuses unknown transaction IDs and deleting a tried booking', async () => {
    expect((await check('RSV000000000000000000000000')).status).toBe(404);
    expect((await check('nonsense')).status).toBe(400);
    const event = await api.event(organizer);
    const bookingId = await api.book(alice, [event.seats[0]]);
    await start(alice, bookingId);
    const deleted = await api.call('delete', `/bookings/${bookingId}`, alice);
    expect(deleted.body.code).toBe('BOOKING_NOT_DELETABLE');
  });

  it('tells the website that it is a test shop', async () => {
    const res = await api.call('get', '/payments/methods', alice);
    expect(res.body.data.online).toEqual({ enabled: true, isTest: true });
  });
});
