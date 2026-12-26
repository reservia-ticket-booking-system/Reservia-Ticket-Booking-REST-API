import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator.js';
import { HealthService } from './health.service.js';
import type { HealthReport } from './health.service.js';
import { Returns } from '../common/decorators/returns.decorator.js';
import { HealthResponse } from './responses/health.response.js';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Returns(HealthResponse)
  @Public()
  @Get()
  async check(): Promise<HealthReport> {
    return await this.healthService.check();
  }
}
