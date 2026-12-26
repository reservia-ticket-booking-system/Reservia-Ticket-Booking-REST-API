import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import {
  DataSource,
  FindOptionsWhere,
  ILike,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { Payments } from './entities/payments.entity.js';
import { CreatePaymentDto } from './dtos/create-payment.dto.js';
import { PaymentQueryDto } from './dtos/payment-query.dto.js';
import { Bookings } from '../bookings/entities/bookings.entity.js';
import { TicketIssuer } from './ticket-issuer.service.js';
import { SeatHolds } from '../holds/entities/seat-holds.entity.js';
import { BookingStatus } from '../common/enums/booking-status.enum.js';
import { HoldStatus } from '../common/enums/hold-status.enum.js';
import { PaymentStatus } from '../common/enums/payment-status.enum.js';
import { Role } from '../common/enums/role.enum.js';
import { MailService } from '../mail/mail.service.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payments)
    private readonly paymentsRepo: Repository<Payments>,
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    private readonly ticketIssuer: TicketIssuer,
  ) {}

  async createPayment(
    payment: CreatePaymentDto,
    user: JwtPayload,
  ): Promise<Payments> {
    const isDevelopment =
      this.configService.get<string>('NODE_ENV') === 'development';
    if (payment.simulateFailure && !isDevelopment) {
      throw new BadRequestException(
        'simulateFailure is only allowed when NODE_ENV=development',
      );
    }

    let paymentId: number;
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const booking = await queryRunner.manager
        .createQueryBuilder(Bookings, 'booking')
        .innerJoinAndSelect('booking.user', 'user')
        .innerJoinAndSelect('booking.resource', 'resource')
        .withDeleted()
        .where('booking.id = :id', { id: payment.bookingId })
        .setLock('pessimistic_write', undefined, ['booking'])
        .getOne();
      if (!booking) {
        throw new NotFoundException(
          `Booking with id ${payment.bookingId} not found`,
        );
      }

      if (booking.user.id !== user.id) {
        throw new ForbiddenException('You can only pay for your own bookings', {
          errorCode: ErrorCode.NotYours,
        });
      }
      if (Number(booking.totalAmount) > 0 && !this.isMockAllowed()) {
        throw new ForbiddenException(
          'Mock payments are switched off, pay with bKash',
          { errorCode: ErrorCode.MockPaymentOff },
        );
      }
      if (booking.status !== BookingStatus.Pending) {
        throw new ConflictException(
          `Booking with id ${booking.id} is ${booking.status}; only a pending booking can be paid`,
          { errorCode: ErrorCode.BookingNotPayable },
        );
      }

      const holds = await queryRunner.manager
        .createQueryBuilder(SeatHolds, 'hold')
        .innerJoinAndSelect('hold.seat', 'seat')
        .where('hold.bookingId = :id', { id: booking.id })
        .orderBy('hold.id', 'ASC')
        .setLock('pessimistic_write', undefined, ['hold'])
        .getMany();

      const now = new Date();
      const hasExpiredHold =
        holds.length === 0 ||
        holds.some(
          (hold) =>
            hold.status !== HoldStatus.Active ||
            new Date(hold.expiresAt) <= now,
        );
      if (hasExpiredHold) {
        await queryRunner.manager.update(Bookings, booking.id, {
          status: BookingStatus.Expired,
        });
        await queryRunner.manager.update(
          SeatHolds,
          { bookingId: booking.id, status: HoldStatus.Active },
          { status: HoldStatus.Expired },
        );
        await queryRunner.commitTransaction();
        throw new ConflictException(
          `A hold of booking ${booking.id} has expired; the booking is now expired and nothing was charged`,
          { errorCode: ErrorCode.BookingExpired },
        );
      }

      if (payment.simulateFailure) {
        const failedPayment = queryRunner.manager.create(Payments, {
          booking: { id: booking.id },
          amount: booking.totalAmount,
          paymentMethod: payment.paymentMethod,
          transactionId: null,
          status: PaymentStatus.Failed,
          paidAt: null,
        });
        const savedFailed = await queryRunner.manager.save(failedPayment);
        await queryRunner.commitTransaction();
        paymentId = savedFailed.id;
      } else {
        const newPayment = queryRunner.manager.create(Payments, {
          booking: { id: booking.id },
          amount: booking.totalAmount,
          paymentMethod: payment.paymentMethod,
          transactionId: `MOCK-${randomUUID()}`,
          status: PaymentStatus.Completed,
          paidAt: now,
        });
        const savedPayment = await queryRunner.manager.save(newPayment);

        const tickets = await this.ticketIssuer.issue(
          queryRunner.manager,
          booking,
          holds,
        );

        if (
          isDevelopment &&
          String(this.configService.get('DEMO_FAIL_AFTER_TICKET_INSERT')) ===
            'true'
        ) {
          throw new InternalServerErrorException(
            'DEMO_FAIL_AFTER_TICKET_INSERT is on: the payment failed after the ticket insert and everything was rolled back',
          );
        }

        await this.mailService.sendBookingConfirmation(
          {
            to: booking.user.email,
            name: booking.user.name,
            bookingId: booking.id,
            resourceName: booking.resource.name,
            startsAt: booking.resource.startsAt,
            amount: booking.totalAmount,
            ticketNumbers: tickets.map((ticket) => ticket.ticketNumber),
          },
          queryRunner.manager,
        );
        await queryRunner.commitTransaction();

        paymentId = savedPayment.id;
      }
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }
      if (
        error instanceof QueryFailedError &&
        (error as QueryFailedError & { code?: string }).code === '23505'
      ) {
        throw new ConflictException(
          'A seat of this booking already has a valid ticket',
          { errorCode: ErrorCode.SeatSold },
        );
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
    return await this.findPayment(paymentId);
  }

  async getAllPayments(query: PaymentQueryDto): Promise<{
    data: Payments[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const base: FindOptionsWhere<Payments> = {};
    if (query.status) {
      base.status = query.status;
    }
    const like = ILike(`%${query.search?.replace(/_/g, '\\_')}%`);
    const where = query.search
      ? [
          { ...base, transactionId: like },
          { ...base, senderNumber: like },
        ]
      : base;

    const [data, total] = await this.paymentsRepo.findAndCount({
      where: where,
      relations: { booking: { user: true, resource: { location: true } } },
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

  async getPaymentById(id: number, user: JwtPayload): Promise<Payments> {
    const payment = await this.findPayment(id);
    if (user.role !== Role.Admin && payment.booking.user.id !== user.id) {
      throw new ForbiddenException('You can only view your own payments', {
        errorCode: ErrorCode.NotYours,
      });
    }
    return payment;
  }

  isMockAllowed(): boolean {
    const setting = this.configService.get<boolean | string>('MOCK_PAYMENTS');
    if (setting === undefined) {
      return this.configService.get<string>('NODE_ENV') !== 'production';
    }
    return String(setting) === 'true';
  }

  async findPayment(id: number): Promise<Payments> {
    const payment = await this.paymentsRepo.findOne({
      where: { id: id },
      relations: {
        booking: {
          user: true,
          resource: { location: true },
          tickets: { seat: true },
        },
      },
      withDeleted: true,
    });
    if (!payment) {
      throw new NotFoundException(`Payment with id ${id} not found`);
    }
    return payment;
  }
}
