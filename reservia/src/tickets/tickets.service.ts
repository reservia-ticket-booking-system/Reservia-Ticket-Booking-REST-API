import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FindOptionsWhere,
  LessThanOrEqual,
  MoreThan,
  Repository,
} from 'typeorm';
import type { Bookings } from '../bookings/entities/bookings.entity.js';
import { Tickets } from './entities/tickets.entity.js';
import { STEP_SECONDS, TicketCode } from './ticket-code.service.js';
import { ScanTicketDto } from './dtos/scan-ticket.dto.js';
import { TicketQueryDto } from './dtos/ticket-query.dto.js';
import { ResourceTime } from '../common/enums/resource-time.enum.js';
import { TicketStatus } from '../common/enums/ticket-status.enum.js';
import { AuditAction } from '../common/enums/audit-action.enum.js';
import { Role } from '../common/enums/role.enum.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Tickets)
    private readonly ticketsRepo: Repository<Tickets>,
    private readonly auditService: AuditService,
    private readonly ticketCode: TicketCode,
    private readonly configService: ConfigService,
  ) {}

  async getMyTickets(
    query: TicketQueryDto,
    user: JwtPayload,
  ): Promise<{
    data: Tickets[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const booking: FindOptionsWhere<Bookings> = { user: { id: user.id } };
    if (query.time) {
      const now = new Date();
      booking.resource = {
        endsAt:
          query.time === ResourceTime.Past ? LessThanOrEqual(now) : MoreThan(now),
      };
    }
    const where: FindOptionsWhere<Tickets> = { booking: booking };
    if (query.status) {
      where.status = query.status;
    }

    const [data, total] = await this.ticketsRepo.findAndCount({
      where: where,
      relations: { seat: true, booking: { resource: { location: true } } },
      withDeleted: true,
      order: { id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getTicketByNumber(
    ticketNumber: string,
    user: JwtPayload,
  ): Promise<Tickets> {
    const ticket = await this.ticketsRepo.findOne({
      where: { ticketNumber: ticketNumber.toUpperCase() },
      relations: {
        seat: true,
        booking: {
          user: true,
          resource: { organizer: true, location: true },
        },
      },
      withDeleted: true,
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketNumber} not found`);
    }

    const isOwner = ticket.booking.user.id === user.id;
    const isOrganizer = ticket.booking.resource.organizer.id === user.id;
    if (
      user.role !== Role.Admin &&
      !(user.role === Role.Customer && isOwner) &&
      !(user.role === Role.Organizer && isOrganizer)
    ) {
      throw new ForbiddenException('You can only view your own tickets', {
        errorCode: ErrorCode.NotYours,
      });
    }
    return ticket;
  }

  async useTicket(
    id: number,
    user: JwtPayload,
    context: AuditContext,
  ): Promise<string> {
    const ticket = await this.ticketsRepo.findOne({
      where: { id: id },
      relations: { booking: { resource: { organizer: true } } },
      withDeleted: true,
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket with id ${id} not found`);
    }
    if (
      user.role !== Role.Admin &&
      ticket.booking.resource.organizer.id !== user.id
    ) {
      throw new ForbiddenException(
        'You can only check in tickets for your own resources',
        { errorCode: ErrorCode.NotYours },
      );
    }

    if (!(await this.checkIn(ticket, 'by hand', user, context))) {
      const current = await this.ticketsRepo.findOneBy({ id: id });
      const status = current?.status ?? ticket.status;
      throw new ConflictException(
        `Ticket ${ticket.ticketNumber} is ${status} and cannot be checked in`,
        { errorCode: this.reasonOf(status) },
      );
    }
    return `Ticket ${ticket.ticketNumber} checked in`;
  }

  async getCodeKey(id: number, user: JwtPayload) {
    const ticket = await this.ticketsRepo.findOne({
      where: { id: id },
      relations: { booking: { user: true, resource: true } },
      withDeleted: true,
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket with id ${id} not found`);
    }
    if (ticket.booking.user.id !== user.id) {
      throw new ForbiddenException('You can only view your own tickets', {
        errorCode: ErrorCode.NotYours,
      });
    }
    if (ticket.status !== TicketStatus.Issued) {
      throw new ConflictException(
        `Ticket ${ticket.ticketNumber} is ${ticket.status} and has no code`,
        { errorCode: ErrorCode.TicketNotValid },
      );
    }
    if (new Date(ticket.booking.resource.endsAt) <= new Date()) {
      throw new ConflictException('This event is over', {
        errorCode: ErrorCode.EventOver,
      });
    }
    return {
      ticketNumber: ticket.ticketNumber,
      key: this.ticketCode.keyOf(ticket.ticketNumber),
      stepSeconds: STEP_SECONDS,
      serverTime: Date.now(),
    };
  }

  async scanTicket(
    scan: ScanTicketDto,
    user: JwtPayload,
    context: AuditContext,
  ) {
    const ticketNumber = this.ticketCode.read(scan.code);
    const ticket = await this.ticketsRepo.findOne({
      where: { ticketNumber: ticketNumber },
      relations: {
        seat: true,
        booking: { user: true, resource: { organizer: true } },
      },
      withDeleted: true,
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketNumber} not found`);
    }
    const event = ticket.booking.resource;
    if (user.role !== Role.Admin && event.organizer.id !== user.id) {
      throw new ForbiddenException(
        'You can only check in tickets for your own resources',
        { errorCode: ErrorCode.NotYours },
      );
    }
    if (event.id !== scan.resourceId) {
      throw new ConflictException(`This ticket is for ${event.name}`, {
        errorCode: ErrorCode.WrongEvent,
      });
    }
    const usedAt = await this.checkIn(ticket, 'code', user, context);
    if (!usedAt) {
      const current = await this.ticketsRepo.findOneByOrFail({ id: ticket.id });
      throw new ConflictException(
        current.usedAt
          ? `This ticket was already used at ${this.timeOf(current.usedAt)}`
          : `This ticket is ${current.status}`,
        { errorCode: this.reasonOf(current.status) },
      );
    }
    return {
      ticketNumber: ticketNumber,
      seatNumber: ticket.seat.seatNumber,
      customerName: ticket.booking.user.name,
      usedAt: usedAt,
    };
  }

  private reasonOf(status: TicketStatus): ErrorCode {
    return status === TicketStatus.Used
      ? ErrorCode.TicketUsed
      : ErrorCode.TicketCancelled;
  }

  private async checkIn(
    ticket: Tickets,
    method: 'code' | 'by hand',
    user: JwtPayload,
    context: AuditContext,
  ): Promise<Date | null> {
    const usedAt = new Date();
    const opensAt = this.checkInOpensAt(ticket.booking.resource.startsAt);
    if (ticket.status === TicketStatus.Issued && usedAt < opensAt) {
      throw new ConflictException(
        `Check-in for this event opens at ${this.timeOf(opensAt)}`,
        { errorCode: ErrorCode.CheckInNotOpen },
      );
    }
    const result = await this.ticketsRepo
      .createQueryBuilder()
      .update(Tickets)
      .set({ status: TicketStatus.Used, usedAt: usedAt })
      .where('id = :id', { id: ticket.id })
      .andWhere('status = :status', { status: TicketStatus.Issued })
      .execute();
    if (!result.affected) {
      return null;
    }
    await this.auditService.writeLog({
      userId: user.id,
      action: AuditAction.CheckIn,
      entityName: 'tickets',
      entityId: ticket.id,
      oldValues: { status: TicketStatus.Issued, usedAt: null },
      newValues: { status: TicketStatus.Used, usedAt: usedAt, method: method },
      context: context,
    });
    return usedAt;
  }

  private checkInOpensAt(startsAt: Date): Date {
    const hours = Number(this.configService.get('CHECK_IN_OPENS_HOURS') ?? 6);
    return new Date(new Date(startsAt).getTime() - hours * 3_600_000);
  }

  private timeOf(date: Date): string {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: this.configService.get<string>('APP_TIMEZONE', 'Asia/Dhaka'),
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
}
