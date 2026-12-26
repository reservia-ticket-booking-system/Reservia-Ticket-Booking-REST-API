import {BadRequestException,ConflictException,ForbiddenException,Injectable,NotFoundException} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, MoreThan, Repository } from 'typeorm';
import { Seats } from './entities/seats.entity.js';
import { Resources } from '../resources/entities/resources.entity.js';
import { CreateSeatDto } from './dtos/create-seat.dto.js';
import { ReplaceSeatDto } from './dtos/replace-seat.dto.js';
import { UpdateSeatDto } from './dtos/update-seat.dto.js';
import { UpdateSeatsDto } from './dtos/update-seats.dto.js';
import { SeatQueryDto } from './dtos/seat-query.dto.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { Role } from '../common/enums/role.enum.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import { SeatStatus } from '../common/enums/seat-status.enum.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { Tickets } from '../tickets/entities/tickets.entity.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { MAX_SEATS } from './seat-rows.js';

@Injectable()
export class SeatsService {
  constructor(
    @InjectRepository(Seats)
    private readonly seatsRepo: Repository<Seats>,
    private readonly dataSource: DataSource,
  ) {}

  async createSeat(seat: CreateSeatDto, user: JwtPayload): Promise<Seats> {
    await this.checkResourceOwner(seat.resourceId, user);

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const resource = await queryRunner.manager.findOne(Resources, {
        where: { id: seat.resourceId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!resource) {
        throw new NotFoundException(`Resource with id ${seat.resourceId} not found`,);
      }
      if (resource.capacity >= MAX_SEATS) {
        throw new ConflictException(
          `A resource can have at most ${MAX_SEATS} seats`,
          { errorCode: ErrorCode.ResourceFull },
        );
      }

      const seatNumber = `${seat.rowLetter}${seat.columnNumber}`;
      const exists = await queryRunner.manager.findOneBy(Seats, {
        resource: { id: resource.id },
        seatNumber: seatNumber,
      });
      if (exists) {
        throw new ConflictException(
          `Seat ${seatNumber} already exists in resource ${resource.id}`,
          { errorCode: ErrorCode.SeatExists },
        );
      }

      const seatEntity = queryRunner.manager.create(Seats, {
        resource: resource,
        seatNumber: seatNumber,
        rowLetter: seat.rowLetter,
        columnNumber: seat.columnNumber,
        status: seat.status,
        isAccessible: seat.isAccessible,
      });
      const savedSeat = await queryRunner.manager.save(seatEntity);
      await queryRunner.manager.update(Resources, resource.id, {
        capacity: resource.capacity + 1,
      });

      await queryRunner.commitTransaction();
      return savedSeat;
    } 
    catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getAllSeats(query: SeatQueryDto): Promise<{
    data: Seats[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const where: FindOptionsWhere<Seats> = {};
    if (query.resourceId) {where.resource = { id: query.resourceId };}
    if (query.status) {where.status = query.status;}

    const [seats, total] = await this.seatsRepo.findAndCount({
      where: where,
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: seats,
      meta: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getSeatById(id: number): Promise<Seats> {
    const seat = await this.seatsRepo.findOne({
      where: { id: id },
      relations: { resource: true },
    });
    if (!seat || !seat.resource) {
      throw new NotFoundException(`Seat with id ${id} not found`);
    }
    return seat;
  }

  async replaceSeat(id: number,seat: ReplaceSeatDto,user: JwtPayload,): Promise<string> {
    const oldSeat = await this.getOwnedSeat(id, user);
    const seatNumber = `${seat.rowLetter}${seat.columnNumber}`;
    await this.checkRenumber(oldSeat, seatNumber);
    await this.checkDuplicate(oldSeat.resource.id, seatNumber, id);

    await this.saveSeat(id, seat, seatNumber);
    return `Seat updated with id ${id}`;
  }

  async updateSeat(id: number,seat: UpdateSeatDto,user: JwtPayload,): Promise<string> {
    if (Object.keys(seat).length === 0) {
      throw new BadRequestException('Nothing to update', {
        errorCode: ErrorCode.NothingToChange,
      });
    }
    const oldSeat = await this.getOwnedSeat(id, user);
    const seatNumber = `${seat.rowLetter ?? oldSeat.rowLetter}${
      seat.columnNumber ?? oldSeat.columnNumber
    }`;
    await this.checkRenumber(oldSeat, seatNumber);
    await this.checkDuplicate(oldSeat.resource.id, seatNumber, id);

    await this.saveSeat(id, seat, seatNumber);
    return `Seat updated with id ${id}`;
  }

  async updateSeats(
    { resourceId, seatIds, ...changes }: UpdateSeatsDto,
    user: JwtPayload,
  ): Promise<string> {
    if (changes.status === undefined && changes.isAccessible === undefined) {
      throw new BadRequestException('Nothing to update', {
        errorCode: ErrorCode.NothingToChange,
      });
    }
    await this.checkResourceOwner(resourceId, user);

    await this.dataSource.transaction(async (manager) => {
      const seats = await manager
        .createQueryBuilder(Seats, 'seat')
        .where('seat.id = ANY(:seatIds)', { seatIds })
        .andWhere('seat.resource_id = :resourceId', { resourceId })
        .orderBy('seat.id', 'ASC')
        .setLock('pessimistic_write')
        .getMany();
      if (seats.length !== seatIds.length) {
        const found = new Set(seats.map((seat) => seat.id));
        const missing = seatIds.find((id) => !found.has(id));
        throw new NotFoundException(
          `Seat with id ${missing} not found in resource ${resourceId}`,
        );
      }

      if (changes.status === SeatStatus.Blocked) {
        const newlyBlocked = seats
          .filter((seat) => seat.status !== SeatStatus.Blocked)
          .map((seat) => seat.id);
        const held = await manager
          .createQueryBuilder(SeatHolds, 'hold')
          .innerJoinAndSelect('hold.seat', 'seat')
          .where('seat.id = ANY(:newlyBlocked)', { newlyBlocked })
          .andWhere('hold.status = :status', { status: HoldStatus.Active })
          .andWhere('hold.expires_at > now()')
          .orderBy('seat.id', 'ASC')
          .getMany();
        if (held.length > 0) {
          const names = held.slice(0, 5).map((hold) => hold.seat.seatNumber);
          throw new ConflictException(
            `${held.length} of these seats are held by customers and cannot be blocked now: ${names.join(', ')}`,
            { errorCode: ErrorCode.SeatHeld },
          );
        }
      }

      await manager
        .createQueryBuilder()
        .update(Seats)
        .set(changes)
        .where('id = ANY(:seatIds)', { seatIds })
        .execute();
    });
    return `${seatIds.length} seats updated in resource ${resourceId}`;
  }

  async deleteSeat(id: number, user: JwtPayload): Promise<string> {
    const seat = await this.getOwnedSeat(id, user);

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const resource = await queryRunner.manager.findOne(Resources, {
        where: { id: seat.resource.id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!resource) {
        throw new NotFoundException(
          `Resource with id ${seat.resource.id} not found`,
        );
      }
      const timesHeld = await queryRunner.manager.count(SeatHolds, {
        where: { seat: { id: id } },
      });
      if (timesHeld > 0) {
        throw new ConflictException(
          `Seat ${seat.seatNumber} was held before and cannot be deleted; set its status to blocked instead`,
          { errorCode: ErrorCode.SeatInUse },
        );
      }
      const timesSold = await queryRunner.manager.count(Tickets, {
        where: { seat: { id: id } },
      });
      if (timesSold > 0) {
        throw new ConflictException(
          `Seat ${seat.seatNumber} was sold before and cannot be deleted; set its status to blocked instead`,
          { errorCode: ErrorCode.SeatInUse },
        );
      }

      if (resource.capacity <= 1) {
        throw new ConflictException('A resource must keep at least one seat', {
          errorCode: ErrorCode.LastSeat,
        });
      }

      const { affected } = await queryRunner.manager.delete(Seats, id);
      if (!affected) {
        throw new NotFoundException(`Seat with id ${id} not found`);
      }
      await queryRunner.manager.update(Resources, resource.id, {
        capacity: resource.capacity - 1,
      });

      await queryRunner.commitTransaction();
      return `Seat deleted with id ${id}`;
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async checkResourceOwner(resourceId: number,user: JwtPayload,): Promise<void> {
    const resource = await this.dataSource.getRepository(Resources).findOne({
      where: { id: resourceId },
      relations: { organizer: true },
    });
    if (!resource) {
      throw new NotFoundException(`Resource with id ${resourceId} not found`);
    }
    if (user.role !== Role.Admin && resource.organizer.id !== user.id) {
      throw new ForbiddenException(
        'You can only change seats of your own resources',
        { errorCode: ErrorCode.NotYours },
      );
    }
  }

  private async getOwnedSeat(id: number, user: JwtPayload): Promise<Seats> {
    const seat = await this.getSeatById(id);
    await this.checkResourceOwner(seat.resource.id, user);
    return seat;
  }

  private async saveSeat(
    id: number,
    changes: Partial<Seats>,
    seatNumber: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const seat = await manager.findOne(Seats, {
        where: { id: id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!seat) {
        throw new NotFoundException(`Seat with id ${id} not found`);
      }
      if (
        changes.status === SeatStatus.Blocked &&
        seat.status !== SeatStatus.Blocked
      ) {
        const isHeld = await manager.existsBy(SeatHolds, {
          seat: { id: id },
          status: HoldStatus.Active,
          expiresAt: MoreThan(new Date()),
        });
        if (isHeld) {
          throw new ConflictException(
            `Seat ${seat.seatNumber} is held by a customer and cannot be blocked now`,
            { errorCode: ErrorCode.SeatHeld },
          );
        }
      }
      await manager.save(manager.merge(Seats, seat, changes, { seatNumber }));
    });
  }

  private async checkRenumber(seat: Seats, seatNumber: string): Promise<void> {
    if (seat.seatNumber === seatNumber) {
      return;
    }
    const timesHeld = await this.dataSource.getRepository(SeatHolds).count({
      where: { seat: { id: seat.id } },
    });
    const timesSold = await this.dataSource.getRepository(Tickets).count({
      where: { seat: { id: seat.id } },
    });
    if (timesHeld > 0 || timesSold > 0) {
      throw new ConflictException(
        `Seat ${seat.seatNumber} was held or sold before; its number cannot change`,
        { errorCode: ErrorCode.SeatInUse },
      );
    }
  }

  private async checkDuplicate(resourceId: number,seatNumber: string,id?: number,): Promise<void> {
    const exists = await this.seatsRepo.findOneBy({
      resource: { id: resourceId },
      seatNumber: seatNumber,
    });
    if (exists && exists.id !== id) {
      throw new ConflictException(
        `Seat ${seatNumber} already exists in resource ${resourceId}`,
        { errorCode: ErrorCode.SeatExists },
      );
    }
  }
}
