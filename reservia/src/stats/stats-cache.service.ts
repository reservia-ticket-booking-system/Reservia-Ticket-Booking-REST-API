import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.constants.js';

@Injectable()
export class StatsCache {
  private readonly logger = new Logger('StatsCache');
  private readonly running = new Map<string, Promise<unknown>>();
  private readonly seconds: number;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    config: ConfigService,
  ) {
    this.seconds = Number(config.get('STATS_CACHE_SECONDS') ?? 60);
  }

  async get<T>(name: string, count: () => Promise<T>): Promise<T> {
    if (this.seconds === 0) {
      return await count();
    }
    const key = `stats:${name}`;
    const saved = await this.run(() => this.redis.get(key));
    if (saved) {
      return JSON.parse(saved) as T;
    }
    const running = this.running.get(key);
    if (running) {
      return (await running) as T;
    }
    const work = this.countAndSave(key, count).finally(() =>
      this.running.delete(key),
    );
    this.running.set(key, work);
    return await work;
  }

  private async countAndSave<T>(
    key: string,
    count: () => Promise<T>,
  ): Promise<T> {
    const result = await count();
    await this.run(() =>
      this.redis.set(key, JSON.stringify(result), 'EX', this.seconds),
    );
    return result;
  }

  private async run<T>(work: () => Promise<T>): Promise<T | null> {
    try {
      return await work();
    } catch (error) {
      this.logger.warn(`Stats cache skipped: ${(error as Error).message}`);
      return null;
    }
  }
}
