import { ForbiddenException, Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { IpBlockService } from './ip-block.service.js';
import { clientIp } from './client-ip.js';

// Runs before routing, guards and controllers: a blocked IP gets 403 for
// every path.
@Injectable()
export class IpBlockMiddleware implements NestMiddleware {
  constructor(private readonly ipBlocks: IpBlockService) {}

  async use(req: Request, res: Response, next: NextFunction): Promise<void> {
    const block = await this.ipBlocks.getBlock(clientIp(req));
    if (block) {
      if (block.expiresAt) {
        const seconds = Math.ceil(
          (new Date(block.expiresAt).getTime() - Date.now()) / 1000,
        );
        res.setHeader('Retry-After', Math.max(1, seconds));
      }
      throw new ForbiddenException('Your IP address is blocked');
    }
    next();
  }
}
