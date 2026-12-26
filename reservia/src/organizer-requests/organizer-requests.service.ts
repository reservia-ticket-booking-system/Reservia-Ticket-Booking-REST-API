import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, MoreThan } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import { Sessions } from '../auth/entities/sessions.entity.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { Bookings } from '../bookings/entities/bookings.entity.js';
import { AuditAction } from '../common/enums/audit-action.enum.js';
import { BookingStatus } from '../common/enums/booking-status.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import { RequestStatus } from '../common/enums/request-status.enum.js';
import { Role } from '../common/enums/role.enum.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { MailService } from '../mail/mail.service.js';
import { Users } from '../users/entities/users.entity.js';
import { CreateOrganizerRequestDto } from './dtos/create-organizer-request.dto.js';
import { GetOrganizerRequestsQueryDto } from './dtos/get-organizer-requests-query.dto.js';
import { OrganizerRequests } from './entities/organizer-requests.entity.js';

@Injectable()
export class OrganizerRequestsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
    private readonly mailService: MailService,
  ) {}

  async create(
    request: CreateOrganizerRequestDto,
    userId: number,
  ): Promise<OrganizerRequests> {
    return await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOneOrFail(Users, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      if ((user.role as Role) !== Role.Customer) {
        throw new ForbiddenException('Only a customer can apply');
      }
      const isWaiting = await manager.existsBy(OrganizerRequests, {
        user: { id: userId },
        status: RequestStatus.Pending,
      });
      if (isWaiting) {
        throw new ConflictException('Your request is already waiting', {
          errorCode: ErrorCode.OrganizerRequestOpen,
        });
      }
      await this.checkNoComingBooking(manager, userId);

      const { id } = await manager.save(
        manager.create(OrganizerRequests, { ...request, user: { id: userId } }),
      );
      const admins = await manager.findBy(Users, {
        role: Role.Admin,
        isActive: true,
      });
      await this.mailService.sendOrganizerRequest(
        {
          admins: admins.map((admin) => admin.email),
          name: user.name,
          email: user.email,
          ...request,
        },
        manager,
      );
      return await manager.findOneByOrFail(OrganizerRequests, { id: id });
    });
  }

  async getNewestOf(userId: number): Promise<OrganizerRequests | null> {
    return await this.dataSource.getRepository(OrganizerRequests).findOne({
      where: { user: { id: userId } },
      order: { id: 'DESC' },
    });
  }

  async getAll(query: GetOrganizerRequestsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [requests, total] = await this.dataSource
      .getRepository(OrganizerRequests)
      .findAndCount({
        where: query.status ? { status: query.status } : {},
        relations: { user: true, decidedBy: true },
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
      const { user, organizationName } = await this.decide(
        manager,
        id,
        admin,
        context,
      );
      if ((user.role as Role) === Role.Customer) {
        await this.checkNoComingBooking(manager, user.id);
        await manager.update(Users, user.id, { role: Role.Organizer });
        await manager.delete(Sessions, { user: { id: user.id } });
        await this.auditService.writeLog(
          {
            userId: admin.id,
            action: AuditAction.Update,
            entityName: 'users',
            entityId: user.id,
            oldValues: { role: user.role },
            newValues: { role: Role.Organizer },
            context: context,
          },
          manager,
        );
      }
      await this.mailService.sendOrganizerAnswer(
        { to: user.email, name: user.name, organizationName },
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
      const { user, organizationName } = await this.decide(
        manager,
        id,
        admin,
        context,
        reason,
      );
      await this.mailService.sendOrganizerAnswer(
        {
          to: user.email,
          name: user.name,
          organizationName,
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
    const request = await manager
      .createQueryBuilder(OrganizerRequests, 'request')
      .innerJoinAndSelect('request.user', 'user')
      .where('request.id = :id', { id: id })
      .setLock('pessimistic_write')
      .getOne();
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

  private async checkNoComingBooking(
    manager: EntityManager,
    userId: number,
  ): Promise<void> {
    const now = new Date();
    const resource = { endsAt: MoreThan(now) };
    const user = { id: userId };
    const isBooked = await manager.exists(Bookings, {
      where: [
        { user, resource, status: BookingStatus.Confirmed },
        { user, resource, status: BookingStatus.Review },
      ],
    });
    const isBooking =
      isBooked ||
      (await manager.existsBy(SeatHolds, {
        user,
        status: HoldStatus.Active,
        expiresAt: MoreThan(now),
      }));
    if (isBooking) {
      throw new ConflictException(
        'There is a booking for a coming event, and tickets need a customer account',
        { errorCode: ErrorCode.HasComingBookings },
      );
    }
  }
}
