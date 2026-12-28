import {BadRequestException,ConflictException,ForbiddenException,Injectable,NotFoundException,} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, MoreThan, Raw, Repository } from 'typeorm';
import type { EntityManager, SelectQueryBuilder } from 'typeorm';
import { Resources } from './entities/resources.entity.js';
import { PosterStorage } from './poster-storage.service.js';
import { Seats } from '../seats/entities/seats.entity.js';
import type { Locations } from '../locations/entities/locations.entity.js';
import { CreateResourceDto } from './dtos/create-resource.dto.js';
import { ReplaceResourceDto } from './dtos/replace-resource.dto.js';
import { UpdateResourceDto } from './dtos/update-resource.dto.js';
import { OwnResourceQueryDto } from './dtos/own-resource-query.dto.js';
import { ResourceQueryDto } from './dtos/resource-query.dto.js';
import type {
  SeatMapResponse,
  SeatMapSeat,
} from './responses/seat-map.response.js';
import { LocationsService } from '../locations/locations.service.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { Role } from '../common/enums/role.enum.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { Bookings } from '../bookings/entities/bookings.entity.js';
import { seatsAreKept } from '../bookings/seats-are-kept.js';
import { Tickets } from '../tickets/entities/tickets.entity.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import { BookingStatus } from '../common/enums/booking-status.enum.js';
import { TicketStatus } from '../common/enums/ticket-status.enum.js';
import { ResourceSort } from '../common/enums/resource-sort.enum.js';
import { ResourceTime } from '../common/enums/resource-time.enum.js';
import { SeatAvailability } from '../common/enums/seat-availability.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { exactText } from '../common/exact-text.js';
import { MAX_ROWS, inSeatOrder, rowName } from '../seats/seat-rows.js';

export type ResourceListItem = Resources & { availableSeats: number };

type OwnResourceListItem = ResourceListItem & { ticketsSold: number };

