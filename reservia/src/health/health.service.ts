import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Redis } from 'ioredis';
import { DataSource } from 'typeorm';
import { REDIS_CLIENT } from '../redis/redis.constants.js';

export type HealthReport = {
  status: 'ok' | 'degraded';
  database: 'up';
  redis: 'up' | 'down';
  uptimeSeconds: number;
};

const TIMEOUT_MS = 2000;

@Injectable()
export class HealthService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async check(): Promise<HealthReport> {
    const [databaseUp, redisUp] = await Promise.all([
      this.isUp(() => this.dataSource.query('SELECT 1')),
      this.isUp(() => this.redis.ping()),
    ]);
    if (!databaseUp) {
      throw new ServiceUnavailableException('Database is down');
    }
    return {
      status: redisUp ? 'ok' : 'degraded',
      database: 'up',
      redis: redisUp ? 'up' : 'down',
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }

  private async isUp(ping: () => Promise<unknown>): Promise<boolean> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<false>((resolve) => {
      timer = setTimeout(() => resolve(false), TIMEOUT_MS);
    });
    const answer = ping().then(
      () => true,
      () => false,
    );
    const up = await Promise.race([answer, timeout]);
    clearTimeout(timer);
    return up;
  }
}
