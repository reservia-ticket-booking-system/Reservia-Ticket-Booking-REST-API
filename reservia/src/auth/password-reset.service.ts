import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';
import { DataSource, IsNull, MoreThan } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { PasswordResets } from './entities/password-resets.entity.js';
import { Users } from '../users/entities/users.entity.js';
import { LoginAttemptsService } from './login-attempts.service.js';
import { UsersService } from '../users/users.service.js';
import { MailService } from '../mail/mail.service.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

const RESEND_WAIT_MS = 60_000;

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger('PasswordResetService');

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly loginAttempts: LoginAttemptsService,
  ) {}

  requestReset(email: string): string {
    this.createAndSend(email).catch((error: unknown) => {
      this.logger.error(
        `Could not create a password reset: ${(error as Error).message}`,
      );
    });
    return 'If this email is registered, a reset link has been sent';
  }

  async resetPassword(
    token: string,
    newPassword: string,
    ip: string,
  ): Promise<string> {
    const passwordHash = await this.usersService.hashPassword(newPassword);

    const email = await this.dataSource.transaction(async (manager) => {
      const reset = await manager.findOne(PasswordResets, {
        where: {
          tokenHash: this.hash(token),
          usedAt: IsNull(),
          expiresAt: MoreThan(new Date()),
        },
        lock: { mode: 'pessimistic_write' },
      });
      const owner = reset
        ? await manager.findOne(PasswordResets, {
            where: { id: reset.id },
            relations: { user: true },
          })
        : null;
      if (!owner || !owner.user.isActive) {
        throw new BadRequestException('This reset link is invalid or expired', {
          errorCode: ErrorCode.ResetLinkInvalid,
        });
      }

      const now = new Date();
      await manager.update(Users, owner.user.id, {
        passwordHash: passwordHash,
        passwordChangedAt: now,
        emailVerifiedAt: owner.user.emailVerifiedAt ?? now,
      });
      await manager.update(
        PasswordResets,
        { user: { id: owner.user.id }, usedAt: IsNull() },
        { usedAt: now },
      );
      return owner.user.email;
    });
    await this.loginAttempts.clear(email, ip);

    return 'Password reset successfully';
  }

  async newLink(
    manager: EntityManager,
    userId: number,
    minutes: number,
  ): Promise<string> {
    const token = randomBytes(32).toString('hex');
    await manager.delete(PasswordResets, { user: { id: userId } });
    await manager.save(
      manager.create(PasswordResets, {
        user: { id: userId },
        tokenHash: this.hash(token),
        expiresAt: new Date(Date.now() + minutes * 60_000),
      }),
    );
    const base = this.configService
      .get<string>('FRONTEND_URL', 'http://localhost:3001')
      .replace(/\/+$/, '');
    return `${base}/reset-password?token=${token}`;
  }

  private async createAndSend(email: string): Promise<void> {
    const minutes = Number(
      this.configService.get('PASSWORD_RESET_MINUTES') ?? 15,
    );

    const sent = await this.dataSource.transaction(async (manager) => {
      const found = await manager.findOne(Users, {
        where: { email: email, isActive: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!found) {
        return null;
      }
      const sentJustNow = await manager.exists(PasswordResets, {
        where: {
          user: { id: found.id },
          usedAt: IsNull(),
          createdAt: MoreThan(new Date(Date.now() - RESEND_WAIT_MS)),
        },
      });
      if (sentJustNow) {
        return null;
      }
      return {
        user: found,
        link: await this.newLink(manager, found.id, minutes),
      };
    });
    if (!sent) {
      return;
    }

    await this.mailService.sendPasswordReset({
      to: sent.user.email,
      name: sent.user.name,
      link: sent.link,
      minutes: minutes,
    });
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
