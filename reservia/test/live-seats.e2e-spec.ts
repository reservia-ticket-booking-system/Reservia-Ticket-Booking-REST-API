import { get } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { IncomingMessage } from 'node:http';
import { Api } from './support/api.js';
import type { Person } from './support/api.js';
import { SeatFeed } from '../src/resources/seat-feed.service.js';

type Message = {
  type: string;
  seats: { id: number; availability: string }[];
};

describe('Live seat map', () => {
  let api: Api;
  let organizer: Person;
  let customer: Person;
  const open: Watcher[] = [];

  class Watcher {
    messages: Message[] = [];
    ended = false;

    private constructor(readonly response: IncomingMessage) {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (part: string) => {
        text += part;
        const blocks = text.split('\n\n');
        text = blocks.pop() ?? '';
        for (const block of blocks) {
          const type = /^event: (.*)$/m.exec(block)?.[1];
          const data = /^data: (.*)$/m.exec(block)?.[1];
          if (type && data) {
            this.messages.push({ type, ...JSON.parse(data) } as Message);
          }
        }
      });
      response.on('close', () => (this.ended = true));
    }

    static async start(eventId: number): Promise<Watcher> {
      const { port } = api.app.getHttpServer().address() as AddressInfo;
      const response = await new Promise<IncomingMessage>((resolve, reject) => {
        get(
          `http://localhost:${port}/resources/${eventId}/seat-map/live`,
          resolve,
        ).on('error', reject);
      });
      const watcher = new Watcher(response);
      open.push(watcher);
      return watcher;
    }

    stateOf(seatId: number): string | undefined {
      return this.messages
        .flatMap((message) => message.seats)
        .filter((seat) => seat.id === seatId)
        .at(-1)?.availability;
    }

    async sees(seatId: number, availability: string): Promise<void> {
      await vi.waitFor(() => expect(this.stateOf(seatId)).toBe(availability), {
        timeout: 3000,
        interval: 50,
      });
    }

    stop(): void {
      this.response.destroy();
    }
  }

  beforeAll(async () => {
    api = await Api.start();
    organizer = await api.organizer(await api.admin());
    customer = await api.customer();
  });

  afterEach(() => {
    open.splice(0).forEach((watcher) => watcher.stop());
  });

  afterAll(async () => {
    await api.stop();
  });

  it('sends all seats first, then only what changes', async () => {
    const event = await api.event(organizer, { capacity: 5 });
    const [first, second, third] = event.seats;
    const watcher = await Watcher.start(event.id);
    expect(watcher.response.statusCode).toBe(200);
    expect(watcher.response.headers['content-type']).toContain(
      'text/event-stream',
    );
    await watcher.sees(event.seats[4], 'Available');
    expect(watcher.messages[0].type).toBe('all');
    expect(watcher.messages[0].seats).toHaveLength(5);

    const hold = await api.hold(customer, first);
    await watcher.sees(first, 'Unavailable');
    expect(watcher.messages).toHaveLength(2);
    expect(watcher.messages[1]).toEqual({
      type: 'changed',
      seats: [{ id: first, availability: 'Unavailable' }],
    });

    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() + interval '1 second' WHERE id = $1`,
      [hold],
    );
    await watcher.sees(first, 'Available');

    await api.call('patch', `/seats/${second}`, organizer, {
      status: 'blocked',
    });
    await watcher.sees(second, 'Blocked');
    const booking = await api.book(customer, [third]);
    await api.pay(customer, booking);
    await watcher.sees(third, 'Unavailable');
    await api.call('patch', `/bookings/${booking}/cancel`, customer);
    await watcher.sees(third, 'Available');
  });

  it('gives a late visitor the seats of now and counts once for all', async () => {
    const event = await api.event(organizer, { capacity: 3 });
    const feed = api.app.get(SeatFeed);
    const load = vi.spyOn(feed as unknown as { load: () => unknown }, 'load');
    const early = await Promise.all(
      Array.from({ length: 20 }, () => Watcher.start(event.id)),
    );
    await api.hold(customer, event.seats[0]);
    await Promise.all(
      early.map((watcher) => watcher.sees(event.seats[0], 'Unavailable')),
    );
    const late = await Watcher.start(event.id);
    await late.sees(event.seats[0], 'Unavailable');
    expect(late.messages[0].type).toBe('all');
    expect(load.mock.calls.length).toBeLessThan(5);

    open.splice(0).forEach((watcher) => watcher.stop());
    const feeds = (feed as unknown as { feeds: Map<number, unknown> }).feeds;
    await vi.waitFor(() => expect(feeds.size).toBe(0), { timeout: 3000 });
    load.mockRestore();
  });

  it('answers 404 for an event that is not there', async () => {
    const watcher = await Watcher.start(99999999);
    expect(watcher.response.statusCode).toBe(404);
  });

  it('lets one address open 100 maps, not more', async () => {
    const event = await api.event(organizer, { capacity: 1 });
    const watchers = await Promise.all(
      Array.from({ length: 100 }, () => Watcher.start(event.id)),
    );
    expect(watchers.every((w) => w.response.statusCode === 200)).toBe(true);
    expect((await Watcher.start(event.id)).response.statusCode).toBe(429);
    watchers.forEach((watcher) => watcher.stop());
    await vi.waitFor(
      async () =>
        expect((await Watcher.start(event.id)).response.statusCode).toBe(200),
      { timeout: 3000, interval: 200 },
    );
  });

  it('closes the open streams when the API stops', async () => {
    const other = await Api.start();
    const event = await api.event(organizer, { capacity: 1 });
    const { port } = other.app.getHttpServer().address() as AddressInfo;
    const ended = new Promise((resolve, reject) => {
      get(
        `http://localhost:${port}/resources/${event.id}/seat-map/live`,
        (response) => {
          response.once('data', () => void other.stop());
          response.on('end', resolve);
        },
      ).on('error', reject);
    });
    await ended;
  });
});
