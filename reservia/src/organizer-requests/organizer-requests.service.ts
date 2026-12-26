import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager, In, IsNull, LessThan } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import { EmailVerifications } from '../auth/entities/email-verifications.entity.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { PasswordResetService } from '../auth/password-reset.service.js';
import {
  CODE_RESEND_WAIT_MS,
  hashEmailCode,
  isSameHash,
  MAX_WRONG_CODES,
  newEmailCode,
} from '../common/email-code.js';
import { AuditAction } from '../common/enums/audit-action.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { RequestStatus } from '../common/enums/request-status.enum.js';
import { Role } from '../common/enums/role.enum.js';
import { MailService } from '../mail/mail.service.js';
import { Users } from '../users/entities/users.entity.js';
import { CreateOrganizerRequestDto } from './dtos/create-organizer-request.dto.js';
import {
  GetOrganizerRequestsQueryDto,
  SHOWN_STATUSES,
} from './dtos/get-organizer-requests-query.dto.js';
import { OrganizerRequests } from './entities/organizer-requests.entity.js';

const PASSWORD_LINK_DAYS = 7;
const DAY_MINUTES = 24 * 60;
const DAY_MS = DAY_MINUTES * 60_000;

@Injectable()
export class OrganizerRequestsService {
  private readonly codeMinutes: number;
  private readonly secret: string;

  constructor(
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
    private readonly mailService: MailService,
    private readonly passwordResets: PasswordResetService,
    config: ConfigService,
  ) {
    this.codeMinutes = Number(config.get('EMAIL_CODE_MINUTES') ?? 10);
    this.secret = config.getOrThrow<string>('JWT_SECRET');
  }

  async create(request: CreateOrganizerRequestDto): Promise<string> {
    await this.dataSource.manager.delete(OrganizerRequests, {
      status: RequestStatus.Unconfirmed,
      codeSentAt: LessThan(new Date(Date.now() - DAY_MS)),
    });
    const code = await this.dataSource.transaction(async (manager) => {
      await this.checkEmailFree(manager, request.email);
      await manager
        .createQueryBuilder()
        .insert()
        .into(OrganizerRequests)
        .values(request)
        .orIgnore()
        .execute();
      const open = await this.findOpen(manager, request.email);
      if (open?.status !== RequestStatus.Unconfirmed) {
        throw new ConflictException('This request is already waiting', {
          errorCode: ErrorCode.OrganizerRequestOpen,
        });
      }
      await manager.update(OrganizerRequests, open.id, request);
      return await this.newCode(manager, open);
    });
    this.sendCode(request, code);
    return 'A code has been sent to this email';
  }

  async resendCode(email: string): Promise<string> {
    const sent = await this.dataSource.transaction(async (manager) => {
      const open = await this.findOpen(manager, email);
      return open?.status === RequestStatus.Unconfirmed
        ? { open, code: await this.newCode(manager, open) }
        : null;
    });
    if (sent) {
      this.sendCode(sent.open, sent.code);
    }
    return 'If this email is waiting for a code, a new one has been sent';
  }

  async confirm(email: string, code: string): Promise<string> {
    const isConfirmed = await this.dataSource.transaction(async (manager) => {
      const open = await this.findOpen(manager, email);
      if (
        open?.status !== RequestStatus.Unconfirmed ||
        !open.codeHash ||
        !this.isCodeAlive(open)
      ) {
        return false;
      }
      if (!isSameHash(this.hash(open.id, code), open.codeHash)) {
        await manager.increment(
          OrganizerRequests,
          { id: open.id },
          'wrongCodes',
          1,
        );
        return false;
      }
      await manager.update(OrganizerRequests, open.id, {
        status: RequestStatus.Pending,
        codeHash: null,
        codeSentAt: null,
      });
      const admins = await manager.findBy(Users, {
        role: Role.Admin,
        isActive: true,
      });
      await this.mailService.sendOrganizerRequest(
        {
          admins: admins.map((admin) => admin.email),
          organizationName: open.organizationName,
          email: open.email,
          phoneNumber: open.phoneNumber,
          description: open.description,
        },
        manager,
      );
      return true;
    });
    if (!isConfirmed) {
      throw new BadRequestException('This code is wrong or expired', {
        errorCode: ErrorCode.WrongEmailCode,
      });
    }
    return 'The request is sent, the answer comes by mail';
  }

