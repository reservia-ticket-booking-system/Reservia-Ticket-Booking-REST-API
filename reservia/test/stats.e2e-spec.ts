import { ConfigService } from '@nestjs/config';
import type { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../src/redis/redis.constants.js';
import { StatsCache } from '../src/stats/stats-cache.service.js';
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

  it('gives the data for the busy hours and price charts', async () => {
    const res = await api.call('get', '/stats/organizer?days=7', organizer);
    const { busyHours, priceVsSales } = res.body.data;
    const bookings = busyHours.map(
      (hour: { bookings: number }) => hour.bookings,
    );
    expect(bookings.reduce((sum: number, one: number) => sum + one, 0)).toBe(2);
    const [now] = await api.db.query(
      `SELECT EXTRACT(ISODOW FROM t)::int AS weekday, EXTRACT(HOUR FROM t)::int AS hour
       FROM (SELECT max(created_at) AT TIME ZONE 'Asia/Dhaka' AS t FROM bookings) AS last`,
    );
    expect(busyHours).toContainEqual(expect.objectContaining(now));
    expect(priceVsSales).toEqual([
      expect.objectContaining({
        type: 'concert',
        price: 50.25,
        capacity: 10,
        ticketsSold: 3,
      }),
    ]);
    const all = await api.call('get', '/stats/admin', admin);
    expect(all.body.data.busyHours.length).toBeGreaterThan(0);
    expect(all.body.data.priceVsSales.length).toBeGreaterThan(0);
  });

  it('keeps the numbers for a minute, separately for every organizer', async () => {
    const redis = api.app.get<Redis>(REDIS_CLIENT);
    const cache = new StatsCache(
      redis,
      new ConfigService({ STATS_CACHE_SECONDS: 60 }),
    );
    const names = [1, 2].map((id) => `test:${organizer.id}:${id}`);
    let counted = 0;
    const count = async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return { number: ++counted };
    };
    const together = await Promise.all([
      cache.get(names[0], count),
      cache.get(names[0], count),
      cache.get(names[0], count),
    ]);
    expect(together).toEqual([{ number: 1 }, { number: 1 }, { number: 1 }]);
    expect(await cache.get(names[0], count)).toEqual({ number: 1 });
    expect(await cache.get(names[1], count)).toEqual({ number: 2 });
    const left = await redis.ttl(`stats:${names[0]}`);
    expect(left).toBeGreaterThan(50);
    expect(left).toBeLessThanOrEqual(60);
    await redis.del(`stats:${names[0]}`);
    expect(await cache.get(names[0], count)).toEqual({ number: 3 });

    const broken = () => Promise.reject(new Error('database is down'));
    await expect(cache.get(`${names[0]}:x`, broken)).rejects.toThrow();
    expect(await cache.get(`${names[0]}:x`, count)).toEqual({ number: 4 });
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
    expect((await api.call('get', '/stats/admin?days=0', admin)).status).toBe(
      400,
    );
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
