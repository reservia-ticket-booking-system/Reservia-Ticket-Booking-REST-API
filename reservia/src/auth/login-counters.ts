export type LoginLimits = { ip: number; account: number; lockMs: number };
export type LoginKeys = [ip: string, account: string];

type Counter = { count: number; endsAt: number };

const MOST_COUNTERS = 10_000;

export class LoginCounters {
  private readonly counters = new Map<string, Counter>();

  start(
    [ipKey, accountKey]: LoginKeys,
    limits: LoginLimits,
    now = Date.now(),
  ): [waitMs: number, count: number] {
    const fromIp = this.read(ipKey, now);
    const all = this.read(accountKey, now);
    if (fromIp && fromIp.count >= limits.ip) {
      return [fromIp.endsAt - now, 0];
    }
    if (fromIp && all && all.count >= limits.account) {
      return [Math.min(fromIp.endsAt, all.endsAt) - now, 0];
    }
    this.add(ipKey, fromIp, limits.ip, limits.lockMs, now);
    return [0, this.add(accountKey, all, limits.account, limits.lockMs, now)];
  }

  succeed([ipKey, accountKey]: LoginKeys): void {
    this.counters.delete(ipKey);
    const all = this.counters.get(accountKey);
    if (all && all.count > 0) {
      all.count--;
    }
  }

  clear(keys: LoginKeys): void {
    keys.forEach((key) => this.counters.delete(key));
  }

  get size(): number {
    return this.counters.size;
  }

  private read(key: string, now: number): Counter | undefined {
    const counter = this.counters.get(key);
    return counter && counter.endsAt > now ? counter : undefined;
  }

  private add(
    key: string,
    counter: Counter | undefined,
    limit: number,
    lockMs: number,
    now: number,
  ): number {
    const count = (counter?.count ?? 0) + 1;
    const endsAt = !counter || count === limit ? now + lockMs : counter.endsAt;
    this.counters.delete(key);
    if (this.counters.size >= MOST_COUNTERS) {
      this.makeRoom(now);
    }
    this.counters.set(key, { count, endsAt });
    return count;
  }

  private makeRoom(now: number): void {
    for (const [key, { endsAt }] of this.counters) {
      if (endsAt <= now) {
        this.counters.delete(key);
      }
    }
    for (const key of this.counters.keys()) {
      if (this.counters.size < MOST_COUNTERS) {
        break;
      }
      this.counters.delete(key);
    }
  }
}
