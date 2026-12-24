import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { IpBlockService } from '../security/ip-block.service.js';

type Totals = { revenue: number; bookings: number; tickets: number };
type Day = Totals & { date: string };
type TypeCount = { type: string; tickets: number };
type StatusCount = { status: string; count: number; amount: number };
type BusyHour = { weekday: number; hour: number; bookings: number };
type PricePoint = {
  id: number;
  name: string;
  type: string;
  price: number;
  capacity: number;
  ticketsSold: number;
};
type EventRow = {
  id: number;
  name: string;
  startsAt: Date;
  capacity: number;
  ticketsSold: number;
  revenue: number;
};

@Injectable()
export class StatsService {
  private readonly timezone: string;

  constructor(
    private readonly dataSource: DataSource,
    private readonly ipBlocks: IpBlockService,
    config: ConfigService,
  ) {
    this.timezone = config.get<string>('APP_TIMEZONE', 'Asia/Dhaka');
  }

  async getAdminStats(days: number) {
    const [
      salesPerDay,
      previous,
      byType,
      payments,
      topEvents,
      users,
      blocked,
      busyHours,
      prices,
    ] = await Promise.all([
      this.salesPerDay(days, null),
      this.previousTotals(days, null),
      this.ticketsByType(days, null),
      this.paymentsByStatus(days),
      this.events(null, false),
      this.users(days),
      this.countBlockedIps(),
      this.busyHours(days, null),
      this.priceVsSales(days, null),
    ]);
    return {
      days: days,
      totals: this.sum(salesPerDay),
      previousTotals: previous,
      activeUsers: users.active,
      blockedIps: blocked,
      salesPerDay: salesPerDay,
      newUsersPerDay: users.perDay,
      ticketsByType: byType,
      paymentsByStatus: payments,
      topEvents: topEvents,
      busyHours: busyHours,
      priceVsSales: prices,
    };
  }

  async getOrganizerStats(organizerId: number, days: number) {
    const [salesPerDay, previous, byType, upcoming, live, busyHours, prices] =
      await Promise.all([
        this.salesPerDay(days, organizerId),
        this.previousTotals(days, organizerId),
        this.ticketsByType(days, organizerId),
        this.events(organizerId, true),
        this.liveEvents(organizerId),
        this.busyHours(days, organizerId),
        this.priceVsSales(days, organizerId),
      ]);
    return {
      days: days,
      totals: this.sum(salesPerDay),
      previousTotals: previous,
      liveEvents: live.events,
      fillRatePercent: live.fillRatePercent,
      salesPerDay: salesPerDay,
      ticketsByType: byType,
      upcomingEvents: upcoming,
      busyHours: busyHours,
      priceVsSales: prices,
    };
  }

  async getCustomerStats(userId: number) {
    const [[totals], ticketsByType] = await Promise.all([
      this.query<{
        upcoming: number;
        confirmed: number;
        pending: number;
        spent: number;
      }>(
        `SELECT
           COUNT(*) FILTER (WHERE b.status = 'confirmed' AND r.starts_at > now())::int AS "upcoming",
           COUNT(*) FILTER (WHERE b.status = 'confirmed')::int AS "confirmed",
           COUNT(*) FILTER (
             WHERE b.status = 'review' OR b.status = 'pending' AND EXISTS (
               SELECT 1 FROM seat_holds h
               WHERE h.booking_id = b.id AND h.status = 'active' AND h.expires_at > now()
             )
           )::int AS "pending",
           COALESCE(SUM(b.total_amount) FILTER (WHERE b.status = 'confirmed'), 0)::float AS "spent"
         FROM bookings b
         JOIN resources r ON r.id = b.resource_id
         WHERE b.user_id = $1`,
        [userId],
      ),
      this.query<TypeCount>(
        `SELECT r.type AS "type", COUNT(*)::int AS "tickets"
         FROM tickets t
         JOIN bookings b ON b.id = t.booking_id
         JOIN resources r ON r.id = b.resource_id
         WHERE b.user_id = $1 AND t.status IN ('issued', 'used')
         GROUP BY r.type
         ORDER BY 2 DESC, 1`,
        [userId],
      ),
    ]);
    return { ...totals, ticketsByType: ticketsByType };
  }