type ResourcePage<Item = ResourceListItem> = {
  data: Item[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

type SeatRow = Pick<
  SeatMapSeat,
  'id' | 'seatNumber' | 'rowLetter' | 'columnNumber' | 'isAccessible'
> & {
  blocked: boolean;
  sold: boolean;
  holdId: number | null;
  holderId: number | null;
  remainingSeconds: number | null;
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

  async createResource(resource: CreateResourceDto,user: JwtPayload,): Promise<ResourceListItem> {
    let resourceId: number;
    if (resource.startsAt <= new Date()) {
      throw new BadRequestException('startsAt must be in the future', {
        errorCode: ErrorCode.StartInPast,
      });
    }
    this.checkDates(resource.startsAt, resource.endsAt);

    const seatsPerRow = resource.seatsPerRow ?? 10;
    if (Math.ceil(resource.capacity / seatsPerRow) > MAX_ROWS) {
      throw new BadRequestException(
        'Put more seats in each row or lower the capacity.',
        { errorCode: ErrorCode.TooManyRows },
      );
    }

    const location = await this.locationsService.getLocationById(resource.locationId,);
    if (!location.isActive) {
      throw new ConflictException(
        `Location with id ${location.id} is not active`,
        { errorCode: ErrorCode.LocationNotActive },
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

      const seats = Array.from({ length: resource.capacity }, (_, i) => {
        const rowLetter = rowName(Math.floor(i / seatsPerRow));
        const columnNumber = (i % seatsPerRow) + 1;
        return {
          resource: { id: savedResource.id },
          seatNumber: `${rowLetter}${columnNumber}`,
          rowLetter: rowLetter,
          columnNumber: columnNumber,
        };
      });
      await queryRunner.manager.insert(Seats, seats);

      await queryRunner.commitTransaction();
      resourceId = savedResource.id;
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
    return await this.getResourceDetails(resourceId);
  }

  async getOpenResources(query: ResourceQueryDto): Promise<ResourcePage> {
    return await this.findPage(query, (list) => {
      list
        .andWhere('resource.isAvailable = true')
        .andWhere('resource.startsAt > now()');
    });
  }

  async getAllResources(
    query: OwnResourceQueryDto,
    organizerId?: number,
  ): Promise<ResourcePage<OwnResourceListItem>> {
    const page = await this.findPage(query, (list) => {
      if (organizerId) {
        list.andWhere('resource.organizer = :organizerId', { organizerId });
      }
      if (query.isAvailable !== undefined) {
        list.andWhere('resource.isAvailable = :isAvailable', {
          isAvailable: query.isAvailable,
        });
      }
      if (query.cancelRequested !== undefined) {
        list.andWhere(
          query.cancelRequested
            ? 'resource.cancelRequestedAt IS NOT NULL'
            : 'resource.cancelRequestedAt IS NULL',
        );
      }
      if (query.time === ResourceTime.Upcoming) {
        list.andWhere('resource.endsAt > now()');
      }
      if (query.time === ResourceTime.Past) {
        list.andWhere('resource.endsAt <= now()');
      }
    });
    const sold = await this.countSoldTickets(page.data.map(({ id }) => id));
    return {
      data: page.data.map((resource) =>
        Object.assign(resource, { ticketsSold: sold.get(resource.id) ?? 0 }),
      ),
      meta: page.meta,
    };
  }

  private async findPage(
    query: ResourceQueryDto,
    narrow: (list: SelectQueryBuilder<Resources>) => void,
  ): Promise<ResourcePage> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException('minPrice cannot be more than maxPrice', {
        errorCode: ErrorCode.WrongPriceRange,
      });
    }

    const list = this.withPlaceAndOrganizer();
    narrow(list);
    if (query.type) {
      list.andWhere('resource.type = :type', { type: query.type });
    }
    if (query.search) {
      list.andWhere(
        `translate(concat_ws(' | ', resource.name, location.name, location.city, organizer.name), '''‘’', '') ILIKE :search`,
        { search: `%${exactText(query.search.replace(/['‘’]/g, ''))}%` },
      );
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
      list.andWhere('location.city ILIKE :city', {
        city: exactText(query.city),
      });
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

  private withPlaceAndOrganizer(): SelectQueryBuilder<Resources> {
    return this.resourcesRepo
      .createQueryBuilder('resource')
      .leftJoinAndSelect('resource.location', 'location')
      .leftJoin('resource.organizer', 'organizer')
      .addSelect(['organizer.id', 'organizer.name']);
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

  private async countSoldTickets(ids: number[]): Promise<Map<number, number>> {
    const rows: { id: number; sold: number }[] = await this.dataSource.query(
      `SELECT b.resource_id AS "id", COUNT(*)::int AS "sold"
       FROM bookings b JOIN tickets t ON t.booking_id = b.id
       WHERE b.resource_id = ANY($1::int[]) AND t.status IN ('issued', 'used')
       GROUP BY b.resource_id`,
      [ids],
    );
    return new Map(rows.map((row) => [row.id, row.sold]));
  }

  private async countFreeSeats(ids: number[]): Promise<Map<number, number>> {
    if (ids.length === 0) {
      return new Map();
    }
    const rows: { id: number; free: number }[] = await this.dataSource.query(
      `SELECT r.id AS "id", (r.capacity - COUNT(taken.seat_id))::int AS "free"
       FROM resources r
       LEFT JOIN (
         SELECT s.resource_id, s.id AS seat_id
         FROM seats s
         WHERE s.resource_id = ANY($1::int[]) AND s.status = 'blocked'
         UNION
         SELECT b.resource_id, t.seat_id
         FROM bookings b JOIN tickets t ON t.booking_id = b.id
         WHERE b.resource_id = ANY($1::int[]) AND t.status IN ('issued', 'used')
         UNION
         SELECT s.resource_id, h.seat_id
         FROM seat_holds h JOIN seats s ON s.id = h.seat_id
         WHERE h.status = 'active' AND h.expires_at > now()
           AND s.resource_id = ANY($1::int[])
       ) taken ON taken.resource_id = r.id
       WHERE r.id = ANY($1::int[])
       GROUP BY r.id`,
      [ids],
    );
    return new Map(rows.map((row) => [row.id, row.free]));
  }

  private async loadSeats(resourceId: number): Promise<SeatRow[]> {
    return await this.dataSource.query(
      `SELECT s.id AS "id",
              s.seat_number AS "seatNumber",
              s.row_letter AS "rowLetter",
              s.column_number AS "columnNumber",
              s.is_accessible AS "isAccessible",
              s.status = 'blocked' AS "blocked",
              EXISTS (
                SELECT 1 FROM tickets t
                WHERE t.seat_id = s.id AND t.status IN ('issued', 'used')
              ) AS "sold",
              h.id AS "holdId",
              h.user_id AS "holderId",
              FLOOR(EXTRACT(EPOCH FROM h.expires_at - now()))::int AS "remainingSeconds"
       FROM seats s
       LEFT JOIN seat_holds h
         ON h.seat_id = s.id AND h.status = 'active' AND h.expires_at > now()
       WHERE s.resource_id = $1
       ORDER BY ${inSeatOrder('s')}`,
      [resourceId],
    );
  }

  async getResourceById(id: number): Promise<Resources> {
    const resource = await this.withPlaceAndOrganizer()
      .addSelect('resource.description')
      .where('resource.id = :id', { id: id })
      .getOne();
    if (!resource) {
      throw new NotFoundException(`Resource with id ${id} not found`);
    }
    return resource;
  }

  async getResourceDetails(id: number): Promise<ResourceListItem> {
    const [resource, freeSeats] = await Promise.all([
      this.getResourceById(id),
      this.countFreeSeats([id]),
    ]);
    return Object.assign(resource, { availableSeats: freeSeats.get(id) ?? 0 });
  }

  async getSeatMap(
    id: number,
    user?: JwtPayload | null,
  ): Promise<SeatMapResponse> {
    const [resource, rows] = await Promise.all([
      this.getResourceById(id),
      this.loadSeats(id),
    ]);

    const summary = { available: 0, heldByYou: 0, unavailable: 0, blocked: 0 };
    const seatMap = rows.map((row): SeatMapSeat => {
      const seat = {
        id: row.id,
        seatNumber: row.seatNumber,
        rowLetter: row.rowLetter,
        columnNumber: row.columnNumber,
        isAccessible: row.isAccessible,
      };
      if (row.blocked) {
        summary.blocked++;
        return { ...seat, availability: SeatAvailability.Blocked };
      }
      if (!row.sold && row.holdId && user && row.holderId === user.id) {
        summary.heldByYou++;
        return {
          ...seat,
          availability: SeatAvailability.HeldByYou,
          holdId: row.holdId,
          remainingSeconds: row.remainingSeconds ?? 0,
        };
      }
      if (row.sold || row.holdId) {
        summary.unavailable++;
        return { ...seat, availability: SeatAvailability.Unavailable };
      }
      summary.available++;
      return { ...seat, availability: SeatAvailability.Available };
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
    return await this.saveChanges(id, resource, user);
  }

  async updateResource(
    id: number,
    resource: UpdateResourceDto,
    user: JwtPayload,
  ): Promise<string> {
    if (Object.keys(resource).length === 0) {
      throw new BadRequestException('Nothing to update', {
        errorCode: ErrorCode.NothingToChange,
      });
    }
    return await this.saveChanges(id, resource, user);
  }

  private async saveChanges(
    id: number,
    changes: UpdateResourceDto,
    user: JwtPayload,
  ): Promise<string> {
    const location = await this.getLocationForUpdate(
      await this.getOwnedResource(id, user),
      changes.locationId,
    );

    await this.dataSource.transaction(async (manager) => {
      const resource = await this.lockOwnedResource(manager, id, user);
      this.checkNotCancelled(resource);
      if (resource.cancelRequestedAt && changes.isAvailable) {
        throw new ConflictException(
          'A cancel request is open; withdraw it before you sell again',
          { errorCode: ErrorCode.CancelRequested },
        );
      }
      await this.checkLockedFields(manager, resource, changes);
      this.checkDates(
        changes.startsAt ?? resource.startsAt,
        changes.endsAt ?? resource.endsAt,
      );
      this.checkNewStart(resource, changes.startsAt);

      manager.merge(Resources, resource, changes);
      if (changes.locationId) {
        resource.location = location;
      }
      await manager.save(resource);
    });
    return `Resource updated with id ${id}`;
  }

  async setPoster(
    id: number,
    image: Buffer | undefined,
    user: JwtPayload,
  ): Promise<ResourceListItem> {
    const resource = await this.getOwnedResource(id, user);
    if (!image?.length) {
      throw new BadRequestException('Send the image in the field "poster"', {
        errorCode: ErrorCode.PosterMissing,
      });
    }
    const posterUrl = await this.posterStorage.save(image);
    try {
      await this.resourcesRepo.update(id, { posterUrl: posterUrl });
    } catch (error) {
      await this.posterStorage.remove(posterUrl);
      throw error;
    }
    await this.posterStorage.remove(resource.posterUrl);
    return await this.getResourceDetails(id);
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
        { errorCode: ErrorCode.ResourceHasHolds },
      );
    }

    const bookings = await this.dataSource.getRepository(Bookings).count({
      where: { resource: { id: id } },
    });
    if (bookings > 0) {
      throw new ConflictException(
        `Resource with id ${id} has ${bookings} booking(s) and cannot be deleted; set isAvailable to false instead`,
        { errorCode: ErrorCode.ResourceHasBookings },
      );
    }

    const result = (await this.resourcesRepo.softDelete(id)).affected;
    if (result != null && result > 0) {
      return `Resource deleted with id ${id}`;
    } else {
      throw new NotFoundException(`Resource with id ${id} not found`);
    }
  }

  async lockOwnedResource(
    manager: EntityManager,
    id: number,
    user: JwtPayload,
  ): Promise<Resources> {
    await manager.findOne(Resources, {
      where: { id: id },
      lock: { mode: 'pessimistic_write' },
    });
    return await this.getOwnedResource(id, user, manager);
  }

  checkNotCancelled(resource: Resources): void {
    if (resource.cancelledAt) {
      throw new ConflictException(
        `Resource with id ${resource.id} is cancelled`,
        { errorCode: ErrorCode.ResourceCancelled },
      );
    }
  }

  private async getOwnedResource(
    id: number,
    user: JwtPayload,
    manager = this.dataSource.manager,
  ): Promise<Resources> {
    const resource = await manager.findOne(Resources, {
      where: { id: id },
      relations: { location: true, organizer: true },
    });
    if (!resource) {
      throw new NotFoundException(`Resource with id ${id} not found`);
    }
    if (user.role !== Role.Admin && resource.organizer.id !== user.id) {
      throw new ForbiddenException('You can only change your own resources', {
        errorCode: ErrorCode.NotYours,
      });
    }
    return resource;
  }

  private async checkLockedFields(
    manager: EntityManager,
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

    const resourceId = { resource: { id: oldResource.id } };
    const hasBookings = await manager.exists(Bookings, {
      where: [
        {
          ...resourceId,
          status: In([BookingStatus.Review, BookingStatus.Confirmed]),
        },
        {
          ...resourceId,
          status: BookingStatus.Pending,
          id: Raw(seatsAreKept),
        },
      ],
    });
    if (hasBookings) {
      throw new ConflictException(
        `Resource with id ${oldResource.id} has bookings; locationId and pricePerTicket cannot change, and a new date needs /resources/${oldResource.id}/postpone`,
        { errorCode: ErrorCode.ResourceHasBookings },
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
      throw new BadRequestException('startsAt must be in the future', {
        errorCode: ErrorCode.StartInPast,
      });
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
        { errorCode: ErrorCode.LocationNotActive },
      );
    }
    return location;
  }

  checkDates(startsAt: Date, endsAt: Date): void {
    if (endsAt <= startsAt) {
      throw new BadRequestException('endsAt must be after startsAt', {
        errorCode: ErrorCode.EndBeforeStart,
      });
    }
  }
}
