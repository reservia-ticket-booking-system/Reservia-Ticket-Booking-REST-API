import {BadRequestException,ConflictException,ForbiddenException,Injectable,NotFoundException,} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, MoreThan, Repository } from 'typeorm';
import type { SelectQueryBuilder } from 'typeorm';
import { Resources } from './entities/resources.entity.js';
import { PosterStorage } from './poster-storage.service.js';
import { Seats } from '../seats/entities/seats.entity.js';
import type { Locations } from '../locations/entities/locations.entity.js';
import { CreateResourceDto } from './dtos/create-resource.dto.js';
import { ReplaceResourceDto } from './dtos/replace-resource.dto.js';
import { UpdateResourceDto } from './dtos/update-resource.dto.js';
import { ResourceQueryDto } from './dtos/resource-query.dto.js';
import { LocationsService } from '../locations/locations.service.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { Role } from '../common/enums/role.enum.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { Bookings } from '../bookings/entities/bookings.entity.js';
import { Tickets } from '../tickets/entities/tickets.entity.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import { SeatStatus } from '../common/enums/seat-status.enum.js';
import { BookingStatus } from '../common/enums/booking-status.enum.js';
import { TicketStatus } from '../common/enums/ticket-status.enum.js';
import { ResourceSort } from '../common/enums/resource-sort.enum.js';
import { SeatAvailability } from '../common/enums/seat-availability.enum.js';

export type ResourceListItem = Resources & { availableSeats: number };

export type SeatMapSeat = {
  id: number;
  seatNumber: string;
  rowLetter: string;
  columnNumber: number;
  isAccessible: boolean;
  availability: SeatAvailability;
  holdId?: number;
  remainingSeconds?: number;
};

@Injectable()
export class ResourcesService {
  constructor(
    @InjectRepository(Resources)
    private readonly resourcesRepo: Repository<Resources>,
    private readonly locationsService: LocationsService,
    private readonly dataSource: DataSource,
    private readonly posterStorage: PosterStorage,
  ) {}