  private async salesPerDay(
    days: number,
    organizerId: number | null,
  ): Promise<Day[]> {
    return await this.query<Day>(
      `WITH bounds AS (
         SELECT (now() AT TIME ZONE $2)::date AS today
       ), list AS (
         SELECT generate_series(today - ($1::int - 1), today, interval '1 day')::date AS day
         FROM bounds
       ), sales AS (
         SELECT (p.paid_at AT TIME ZONE $2)::date AS day,
                SUM(p.amount) AS revenue,
                COUNT(*) AS bookings,
                SUM((SELECT COUNT(*) FROM tickets t WHERE t.booking_id = p.booking_id)) AS tickets
         FROM payments p
         JOIN bookings b ON b.id = p.booking_id
         JOIN resources r ON r.id = b.resource_id
         CROSS JOIN bounds
         WHERE p.status = 'completed'
           AND p.paid_at >= ((today - ($1::int - 1))::timestamp AT TIME ZONE $2)
           AND ($3::int IS NULL OR r.organizer_id = $3)
         GROUP BY 1
       )
       SELECT to_char(list.day, 'YYYY-MM-DD') AS "date",
              COALESCE(sales.revenue, 0)::float AS "revenue",
              COALESCE(sales.bookings, 0)::int AS "bookings",
              COALESCE(sales.tickets, 0)::int AS "tickets"
       FROM list
       LEFT JOIN sales ON sales.day = list.day
       ORDER BY list.day`,
      [days, this.timezone, organizerId],
    );
  }

  private async previousTotals(
    days: number,
    organizerId: number | null,
  ): Promise<Totals> {
    const [row] = await this.query<Totals>(
      `WITH bounds AS (
         SELECT (now() AT TIME ZONE $2)::date AS today
       )
       SELECT COALESCE(SUM(p.amount), 0)::float AS "revenue",
              COUNT(*)::int AS "bookings",
              COALESCE(SUM((SELECT COUNT(*) FROM tickets t WHERE t.booking_id = p.booking_id)), 0)::int AS "tickets"
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN resources r ON r.id = b.resource_id
       CROSS JOIN bounds
       WHERE p.status = 'completed'
         AND p.paid_at >= ((today - (2 * $1::int - 1))::timestamp AT TIME ZONE $2)
         AND p.paid_at < ((today - ($1::int - 1))::timestamp AT TIME ZONE $2)
         AND ($3::int IS NULL OR r.organizer_id = $3)`,
      [days, this.timezone, organizerId],
    );
    return row;
  }

  private async ticketsByType(
    days: number,
    organizerId: number | null,
  ): Promise<TypeCount[]> {
    return await this.query<TypeCount>(
      `SELECT r.type AS "type", COUNT(*)::int AS "tickets"
       FROM tickets t
       JOIN bookings b ON b.id = t.booking_id
       JOIN resources r ON r.id = b.resource_id
       WHERE t.status IN ('issued', 'used')
         AND t.created_at >= (((now() AT TIME ZONE $2)::date - ($1::int - 1))::timestamp AT TIME ZONE $2)
         AND ($3::int IS NULL OR r.organizer_id = $3)
       GROUP BY r.type
       ORDER BY 2 DESC, 1`,
      [days, this.timezone, organizerId],
    );
  }

  private async paymentsByStatus(days: number): Promise<StatusCount[]> {
    return await this.query<StatusCount>(
      `SELECT s.status AS "status",
              COUNT(p.id)::int AS "count",
              COALESCE(SUM(p.amount), 0)::float AS "amount"
       FROM unnest(ARRAY['completed', 'pending', 'failed', 'rejected', 'refund_due', 'refunded']) WITH ORDINALITY AS s(status, position)
       LEFT JOIN payments p ON p.status = s.status
         AND p.created_at >= (((now() AT TIME ZONE $2)::date - ($1::int - 1))::timestamp AT TIME ZONE $2)
       GROUP BY s.status, s.position
       ORDER BY s.position`,
      [days, this.timezone],
    );
  }

  private async busyHours(
    days: number,
    organizerId: number | null,
  ): Promise<BusyHour[]> {
    return await this.query<BusyHour>(
      `SELECT EXTRACT(ISODOW FROM b.created_at AT TIME ZONE $2)::int AS "weekday",
              EXTRACT(HOUR FROM b.created_at AT TIME ZONE $2)::int AS "hour",
              COUNT(*)::int AS "bookings"
       FROM bookings b
       JOIN resources r ON r.id = b.resource_id
       WHERE b.status = 'confirmed'
         AND b.created_at >= (((now() AT TIME ZONE $2)::date - ($1::int - 1))::timestamp AT TIME ZONE $2)
         AND ($3::int IS NULL OR r.organizer_id = $3)
       GROUP BY 1, 2
       ORDER BY 1, 2`,
      [days, this.timezone, organizerId],
    );
  }

