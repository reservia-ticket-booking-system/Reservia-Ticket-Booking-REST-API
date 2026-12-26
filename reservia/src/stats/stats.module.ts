import { Module } from '@nestjs/common';
import { SecurityModule } from '../security/security.module.js';
import { StatsController } from './stats.controller.js';
import { StatsCache } from './stats-cache.service.js';
import { StatsService } from './stats.service.js';

@Module({
  imports: [SecurityModule],
  controllers: [StatsController],
  providers: [StatsService, StatsCache],
})
export class StatsModule {}
