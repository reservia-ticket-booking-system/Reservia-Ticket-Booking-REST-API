
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { BookingsService } from './bookings.service.js';
import type { FullBooking } from './bookings.service.js';
import { CreateBookingDto } from './dtos/create-booking.dto.js';
import { BookingQueryDto } from './dtos/booking-query.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { SkipAudit } from '../audit/skip-audit.decorator.js';
import { AuditInfo } from '../audit/audit-context.decorator.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import {
  Returns,
  ReturnsMessage,
  ReturnsPage,
} from '../common/decorators/returns.decorator.js';
import { BookingDetails, BookingRow } from './responses/booking.response.js';


@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Returns(BookingDetails)
  @Post()
  @Roles(Role.Customer)
  async createBooking(
    @Body() booking: CreateBookingDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<FullBooking> {
    return await this.bookingsService.createBooking(booking, user);
  }

  
  @ReturnsPage(BookingRow)
  @Get('me')
  @Roles(Role.Customer)
  async getMyBookings(
    @Query() query: BookingQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return await this.bookingsService.getMyBookings(query, user);
  }

  @ReturnsPage(BookingRow)
  @Get()
  @Roles(Role.Admin, Role.Organizer)
  async getAllBookings(
    @Query() query: BookingQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return await this.bookingsService.getAllBookings(query, user);
  }

  @Returns(BookingDetails)
  @Get(':id')
  @Roles(Role.Customer, Role.Organizer, Role.Admin)
  async getBookingById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ): Promise<FullBooking> {
    return await this.bookingsService.getBookingById(id, user);
  }

  @ReturnsMessage()
  @Patch(':id/cancel')
  @Roles(Role.Customer, Role.Admin)
  @SkipAudit()
  async cancelBooking(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.bookingsService.cancelBooking(id, user, context);
  }

  @ReturnsMessage()
  @Delete(':id')
  @Roles(Role.Customer, Role.Admin)
  async deleteBooking(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ): Promise<string> {
    return await this.bookingsService.deleteBooking(id, user);
  }
}
