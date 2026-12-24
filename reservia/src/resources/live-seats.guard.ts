import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { ResourcesService } from './resources.service.js';
import { SeatFeed } from './seat-feed.service.js';

@Injectable()
export class LiveSeatsGuard implements CanActivate {
  constructor(
    private readonly resourcesService: ResourcesService,
    private readonly seatFeed: SeatFeed,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    if (this.seatFeed.isFull(request.ip ?? '')) {
      throw new HttpException(
        'Too many live seat maps are open from this address',
        HttpStatus.TOO_MANY_REQUESTS,
        { errorCode: ErrorCode.TooManyLiveMaps },
      );
    }
    const id = Number(request.params.id);
    if (Number.isInteger(id)) {
      await this.resourcesService.getResourceById(id);
    }
    return true;
  }
}
