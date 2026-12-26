import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { EmailVerifications } from './entities/email-verifications.entity.js';
import { RegisterDto } from './dtos/register.dto.js';
import { Users } from '../users/entities/users.entity.js';
import { UsersService } from '../users/users.service.js';
import { MailService } from '../mail/mail.service.js';
import { Role } from '../common/enums/role.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

const RESEND_WAIT_MS = 60_000;
const MAX_WRONG_ATTEMPTS = 5;

@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger('EmailVerificationService');
  private readonly minutes: number;
  private readonly secret: string;

  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    config: ConfigService,
  ) {
    this.minutes = Number(config.get('EMAIL_CODE_MINUTES') ?? 10);
    this.secret = config.getOrThrow<string>('JWT_SECRET');
  }

  async register(details: RegisterDto): Promise<Users> {
    const passwordHash = await this.usersService.hashPassword(details.password);
    const { userId, code } = await this.dataSource
      .transaction(async (manager) => {
        const existing = await manager.findOne(Users, {
          where: { email: details.email },
          lock: { mode: 'pessimistic_write' },
        });
        if (existing && !(await this.canBeReplaced(manager, existing))) {
          throw new ConflictException(
            `email ${details.email} is already registered`,
            { errorCode: ErrorCode.EmailTaken },
          );
        }
        const saved = await manager.save(
          manager.create(Users, {
            ...(existing ? { id: existing.id } : {}),
            name: details.name,
            email: details.email,
            phoneNumber: details.phoneNumber ?? null,
            role: Role.Customer,
            passwordHash: passwordHash,
          }),
        );
        return {
          userId: saved.id,
          code: await this.newCode(manager, saved.id),
        };
      })
      .catch((error: { code?: string }) => {
        if (error.code === '23505') {
          throw new ConflictException(
            `email ${details.email} is already registered`,
            { errorCode: ErrorCode.EmailTaken },
          );
        }
        throw error;
      });

    void this.mailService.sendEmailCode({
      to: details.email,
      name: details.name,
      code: code,
      minutes: this.minutes,
    });
    return await this.usersService.getUserById(userId);
  }

  resend(email: string): string {
    this.createAndSend(email).catch((error: unknown) => {
      this.logger.error(
        `Could not create an email code: ${(error as Error).message}`,
      );
    });
    return 'If this email is waiting for verification, a new code has been sent';
  }

  async verify(email: string, code: string): Promise<Users> {
    const user = await this.dataSource.transaction(async (manager) => {
      const found = await manager.findOne(Users, {
        where: { email: email },
        lock: { mode: 'pessimistic_write' },
      });
      if (!found || found.emailVerifiedAt || !found.isActive) {
        return null;
      }
      const verification = await manager.findOne(EmailVerifications, {
        where: { user: { id: found.id } },
      });
      if (
        !verification ||
        verification.expiresAt <= new Date() ||
        verification.wrongAttempts >= MAX_WRONG_ATTEMPTS
      ) {
        return null;
      }
      const given = Buffer.from(this.hash(found.id, code));
      if (!timingSafeEqual(given, Buffer.from(verification.codeHash))) {
        await manager.increment(
          EmailVerifications,
          { id: verification.id },
          'wrongAttempts',
          1,
        );
        return null;
      }
      await manager.update(Users, found.id, { emailVerifiedAt: new Date() });
      await manager.delete(EmailVerifications, verification.id);
      await this.mailService.sendWelcome(found.email, found.name, manager);
      return found;
    });
    if (!user) {
      throw new BadRequestException('This code is wrong or expired', {
        errorCode: ErrorCode.WrongEmailCode,
      });
    }

    return user;
  }

  private async createAndSend(email: string): Promise<void> {
    const sent = await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(Users, {
        where: { email: email, isActive: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!user || user.emailVerifiedAt) {
        return null;
      }
      const last = await manager.findOne(EmailVerifications, {
        where: { user: { id: user.id } },
      });
      if (last && Date.now() - last.createdAt.getTime() < RESEND_WAIT_MS) {
        return null;
      }
      return { user: user, code: await this.newCode(manager, user.id) };
    });
    if (!sent) {
      return;
    }
    await this.mailService.sendEmailCode({
      to: sent.user.email,
      name: sent.user.name,
      code: sent.code,
      minutes: this.minutes,
    });
  }

  private async canBeReplaced(
    manager: EntityManager,
    user: Users,
  ): Promise<boolean> {
    if (user.emailVerifiedAt || !user.isActive) {
      return false;
    }
    const last = await manager.findOne(EmailVerifications, {
      where: { user: { id: user.id } },
    });
    return !last || last.expiresAt <= new Date();
  }

  private async newCode(
    manager: EntityManager,
    userId: number,
  ): Promise<string> {
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    await manager.delete(EmailVerifications, { user: { id: userId } });
    await manager.save(
      manager.create(EmailVerifications, {
        user: { id: userId },
        codeHash: this.hash(userId, code),
        expiresAt: new Date(Date.now() + this.minutes * 60_000),
      }),
    );
    return code;
  }

  private hash(userId: number, code: string): string {
    return createHmac('sha256', this.secret)
      .update(`${userId}:${code}`)
      .digest('hex');
  }
}
