import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.constants.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

export type ChatPerson = { key: string; isVisitor: boolean };

const TWO_DAYS_SECONDS = 172_800;

@Injectable()
export class ChatLimit {
  private readonly logger = new Logger('ChatLimit');
  private readonly mostPerDay: number;
  private readonly mostPerPerson: number;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    config: ConfigService,
  ) {
    this.mostPerDay = Number(config.getOrThrow('CHAT_DAILY_LIMIT'));
    this.mostPerPerson = Number(
      config.getOrThrow('CHAT_DAILY_LIMIT_PER_PERSON'),
    );
  }

  async take(person: ChatPerson): Promise<number> {
    const own = await this.count(person.key);
    if (own > this.mostPerPerson) {
      throw new HttpException(
        'You have asked enough for today, please come back tomorrow',
        HttpStatus.TOO_MANY_REQUESTS,
        { errorCode: ErrorCode.ChatLimit },
      );
    }
    const all = await this.count('all');
    const most = person.isVisitor
      ? Math.ceil(this.mostPerDay / 2)
      : this.mostPerDay;
    if (all > most) {
      await this.giveBack('all');
      throw new ServiceUnavailableException(
        'The assistant has no questions left for today',
        { errorCode: ErrorCode.ChatUsedUp },
      );
    }
    return this.mostPerPerson - own;
  }

  private async giveBack(name: string): Promise<void> {
    await this.redis.decr(this.keyOf(name)).catch((error: Error) => {
      this.logger.warn(`Cannot give back: ${error.message}`);
    });
  }

  private keyOf(name: string): string {
    return `chat:${new Date().toISOString().slice(0, 10)}:${name}`;
  }

  private async count(name: string): Promise<number> {
    const key = this.keyOf(name);
    try {
      const count = await this.redis.incr(key);
      if (count === 1) {
        await this.redis.expire(key, TWO_DAYS_SECONDS);
      }
      return count;
    } catch (error) {
      this.logger.warn(`Cannot count: ${(error as Error).message}`);
      throw new ServiceUnavailableException(
        'The assistant is busy, please try again in a minute',
        { errorCode: ErrorCode.ChatBusy },
      );
    }
  }
}
