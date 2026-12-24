import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import type { MessageEvent } from '@nestjs/common';
import {
  EMPTY,
  Observable,
  ReplaySubject,
  catchError,
  defer,
  exhaustMap,
  filter,
  finalize,
  from,
  interval,
  map,
  merge,
  scan,
  shareReplay,
  takeUntil,
  timer,
} from 'rxjs';
import { DataSource } from 'typeorm';
import { SeatAvailability } from '../common/enums/seat-availability.enum.js';

type SeatState = { id: number; availability: SeatAvailability };
type Step = { all: SeatState[]; changed: SeatState[] };

const CHECK_MS = 1000;
const PING_MS = 25_000;
const MAX_AGE_MS = 30 * 60_000;
const MAX_PER_ADDRESS = 100;

@Injectable()
export class SeatFeed implements OnModuleDestroy {
  private readonly logger = new Logger('SeatFeed');
  private readonly feeds = new Map<number, Observable<Step>>();
  private readonly open = new Map<string, number>();
  private readonly stop = new ReplaySubject<void>(1);

  constructor(private readonly dataSource: DataSource) {}

  onModuleDestroy(): void {
    this.stop.next();
  }

  isFull(address: string): boolean {
    return (this.open.get(address) ?? 0) >= MAX_PER_ADDRESS;
  }

  watch(resourceId: number, address: string): Observable<MessageEvent> {
    const seats = defer(() => {
      this.count(address, 1);
      return this.feed(resourceId);
    }).pipe(
      map((step, index) =>
        index === 0
          ? { type: 'all', data: { seats: step.all } }
          : { type: 'changed', data: { seats: step.changed } },
      ),
      filter(({ type, data }) => type === 'all' || data.seats.length > 0),
    );
    const pings = interval(PING_MS).pipe(
      map(() => ({ type: 'ping', data: {} })),
    );
    return merge(seats, pings).pipe(
      takeUntil(merge(timer(MAX_AGE_MS), this.stop)),
      finalize(() => this.count(address, -1)),
    );
  }

  private count(address: string, change: number): void {
    const total = (this.open.get(address) ?? 0) + change;
    if (total > 0) {
      this.open.set(address, total);
    } else {
      this.open.delete(address);
    }
  }

  private feed(resourceId: number): Observable<Step> {
    const running = this.feeds.get(resourceId);
    if (running) {
      return running;
    }
    const feed = timer(0, CHECK_MS).pipe(
      exhaustMap(() => this.load(resourceId)),
      scan(
        (last: Step | null, all): Step => ({
          all: all,
          changed: last ? this.compare(last.all, all) : all,
        }),
        null,
      ),
      filter((step): step is Step => step !== null),
      finalize(() => this.feeds.delete(resourceId)),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
    this.feeds.set(resourceId, feed);
    return feed;
  }

  private load(resourceId: number): Observable<SeatState[]> {
    return from(
      this.dataSource.query<SeatState[]>(
        `SELECT s.id AS "id",
                CASE
                  WHEN s.status = 'blocked' THEN '${SeatAvailability.Blocked}'
                  WHEN EXISTS (
                    SELECT 1 FROM tickets t
                    WHERE t.seat_id = s.id AND t.status IN ('issued', 'used')
                  ) OR EXISTS (
                    SELECT 1 FROM seat_holds h
                    WHERE h.seat_id = s.id AND h.status = 'active' AND h.expires_at > now()
                  ) THEN '${SeatAvailability.Unavailable}'
                  ELSE '${SeatAvailability.Available}'
                END AS "availability"
         FROM seats s
         WHERE s.resource_id = $1
         ORDER BY s.id`,
        [resourceId],
      ),
    ).pipe(
      catchError((error: unknown) => {
        this.logger.warn(`Seats not read: ${(error as Error).message}`);
        return EMPTY;
      }),
    );
  }

  private compare(before: SeatState[], now: SeatState[]): SeatState[] {
    const old = new Map(before.map((seat) => [seat.id, seat.availability]));
    return now.filter((seat) => old.get(seat.id) !== seat.availability);
  }
}