  private async priceVsSales(
    days: number,
    organizerId: number | null,
  ): Promise<PricePoint[]> {
    return await this.query<PricePoint>(
      `SELECT r.id AS "id",
              r.name AS "name",
              r.type AS "type",
              r.price_per_ticket::float AS "price",
              r.capacity AS "capacity",
              (
                SELECT COUNT(*) FROM tickets t
                JOIN bookings b ON b.id = t.booking_id
                WHERE b.resource_id = r.id AND t.status IN ('issued', 'used')
              )::int AS "ticketsSold"
       FROM resources r
       WHERE r.deleted_at IS NULL
         AND r.starts_at >= (((now() AT TIME ZONE $2)::date - ($1::int - 1))::timestamp AT TIME ZONE $2)
         AND ($3::int IS NULL OR r.organizer_id = $3)
       ORDER BY r.id DESC
       LIMIT 200`,
      [days, this.timezone, organizerId],
    );
  }

  private async events(
    organizerId: number | null,
    upcomingOnly: boolean,
  ): Promise<EventRow[]> {
    return await this.query<EventRow>(
      `SELECT r.id AS "id",
              r.name AS "name",
              r.starts_at AS "startsAt",
              r.capacity AS "capacity",
              COUNT(t.id)::int AS "ticketsSold",
              COALESCE(SUM(t.price), 0)::float AS "revenue"
       FROM resources r
       LEFT JOIN bookings b ON b.resource_id = r.id
       LEFT JOIN tickets t ON t.booking_id = b.id AND t.status IN ('issued', 'used')
       WHERE r.deleted_at IS NULL
         AND ($1::int IS NULL OR r.organizer_id = $1)
         AND ($2::boolean = false OR r.starts_at > now())
       GROUP BY r.id
       ORDER BY ${upcomingOnly ? 'r.starts_at, r.id' : '"revenue" DESC, r.id'}
       LIMIT 5`,
      [organizerId, upcomingOnly],
    );
  }

  private async liveEvents(
    organizerId: number,
  ): Promise<{ events: number; fillRatePercent: number }> {
    const [row] = await this.query<{
      events: number;
      seats: number;
      sold: number;
    }>(
      `SELECT COUNT(*)::int AS "events",
              COALESCE(SUM(r.capacity), 0)::int AS "seats",
              COALESCE(SUM((
                SELECT COUNT(*) FROM tickets t
                JOIN bookings b ON b.id = t.booking_id
                WHERE b.resource_id = r.id AND t.status IN ('issued', 'used')
              )), 0)::int AS "sold"
       FROM resources r
       WHERE r.organizer_id = $1
         AND r.deleted_at IS NULL
         AND r.is_available
         AND r.starts_at > now()`,
      [organizerId],
    );
    return {
      events: row.events,
      fillRatePercent:
        row.seats === 0 ? 0 : Math.round((row.sold / row.seats) * 100),
    };
  }

  private async users(
    days: number,
  ): Promise<{ active: number; perDay: { date: string; users: number }[] }> {
    const [[total], perDay] = await Promise.all([
      this.query<{ active: number }>(
        `SELECT COUNT(*)::int AS "active" FROM users WHERE is_active`,
        [],
      ),
      this.query<{ date: string; users: number }>(
        `WITH list AS (
           SELECT generate_series(
             (now() AT TIME ZONE $2)::date - ($1::int - 1),
             (now() AT TIME ZONE $2)::date,
             interval '1 day'
           )::date AS day
         )
         SELECT to_char(list.day, 'YYYY-MM-DD') AS "date", COUNT(u.id)::int AS "users"
         FROM list
         LEFT JOIN users u ON (u.created_at AT TIME ZONE $2)::date = list.day
         GROUP BY list.day
         ORDER BY list.day`,
        [days, this.timezone],
      ),
    ]);
    return { active: total.active, perDay: perDay };
  }

  private async countBlockedIps(): Promise<number | null> {
    try {
      return (await this.ipBlocks.list()).length;
    } catch {
      return null;
    }
  }

  private sum(days: Day[]): Totals {
    const totals = { revenue: 0, bookings: 0, tickets: 0 };
    for (const day of days) {
      totals.revenue += Math.round(day.revenue * 100);
      totals.bookings += day.bookings;
      totals.tickets += day.tickets;
    }
    return { ...totals, revenue: totals.revenue / 100 };
  }

  private async query<T>(sql: string, params: unknown[]): Promise<T[]> {
    return (await this.dataSource.query(sql, params)) as T[];
  }
}
