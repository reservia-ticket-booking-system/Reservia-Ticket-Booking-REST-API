import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { Public } from './common/decorators/public.decorator.js';
import { ReturnsMessage } from './common/decorators/returns.decorator.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @ReturnsMessage()
  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}