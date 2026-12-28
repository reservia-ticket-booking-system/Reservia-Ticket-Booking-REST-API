import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { Redis } from 'ioredis';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { REDIS_CLIENT } from '../redis/redis.constants.js';
import { networkOf } from '../security/client-ip.js';
import { LoginCounters } from './login-counters.js';
import type { LoginKeys, LoginLimits } from './login-counters.js';

const START_SCRIPT = `
local ipLimit = tonumber(ARGV[1])
local allLimit = tonumber(ARGV[2])
local before = tonumber(redis.call('GET', KEYS[1]) or '0')
if before >= ipLimit then
  return { redis.call('PTTL', KEYS[1]), 0 }
end
if before > 0 and tonumber(redis.call('GET', KEYS[2]) or '0') >= allLimit then
  return { math.min(redis.call('PTTL', KEYS[1]), redis.call('PTTL', KEYS[2])), 0 }
end
local fromIp = redis.call('INCR', KEYS[1])
if fromIp == 1 or fromIp == ipLimit then
  redis.call('PEXPIRE', KEYS[1], ARGV[3])
end
local all = redis.call('INCR', KEYS[2])
if all == 1 or all == allLimit then
  redis.call('PEXPIRE', KEYS[2], ARGV[3])
end
return { 0, all }
`;

const SUCCESS_SCRIPT = `
redis.call('DEL', KEYS[1])
if tonumber(redis.call('GET', KEYS[2]) or '0') > 0 then
  redis.call('DECR', KEYS[2])
end
`;

export class TooManyLoginAttempts extends HttpException {
  constructor(readonly retryAfterSeconds: number) {
    const minutes = Math.ceil(retryAfterSeconds / 60);
    super(
      `Too many wrong passwords, try again in ${minutes} minute(s) or reset your password`,
      HttpStatus.TOO_MANY_REQUESTS,
      { errorCode: ErrorCode.TooManyLoginTries },
    );
  }
}

@Injectable()
export class LoginAttemptsService {
  private readonly logger = new Logger('LoginAttemptsService');
  private readonly counters = new LoginCounters();
  private readonly limits: LoginLimits;
  readonly lockMinutes: number;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    config: ConfigService,
  ) {
    this.lockMinutes = Number(config.get('LOGIN_LOCK_MINUTES') ?? 15);
    this.limits = {
      ip: Number(config.get('LOGIN_TRIES_PER_IP') ?? 5),
      account: Number(config.get('LOGIN_TRIES_PER_ACCOUNT') ?? 20),
      lockMs: this.lockMinutes * 60_000,
    };
  }

  async start(email: string, ip: string): Promise<{ isLast: boolean }> {
    const keys = this.keys(email, ip);
    const { ip: ipLimit, account, lockMs } = this.limits;
    const [waitMs, count] =
      (await this.run(
        () =>
          this.redis.eval(
            START_SCRIPT,
            2,
            ...keys,
            ipLimit,
            account,
            lockMs,
          ) as Promise<[number, number]>,
      )) ?? this.counters.start(keys, this.limits);
    if (count === 0) {
      throw new TooManyLoginAttempts(Math.max(1, Math.ceil(waitMs / 1000)));
    }
    return { isLast: count === account };
  }

  async succeed(email: string, ip: string): Promise<void> {
    const keys = this.keys(email, ip);
    this.counters.succeed(keys);
    await this.run(() => this.redis.eval(SUCCESS_SCRIPT, 2, ...keys));
  }

  async clear(email: string, ip: string): Promise<void> {
    const keys = this.keys(email, ip);
    this.counters.clear(keys);
    await this.run(() => this.redis.del(...keys));
  }

  private keys(email: string, ip: string): LoginKeys {
    const account = createHash('sha256').update(email).digest('hex');
    return [`login:${account}:${networkOf(ip)}`, `login:${account}`];
  }

  private async run<T>(work: () => Promise<T>): Promise<T | null> {
    try {
      return await work();
    } catch (error) {
      this.logger.warn(
        `Login limit without Redis: ${(error as Error).message}`,
      );
      return null;
    }
  }
}
