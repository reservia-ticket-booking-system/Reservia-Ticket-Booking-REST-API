import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.constants.js';

export type IpBlock = {
  ip: string;
  reason: string;
  blockedBy: 'auto' | number;
  blockedAt: string;
  // null = blocked until an admin removes it
  expiresAt: string | null;
};

const BLOCK_PREFIX = 'ipblock:';
const VIOLATION_PREFIX = 'ipviolations:';

@Injectable()
export class IpBlockService {
  private readonly logger = new Logger('IpBlockService');
  private readonly allowlist: Set<string>;
  private readonly autoBlockAfter: number;
  private readonly autoBlockMinutes: number;
  private readonly violationWindowSeconds: number;
  private readonly keyPrefix: string;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    config: ConfigService,
  ) {
    this.allowlist = new Set(
      (config.get<string>('IP_ALLOWLIST') ?? '')
        .split(',')
        .map((ip) => ip.trim())
        .filter(Boolean),
    );
    this.autoBlockAfter = Number(config.get('IP_BLOCK_AFTER_VIOLATIONS') ?? 5);
    this.autoBlockMinutes = Number(config.get('IP_BLOCK_MINUTES') ?? 15);
    this.violationWindowSeconds =
      Number(config.get('IP_BLOCK_WINDOW_MINUTES') ?? 10) * 60;
    this.keyPrefix = config.get<string>('REDIS_KEY_PREFIX') ?? 'reservia:';
  }

  isAllowlisted(ip: string): boolean {
    return this.allowlist.has(ip);
  }

  // Returns the block, or null. Fails open when Redis is down.
  async getBlock(ip: string): Promise<IpBlock | null> {
    if (this.isAllowlisted(ip)) {
      return null;
    }
    try {
      const raw = await this.redis.get(BLOCK_PREFIX + ip);
      return raw ? (JSON.parse(raw) as IpBlock) : null;
    } catch (err) {
      this.logger.warn(`IP block check skipped: ${(err as Error).message}`);
      return null;
    }
  }

  async block(
    ip: string,
    reason: string,
    blockedBy: IpBlock['blockedBy'],
    minutes?: number,
  ): Promise<IpBlock> {
    const now = Date.now();
    const block: IpBlock = {
      ip,
      reason,
      blockedBy,
      blockedAt: new Date(now).toISOString(),
      expiresAt: minutes
        ? new Date(now + minutes * 60_000).toISOString()
        : null,
    };
    const key = BLOCK_PREFIX + ip;
    if (minutes) {
      await this.redis.set(key, JSON.stringify(block), 'EX', minutes * 60);
    } else {
      await this.redis.set(key, JSON.stringify(block));
    }
    await this.redis.del(VIOLATION_PREFIX + ip);
    this.logger.warn(
      `Blocked ${ip} (${reason}) ${minutes ? `for ${minutes} min` : 'until removed'}`,
    );
    return block;
  }

  // true if a block existed
  async unblock(ip: string): Promise<boolean> {
    const removed = await this.redis.del(BLOCK_PREFIX + ip);
    await this.redis.del(VIOLATION_PREFIX + ip);
    return removed > 0;
  }

  async list(): Promise<IpBlock[]> {
    // SCAN patterns are not prefixed by ioredis, so add the prefix here and
    // read the keys back through the raw (unprefixed) names.
    const pattern = `${this.keyPrefix}${BLOCK_PREFIX}*`;
    const keys: string[] = [];
    let cursor = '0';
    do {
      const [next, batch] = await this.redis.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        200,
      );
      cursor = next;
      keys.push(...batch.map((k) => k.slice(this.keyPrefix.length)));
    } while (cursor !== '0');
    if (keys.length === 0) {
      return [];
    }
    const values = await this.redis.mget(...keys);
    return values
      .filter((v): v is string => v !== null)
      .map((v) => JSON.parse(v) as IpBlock)
      .sort((a, b) => b.blockedAt.localeCompare(a.blockedAt));
  }

  // Called each time an IP hits a rate limit. After IP_BLOCK_AFTER_VIOLATIONS
  // hits inside IP_BLOCK_WINDOW_MINUTES the IP is blocked automatically.
  async recordViolation(ip: string): Promise<void> {
    if (this.isAllowlisted(ip) || this.autoBlockAfter <= 0) {
      return;
    }
    try {
      const key = VIOLATION_PREFIX + ip;
      const count = await this.redis.incr(key);
      if (count === 1) {
        await this.redis.expire(key, this.violationWindowSeconds);
      }
      if (count >= this.autoBlockAfter) {
        await this.block(
          ip,
          `Rate limit exceeded ${count} times`,
          'auto',
          this.autoBlockMinutes,
        );
      }
    } catch (err) {
      this.logger.warn(`Violation not recorded: ${(err as Error).message}`);
    }
  }
}
