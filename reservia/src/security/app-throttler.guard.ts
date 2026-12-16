import { ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { ThrottlerLimitDetail } from '@nestjs/throttler';
import type { Request } from 'express';
import { IpBlockService } from './ip-block.service.js';
import { clientIp } from './client-ip.js';

// The standard throttler guard, plus: every rate-limit hit counts as a
// violation, and repeated violations block the IP (see IpBlockService).
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  @Inject(IpBlockService)
  private readonly ipBlocks: IpBlockService;

  protected async getTracker(req: Record<string, unknown>): Promise<string> {
    return Promise.resolve(clientIp(req as unknown as Request));
  }

  protected async shouldSkip(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    return Promise.resolve(this.ipBlocks.isAllowlisted(clientIp(req)));
  }

  protected async throwThrottlingException(
    context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    await this.ipBlocks.recordViolation(detail.tracker);
    return super.throwThrottlingException(context, detail);
  }
}
