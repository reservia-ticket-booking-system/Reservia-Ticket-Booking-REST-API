import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { DataSource, LessThanOrEqual } from 'typeorm';
import { Sessions } from './entities/sessions.entity.js';
import { Users } from '../users/entities/users.entity.js';
import { Role } from '../common/enums/role.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

export type LoginTokens = {
  accessToken: string;
  refreshToken: string | null;
  maxAge: number;
};

const DAY_MS = 86_400_000;
const REPEAT_MS = 30_000;
const TOKEN_PATTERN =
  /^([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\.[\w-]{43}$/;

@Injectable()
export class SessionsService {
  private readonly logger = new Logger('SessionsService');

  constructor(
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async open(user: Users): Promise<LoginTokens> {
    const now = new Date();
    const id = randomUUID();
    const refreshToken = this.newRefreshToken(id);
    const maxAge = this.maxAge(user);
    const sessions = this.dataSource.getRepository(Sessions);

    await sessions.delete({
      user: { id: user.id },
      expiresAt: LessThanOrEqual(now),
    });
    await sessions.insert({
      id: id,
      user: { id: user.id },
      tokenHash: this.hash(refreshToken),
      refreshedAt: now,
      expiresAt: new Date(now.getTime() + maxAge),
      createdAt: now,
    });
    return {
      accessToken: await this.newAccessToken(user, id),
      refreshToken: refreshToken,
      maxAge: maxAge,
    };
  }

  async refresh(refreshToken: string | undefined): Promise<LoginTokens> {
    const id = this.sessionIdOf(refreshToken);
    const tokens =
      id && refreshToken ? await this.exchange(id, refreshToken) : null;
    if (!tokens) {
      throw new UnauthorizedException('Please log in again', {
        errorCode: ErrorCode.SessionEnded,
      });
    }
    return tokens;
  }

  async getUser(sessionId: unknown, userId: number): Promise<Users> {
    const session =
      typeof sessionId === 'string'
        ? await this.dataSource
            .getRepository(Sessions)
            .createQueryBuilder('session')
            .innerJoinAndSelect('session.user', 'user')
            .addSelect('user.passwordChangedAt')
            .where('session.id = :sessionId', { sessionId: sessionId })
            .andWhere('user.id = :userId', { userId: userId })
            .getOne()
        : null;
    if (!session || session.expiresAt <= new Date()) {
      throw new UnauthorizedException('Please log in again', {
        errorCode: ErrorCode.SessionEnded,
      });
    }
    if (!session.user.isActive) {
      throw new UnauthorizedException('This account is deactivated', {
        errorCode: ErrorCode.AccountDisabled,
      });
    }
    if (this.isOlderThanPassword(session, session.user)) {
      throw new UnauthorizedException(
        'The password was changed, please log in again',
        { errorCode: ErrorCode.SessionEnded },
      );
    }
    return session.user;
  }

  async end(sessionId: string): Promise<void> {
    await this.dataSource.getRepository(Sessions).delete(sessionId);
  }

  async endByToken(refreshToken: string | undefined): Promise<void> {
    const id = this.sessionIdOf(refreshToken);
    if (!id || !refreshToken) {
      return;
    }
    const hash = this.hash(refreshToken);
    await this.dataSource.getRepository(Sessions).delete([
      { id: id, tokenHash: hash },
      { id: id, previousTokenHash: hash },
    ]);
  }

  async endAll(userId: number): Promise<void> {
    await this.dataSource
      .getRepository(Sessions)
      .delete({ user: { id: userId } });
  }

  private async exchange(
    id: string,
    refreshToken: string,
  ): Promise<LoginTokens | null> {
    return await this.dataSource.transaction(async (manager) => {
      const session = await manager.findOne(Sessions, {
        where: { id: id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!session) {
        return null;
      }
      const user = await manager
        .createQueryBuilder(Users, 'user')
        .addSelect('user.passwordChangedAt')
        .innerJoin(Sessions, 'session', 'session.user_id = user.id')
        .where('session.id = :id', { id: id })
        .getOne();

      const now = new Date();
      const hash = this.hash(refreshToken);
      const isCurrent = hash === session.tokenHash;
      const isRepeat =
        hash === session.previousTokenHash &&
        now.getTime() - session.refreshedAt.getTime() <= REPEAT_MS;
      if (
        !user?.isActive ||
        session.expiresAt <= now ||
        this.isOlderThanPassword(session, user) ||
        (!isCurrent && !isRepeat)
      ) {
        if (user && !isCurrent && !isRepeat) {
          this.logger.warn(
            `An old login token of user ${user.id} was used again, that login is closed`,
          );
        }
        await manager.delete(Sessions, id);
        return null;
      }

      const accessToken = await this.newAccessToken(user, id);
      const maxAge = this.maxAge(user);
      if (isRepeat) {
        return { accessToken: accessToken, refreshToken: null, maxAge: maxAge };
      }
      const nextToken = this.newRefreshToken(id);
      await manager.update(Sessions, id, {
        tokenHash: this.hash(nextToken),
        previousTokenHash: session.tokenHash,
        refreshedAt: now,
        expiresAt: new Date(now.getTime() + maxAge),
      });
      return {
        accessToken: accessToken,
        refreshToken: nextToken,
        maxAge: maxAge,
      };
    });
  }

  private async newAccessToken(user: Users, sessionId: string) {
    return await this.jwtService.signAsync({
      id: user.id,
      email: user.email,
      role: user.role,
      sessionId: sessionId,
    });
  }

  private isOlderThanPassword(session: Sessions, user: Users): boolean {
    return (
      !!user.passwordChangedAt && session.createdAt < user.passwordChangedAt
    );
  }

  private maxAge(user: Users): number {
    const days =
      (user.role as Role) === Role.Admin
        ? this.configService.get<number>('ADMIN_SESSION_DAYS', 1)
        : this.configService.get<number>('SESSION_DAYS', 7);
    return Number(days) * DAY_MS;
  }

  private sessionIdOf(refreshToken: string | undefined): string | null {
    return TOKEN_PATTERN.exec(refreshToken ?? '')?.[1] ?? null;
  }

  private newRefreshToken(sessionId: string): string {
    return `${sessionId}.${randomBytes(32).toString('base64url')}`;
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
