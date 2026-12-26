import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { StatsQueryDto } from './dtos/stats-query.dto.js';
import { StatsCache } from './stats-cache.service.js';
import { StatsService } from './stats.service.js';
import { Returns } from '../common/decorators/returns.decorator.js';
import {
  AdminStats,
  CustomerStats,
  OrganizerStats,
} from './responses/stats.response.js';

@Controller('stats')
export class StatsController {
  constructor(
    private readonly statsService: StatsService,
    private readonly cache: StatsCache,
  ) {}

  @Returns(AdminStats)
  @Get('admin')
  @Roles(Role.Admin)
  async getAdminStats(@Query() query: StatsQueryDto) {
    const days = query.days ?? 14;
    return await this.cache.get(`admin:${days}`, () =>
      this.statsService.getAdminStats(days),
    );
  }

  @Returns(OrganizerStats)
  @Get('organizer')
  @Roles(Role.Organizer)
  async getOrganizerStats(
    @Query() query: StatsQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const days = query.days ?? 14;
    return await this.cache.get(`organizer:${user.id}:${days}`, () =>
      this.statsService.getOrganizerStats(user.id, days),
    );
  }

  @Returns(CustomerStats)
  @Get('me')
  @Roles(Role.Customer)
  async getMyStats(@CurrentUser() user: JwtPayload) {
    return await this.statsService.getCustomerStats(user.id);
  }
}
