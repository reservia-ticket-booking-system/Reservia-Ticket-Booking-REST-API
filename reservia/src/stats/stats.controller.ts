import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import { StatsQueryDto } from './dtos/stats-query.dto.js';
import { StatsService } from './stats.service.js';

@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('admin')
  @Roles(Role.Admin)
  async getAdminStats(@Query() query: StatsQueryDto) {
    return await this.statsService.getAdminStats(query.days ?? 14);
  }

  @Get('organizer')
  @Roles(Role.Organizer)
  async getOrganizerStats(
    @Query() query: StatsQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return await this.statsService.getOrganizerStats(user.id, query.days ?? 14);
  }

  @Get('me')
  @Roles(Role.Customer)
  async getMyStats(@CurrentUser() user: JwtPayload) {
    return await this.statsService.getCustomerStats(user.id);
  }
}