  async getAll(query: GetOrganizerRequestsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [requests, total] = await this.dataSource
      .getRepository(OrganizerRequests)
      .findAndCount({
        where: { status: query.status ?? In(SHOWN_STATUSES) },
        relations: { decidedBy: true },
        order: { id: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      });
    return {
      data: requests,
      meta: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async approve(
    id: number,
    admin: JwtPayload,
    context: AuditContext,
  ): Promise<string> {
    await this.dataSource.transaction(async (manager) => {
      const request = await this.decide(manager, id, admin, context);
      const account = await this.openAccount(manager, request);
      await this.auditService.writeLog(
        {
          userId: admin.id,
          action: AuditAction.Create,
          entityName: 'users',
          entityId: account.id,
          newValues: {
            name: account.name,
            email: account.email,
            role: account.role,
          },
          context: context,
        },
        manager,
      );
      await this.mailService.sendOrganizerAnswer(
        {
          to: request.email,
          organizationName: request.organizationName,
          passwordLink: await this.passwordResets.newLink(
            manager,
            account.id,
            PASSWORD_LINK_DAYS * DAY_MINUTES,
          ),
          days: PASSWORD_LINK_DAYS,
        },
        manager,
      );
    });
    return `Organizer request ${id} approved`;
  }

  async reject(
    id: number,
    reason: string,
    admin: JwtPayload,
    context: AuditContext,
  ): Promise<string> {
    await this.dataSource.transaction(async (manager) => {
      const request = await this.decide(manager, id, admin, context, reason);
      await this.mailService.sendOrganizerAnswer(
        {
          to: request.email,
          organizationName: request.organizationName,
          rejectReason: reason,
        },
        manager,
      );
    });
    return `Organizer request ${id} rejected`;
  }

  private async decide(
    manager: EntityManager,
    id: number,
    admin: JwtPayload,
    context: AuditContext,
    rejectReason?: string,
  ): Promise<OrganizerRequests> {
    const request = await manager.findOne(OrganizerRequests, {
      where: { id: id, status: In(SHOWN_STATUSES) },
      lock: { mode: 'pessimistic_write' },
    });
    if (!request) {
      throw new NotFoundException(`Organizer request with id ${id} not found`);
    }
    if (request.status !== RequestStatus.Pending) {
      throw new ConflictException('This request is already answered', {
        errorCode: ErrorCode.OrganizerRequestAnswered,
      });
    }

    const status = rejectReason
      ? RequestStatus.Rejected
      : RequestStatus.Approved;
    await manager.update(OrganizerRequests, id, {
      status: status,
      rejectReason: rejectReason ?? null,
      decidedBy: { id: admin.id },
      decidedAt: new Date(),
    });
    await this.auditService.writeLog(
      {
        userId: admin.id,
        action: rejectReason ? AuditAction.Reject : AuditAction.Confirm,
        entityName: 'organizer_requests',
        entityId: id,
        oldValues: { status: request.status },
        newValues: rejectReason
          ? { status: status, reason: rejectReason }
          : { status: status },
        context: context,
      },
      manager,
    );
    return request;
  }

  private async openAccount(
    manager: EntityManager,
    request: OrganizerRequests,
  ): Promise<Users> {
    const unused = await this.checkEmailFree(manager, request.email);
    if (unused) {
      await manager.delete(EmailVerifications, { user: { id: unused.id } });
    }
    return await manager.save(
      manager.create(Users, {
        ...(unused ? { id: unused.id } : {}),
        name: request.organizationName,
        email: request.email,
        phoneNumber: request.phoneNumber,
        role: Role.Organizer,
        passwordHash: null,
        emailVerifiedAt: new Date(),
      }),
    );
  }

  private async checkEmailFree(
    manager: EntityManager,
    email: string,
  ): Promise<Users | null> {
    const user = await manager.findOne(Users, {
      where: { email: email },
      lock: { mode: 'pessimistic_write' },
    });
    if (user && (user.emailVerifiedAt || !user.isActive)) {
      throw new ConflictException(`email ${email} already has an account`, {
        errorCode: ErrorCode.EmailTaken,
      });
    }
    return user;
  }

  private async findOpen(
    manager: EntityManager,
    email: string,
  ): Promise<OrganizerRequests | null> {
    return await manager
      .createQueryBuilder(OrganizerRequests, 'request')
      .addSelect([
        'request.codeHash',
        'request.codeSentAt',
        'request.wrongCodes',
      ])
      .where({ email: email, decidedAt: IsNull() })
      .setLock('pessimistic_write')
      .getOne();
  }

  private async newCode(
    manager: EntityManager,
    request: OrganizerRequests,
  ): Promise<string | null> {
    const age = Date.now() - (request.codeSentAt?.getTime() ?? 0);
    if (age < CODE_RESEND_WAIT_MS) {
      return null;
    }
    const code = newEmailCode();
    await manager.update(OrganizerRequests, request.id, {
      codeHash: this.hash(request.id, code),
      codeSentAt: new Date(),
      wrongCodes: 0,
    });
    return code;
  }

  private sendCode(
    to: { email: string; organizationName: string },
    code: string | null,
  ): void {
    if (!code) {
      return;
    }
    void this.mailService.sendEmailCode({
      to: to.email,
      name: to.organizationName,
      code: code,
      minutes: this.codeMinutes,
    });
  }

  private isCodeAlive({ codeSentAt, wrongCodes }: OrganizerRequests): boolean {
    return (
      wrongCodes < MAX_WRONG_CODES &&
      Date.now() - (codeSentAt?.getTime() ?? 0) < this.codeMinutes * 60_000
    );
  }

  private hash(id: number, code: string): string {
    return hashEmailCode(this.secret, `organizer-request-${id}`, code);
  }
}