  async createResource(resource: CreateResourceDto,user: JwtPayload,): Promise<Resources> {
    if (resource.startsAt <= new Date()) {
      throw new BadRequestException('startsAt must be in the future');
    }
    this.checkDates(resource.startsAt, resource.endsAt);

    const seatsPerRow = resource.seatsPerRow ?? 10;
    if (Math.ceil(resource.capacity / seatsPerRow) > 26) {
      throw new BadRequestException(
        'Put more seats in each row or lower the capacity.',
      );
    }

    const location = await this.locationsService.getLocationById(resource.locationId,);
    if (!location.isActive) {
      throw new ConflictException(
        `Location with id ${location.id} is not active`,
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const resourceEntity = queryRunner.manager.create(Resources, {
        ...resource,
        seatsPerRow: seatsPerRow,
        location: location,
        organizer: { id: user.id },
      });
      const savedResource = await queryRunner.manager.save(resourceEntity);

      const seats: Seats[] = [];
      for (let i = 0; i < resource.capacity; i++) {
        const rowLetter = String.fromCharCode(65 + Math.floor(i / seatsPerRow));
        const columnNumber = (i % seatsPerRow) + 1;
        seats.push(queryRunner.manager.create(Seats, 
          {resource: savedResource,
            seatNumber: `${rowLetter}${columnNumber}`,
            rowLetter: rowLetter,
            columnNumber: columnNumber,
          }),
        );
      }
      await queryRunner.manager.save(seats);

      await queryRunner.commitTransaction();
      return savedResource;
    } catch {
      await queryRunner.rollbackTransaction();
      throw new BadRequestException('Failed to create resource with seats');
    } finally {
      await queryRunner.release();
    }
  }

  async getAllResources(
    query: ResourceQueryDto,
    organizerId?: number,
  ): Promise<{
    data: ResourceListItem[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException('minPrice cannot be more than maxPrice');
    }

    const list = this.resourcesRepo
      .createQueryBuilder('resource')
      .leftJoinAndSelect('resource.location', 'location');
    if (organizerId) {
      list.andWhere('resource.organizer = :organizerId', { organizerId });
    }
    if (query.type) {
      list.andWhere('resource.type = :type', { type: query.type });
    }
    if (query.search) {
      list.andWhere('resource.name ILIKE :search', {
        search: `%${query.search}%`,
      });
    }
    if (query.from) {
      list.andWhere('resource.startsAt >= :from', { from: query.from });
    }
    if (query.to) {
      list.andWhere('resource.startsAt <= :to', { to: query.to });
    }
    if (query.minPrice !== undefined) {
      list.andWhere('resource.pricePerTicket >= :minPrice', {
        minPrice: query.minPrice,
      });
    }
    if (query.maxPrice !== undefined) {
      list.andWhere('resource.pricePerTicket <= :maxPrice', {
        maxPrice: query.maxPrice,
      });
    }
    if (query.locationId) {
      list.andWhere('location.id = :locationId', {
        locationId: query.locationId,
      });
    }
    if (query.city) {
      list.andWhere('location.city ILIKE :city', { city: query.city });
    }
    this.sortList(list, query.sort ?? ResourceSort.Soonest);

    const [resources, total] = await list
      .offset((page - 1) * limit)
      .limit(limit)
      .getManyAndCount();
    const freeSeats = await this.countFreeSeats(resources.map(({ id }) => id));

    return {
      data: resources.map((resource) =>
        Object.assign(resource, {
          availableSeats: freeSeats.get(resource.id) ?? 0,
        }),
      ),
      meta: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private sortList(
    list: SelectQueryBuilder<Resources>,
    sort: ResourceSort,
  ): void {
    if (sort === ResourceSort.Popular) {
      list
        .leftJoin(
          (sales) =>
            sales
              .select('booking.resource_id', 'resource_id')
              .addSelect('COUNT(*)', 'sold')
              .from(Tickets, 'ticket')
              .innerJoin('ticket.booking', 'booking')
              .where('ticket.status IN (:...valid)', {
                valid: [TicketStatus.Issued, TicketStatus.Used],
              })
              .groupBy('booking.resource_id'),
          'sales',
          'sales.resource_id = resource.id',
        )
        .addSelect('COALESCE(sales.sold, 0)', 'sold_count')
        .orderBy('sold_count', 'DESC')
        .addOrderBy('resource.startsAt', 'ASC');
    } else if (sort === ResourceSort.PriceLow) {
      list.orderBy('resource.pricePerTicket', 'ASC');
    } else if (sort === ResourceSort.PriceHigh) {
      list.orderBy('resource.pricePerTicket', 'DESC');
    } else if (sort === ResourceSort.Newest) {
      list.orderBy('resource.createdAt', 'DESC');
    } else {
      list.orderBy('resource.startsAt', 'ASC');
    }
    list.addOrderBy('resource.id', 'ASC');
  }

  private async countFreeSeats(ids: number[]): Promise<Map<number, number>> {
    if (ids.length === 0) {
      return new Map();
    }
    const rows: { id: number; free: number }[] = await this.dataSource.query(
      `SELECT s.resource_id AS "id", COUNT(*)::int AS "free"
       FROM seats s
       WHERE s.resource_id = ANY($1::int[])
         AND s.status <> 'blocked'
         AND NOT EXISTS (
           SELECT 1 FROM tickets t
           WHERE t.seat_id = s.id AND t.status IN ('issued', 'used')
         )
         AND NOT EXISTS (
           SELECT 1 FROM seat_holds h
           WHERE h.seat_id = s.id AND h.status = 'active' AND h.expires_at > now()
         )
       GROUP BY s.resource_id`,
      [ids],
    );
    return new Map(rows.map((row) => [row.id, row.free]));
  }

  async getResourceById(id: number): Promise<Resources> {
    const resource = await this.resourcesRepo
      .createQueryBuilder('resource')
      .addSelect('resource.description')
      .leftJoinAndSelect('resource.location', 'location')
      .where('resource.id = :id', { id: id })
      .getOne();
    if (!resource) {
      throw new NotFoundException(`Resource with id ${id} not found`);
    }
    return resource;
  }

  async getSeatMap(id: number,user?: JwtPayload | null,): Promise<{
    resource: {
      id: number;
      name: string;
      startsAt: Date;
      pricePerTicket: number;
      capacity: number;
      location: string;
    };
    summary: {
      available: number;
      heldByYou: number;
      unavailable: number;
      blocked: number;
    };
    seats: SeatMapSeat[];
  }> {
    const resource = await this.getResourceById(id);

    const seats = await this.dataSource.getRepository(Seats).find({
      where: { resource: { id: id } },
      order: { rowLetter: 'ASC', columnNumber: 'ASC' },
    });

    const activeHolds = await this.dataSource.getRepository(SeatHolds).find({
      where: {
        seat: { resource: { id: id } },
        status: HoldStatus.Active,
        expiresAt: MoreThan(new Date()),
      },
      relations: { seat: true, user: true },
    });
    const holdBySeatId = new Map<number, SeatHolds>();
    for (const hold of activeHolds) {
      holdBySeatId.set(hold.seat.id, hold);
    }

    const soldTickets = await this.dataSource.getRepository(Tickets).find({
      where: {
        seat: { resource: { id: id } },
        status: In([TicketStatus.Issued, TicketStatus.Used]),
      },
      relations: { seat: true },
    });
    const soldSeatIds = new Set(soldTickets.map((ticket) => ticket.seat.id));

    const summary = { available: 0, heldByYou: 0, unavailable: 0, blocked: 0 };
    const seatMap: SeatMapSeat[] = seats.map((seat) => {
      const base = {
        id: seat.id,
        seatNumber: seat.seatNumber,
        rowLetter: seat.rowLetter,
        columnNumber: seat.columnNumber,
        isAccessible: seat.isAccessible,
      };

      if (seat.status === SeatStatus.Blocked) {
        summary.blocked++;
        return { ...base, availability: SeatAvailability.Blocked };
      }

      if (soldSeatIds.has(seat.id)) {
        summary.unavailable++;
        return { ...base, availability: SeatAvailability.Unavailable };
      }

      const hold = holdBySeatId.get(seat.id);
      if (hold && user && hold.user.id === user.id) {
        summary.heldByYou++;
        return {
          ...base,
          availability: SeatAvailability.HeldByYou,
          holdId: hold.id,
          remainingSeconds: Math.max(
            0,
            Math.floor(
              (new Date(hold.expiresAt).getTime() - Date.now()) / 1000,
            ),
          ),
        };
      }
      if (hold) {
        summary.unavailable++;
        return { ...base, availability: SeatAvailability.Unavailable };
      }

      summary.available++;
      return { ...base, availability: SeatAvailability.Available };
    });

    return {
      resource: {
        id: resource.id,
        name: resource.name,
        startsAt: resource.startsAt,
        pricePerTicket: resource.pricePerTicket,
        capacity: resource.capacity,
        location: resource.location.name,
      },
      summary: summary,
      seats: seatMap,
    };
  }

  async replaceResource(
    id: number,
    resource: ReplaceResourceDto,
    user: JwtPayload,
  ): Promise<string> {
    const oldResource = await this.getOwnedResource(id, user);
    await this.checkLockedFields(oldResource, resource);
    this.checkDates(resource.startsAt, resource.endsAt);
    this.checkNewStart(oldResource, resource.startsAt);
    const location = await this.getLocationForUpdate(
      oldResource,
      resource.locationId,
    );

    this.resourcesRepo.merge(oldResource, resource);
    oldResource.location = location;
    await this.resourcesRepo.save(oldResource);
    return `Resource updated with id ${id}`;
  }

  async updateResource(
    id: number,
    resource: UpdateResourceDto,
    user: JwtPayload,
  ): Promise<string> {
    if (Object.keys(resource).length === 0) {
      throw new BadRequestException('Nothing to update');
    }
    const oldResource = await this.getOwnedResource(id, user);
    await this.checkLockedFields(oldResource, resource);
    this.checkDates(
      resource.startsAt ?? oldResource.startsAt,
      resource.endsAt ?? oldResource.endsAt,
    );
    this.checkNewStart(oldResource, resource.startsAt);
    const location = await this.getLocationForUpdate(
      oldResource,
      resource.locationId,
    );

    this.resourcesRepo.merge(oldResource, resource);
    oldResource.location = location;
    await this.resourcesRepo.save(oldResource);
    return `Resource updated with id ${id}`;
  }

  async setPoster(
    id: number,
    image: Buffer | undefined,
    user: JwtPayload,
  ): Promise<Resources> {
    const resource = await this.getOwnedResource(id, user);
    if (!image?.length) {
      throw new BadRequestException('Send the image in the field "poster"');
    }
    const posterUrl = await this.posterStorage.save(image);
    try {
      await this.resourcesRepo.update(id, { posterUrl: posterUrl });
    } catch (error) {
      await this.posterStorage.remove(posterUrl);
      throw error;
    }
    await this.posterStorage.remove(resource.posterUrl);
    return await this.getResourceById(id);
  }

  async deletePoster(id: number, user: JwtPayload): Promise<string> {
    const resource = await this.getOwnedResource(id, user);
    if (!resource.posterUrl) {
      throw new NotFoundException(`Resource with id ${id} has no poster`);
    }
    await this.resourcesRepo.update(id, { posterUrl: null });
    await this.posterStorage.remove(resource.posterUrl);
    return `Poster removed from resource ${id}`;
  }

  async deleteResource(id: number, user: JwtPayload): Promise<string> {
    await this.getOwnedResource(id, user);

    const activeHolds = await this.dataSource.getRepository(SeatHolds).count({
      where: {
        seat: { resource: { id: id } },
        status: HoldStatus.Active,
        expiresAt: MoreThan(new Date()),
      },
    });
    if (activeHolds > 0) {
      throw new ConflictException(
        `Resource with id ${id} has ${activeHolds} active hold(s) and cannot be deleted; set isAvailable to false instead`,
      );
    }

    const bookings = await this.dataSource.getRepository(Bookings).count({
      where: { resource: { id: id } },
    });
    if (bookings > 0) {
      throw new ConflictException(
        `Resource with id ${id} has ${bookings} booking(s) and cannot be deleted; set isAvailable to false instead`,
      );
    }

    const result = (await this.resourcesRepo.softDelete(id)).affected;
    if (result != null && result > 0) {
      return `Resource deleted with id ${id}`;
    } else {
      throw new NotFoundException(`Resource with id ${id} not found`);
    }
  }

  private async getOwnedResource(
    id: number,
    user: JwtPayload,
  ): Promise<Resources> {
    const resource = await this.resourcesRepo.findOne({
      where: { id: id },
      relations: { location: true, organizer: true },
    });
    if (!resource) {
      throw new NotFoundException(`Resource with id ${id} not found`);
    }
    if (user.role !== Role.Admin && resource.organizer.id !== user.id) {
      throw new ForbiddenException('You can only change your own resources');
    }
    return resource;
  }

  private async checkLockedFields(
    oldResource: Resources,
    resource: UpdateResourceDto,
  ): Promise<void> {
    const changed =
      (resource.startsAt !== undefined &&
        new Date(resource.startsAt).getTime() !==
          new Date(oldResource.startsAt).getTime()) ||
      (resource.endsAt !== undefined &&
        new Date(resource.endsAt).getTime() !==
          new Date(oldResource.endsAt).getTime()) ||
      (resource.locationId !== undefined &&
        resource.locationId !== oldResource.location.id) ||
      (resource.pricePerTicket !== undefined &&
        Number(resource.pricePerTicket) !== Number(oldResource.pricePerTicket));
    if (!changed) {
      return;
    }

    const bookings = await this.dataSource.getRepository(Bookings).count({
      where: {
        resource: { id: oldResource.id },
        status: In([
          BookingStatus.Pending,
          BookingStatus.Review,
          BookingStatus.Confirmed,
        ]),
      },
    });
    if (bookings > 0) {
      throw new ConflictException(
        `Resource with id ${oldResource.id} has bookings; startsAt, endsAt, locationId and pricePerTicket cannot change`,
      );
    }
  }

  private checkNewStart(oldResource: Resources, startsAt?: Date): void {
    if (!startsAt) {
      return;
    }
    const changed =
      startsAt.getTime() !== new Date(oldResource.startsAt).getTime();
    if (changed && startsAt <= new Date()) {
      throw new BadRequestException('startsAt must be in the future');
    }
  }

  private async getLocationForUpdate(
    oldResource: Resources,
    locationId?: number,
  ): Promise<Locations> {
    if (!locationId || locationId === oldResource.location.id) {
      return oldResource.location;
    }
    const location = await this.locationsService.getLocationById(locationId);
    if (!location.isActive) {
      throw new ConflictException(
        `Location with id ${location.id} is not active`,
      );
    }
    return location;
  }

  private checkDates(startsAt: Date, endsAt: Date): void {
    if (endsAt <= startsAt) {throw new BadRequestException('endsAt must be after startsAt');}
  }
}
