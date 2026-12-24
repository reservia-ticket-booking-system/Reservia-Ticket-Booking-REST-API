import { Api } from './support/api.js';
import type { Person } from './support/api.js';

describe('Stats and health', () => {
  let api: Api;
  let admin: Person;
  let organizer: Person;
  let customer: Person;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
    organizer = await api.organizer(admin);
    customer = await api.customer();
    const event = await api.event(organizer, { capacity: 10, price: 50.25 });
    await api.pay(customer, await api.book(customer, event.seats.slice(0, 2)));
    const refunded = await api.book(customer, [event.seats[2]]);
    await api.pay(customer, refunded);
    await api.call('patch', `/bookings/${refunded}/cancel`, customer);
    const old = await api.book(customer, [event.seats[3]]);
    await api.pay(customer, old);
    await api.db.query(
      `UPDATE payments SET paid_at = now() - interval '9 days' WHERE booking_id = $1`,
      [old],
    );
    await api.book(customer, [event.seats[4]]);
  });

  afterAll(async () => {
    await api.stop();
  });

  it('shows an organizer the sales of own events', async () => {
    const res = await api.call('get', '/stats/organizer?days=7', organizer);
    expect(res.status).toBe(200);
    const stats = res.body.data;
    expect(stats.totals).toEqual({ revenue: 100.5, bookings: 1, tickets: 2 });
    expect(stats.previousTotals).toEqual({
      revenue: 50.25,
      bookings: 1,
      tickets: 1,
    });
    expect(stats.salesPerDay).toHaveLength(7);
    expect(stats.salesPerDay[6]).toMatchObject({ revenue: 100.5 });
    expect(stats.liveEvents).toBe(1);
    expect(stats.fillRatePercent).toBe(30);
    expect(stats.upcomingEvents[0]).toMatchObject({
      ticketsSold: 3,
      revenue: 150.75,
    });
    expect(stats.ticketsByType).toEqual([{ type: 'concert', tickets: 3 }]);
  });

  it('shows another organizer nothing', async () => {
    const other = await api.organizer(admin);
    const res = await api.call('get', '/stats/organizer', other);
    expect(res.body.data.totals).toEqual({
      revenue: 0,
      bookings: 0,
      tickets: 0,
    });
    expect(res.body.data.upcomingEvents).toEqual([]);
  });

  it('shows the admin the whole system', async () => {
    const res = await api.call('get', '/stats/admin?days=30', admin);
    expect(res.status).toBe(200);
    const stats = res.body.data;
    expect(stats.salesPerDay).toHaveLength(30);
    expect(stats.newUsersPerDay).toHaveLength(30);
    expect(stats.newUsersPerDay[29].users).toBeGreaterThan(0);
    expect(
      stats.paymentsByStatus.map((row: { status: string }) => row.status),
    ).toEqual([
      'completed',
      'pending',
      'failed',
      'rejected',
      'refund_due',
      'refunded',
    ]);
    expect(stats.activeUsers).toBeGreaterThan(2);
    expect(stats.topEvents.length).toBeGreaterThan(0);
  });

  it('shows a customer own numbers', async () => {
    const res = await api.call('get', '/stats/me', customer);
    expect(res.body.data).toEqual({
      upcoming: 2,
      confirmed: 2,
      pending: 1,
      spent: 150.75,
      ticketsByType: [{ type: 'concert', tickets: 3 }],
    });
  });

  it('keeps each dashboard for its own role', async () => {
    for (const [path, who] of [
      ['/stats/admin', organizer],
      ['/stats/admin', customer],
      ['/stats/organizer', customer],
      ['/stats/me', admin],
    ] as const) {
      expect((await api.call('get', path, who)).status).toBe(403);
    }
    expect((await api.call('get', '/stats/admin')).status).toBe(401);
    expect(
      (await api.call('get', '/stats/admin?days=0', admin)).status,
    ).toBe(400);
  });

  it('reports a healthy API', async () => {
    const res = await api.call('get', '/health');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: 'ok',
      database: 'up',
      redis: 'up',
    });
  });
});
