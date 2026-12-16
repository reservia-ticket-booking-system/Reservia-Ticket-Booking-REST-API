import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import type { ExecutionContext } from '@nestjs/common';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.constants.js';
import { RedisThrottlerStorage } from './redis-throttler.storage.js';
import { IpBlockService } from './ip-block.service.js';
import { SecurityController } from './security.controller.js';
import { STRICT_RATE_LIMIT_KEY } from './strict-rate-limit.decorator.js';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [ConfigService, REDIS_CLIENT],
      useFactory: (config: ConfigService, redis: Redis) => ({
        storage: new RedisThrottlerStorage(redis),
        errorMessage: 'Too many requests, please try again later',
        throttlers: [
          {
            name: 'default',
            ttl: Number(config.get('RATE_LIMIT_TTL_SECONDS')) * 1000,
            limit: Number(config.get('RATE_LIMIT_MAX_REQUESTS')),
          },
          {
            // only routes marked with @StrictRateLimit()
            name: 'auth',
            ttl: Number(config.get('RATE_LIMIT_AUTH_TTL_SECONDS')) * 1000,
            limit: Number(config.get('RATE_LIMIT_AUTH_MAX_REQUESTS')),
            skipIf: (context: ExecutionContext) =>
              Reflect.getMetadata(
                STRICT_RATE_LIMIT_KEY,
                context.getHandler(),
              ) !== true,
          },
        ],
      }),
    }),
  ],
  controllers: [SecurityController],
  providers: [IpBlockService],
  exports: [IpBlockService],
})
export class SecurityModule {}
