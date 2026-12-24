import { ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { ThrottlerLimitDetail, ThrottlerRequest } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { IpBlockService } from './ip-block.service.js';
import { clientIp } from './client-ip.js';
import { isStrict } from './strict-rate-limit.decorator.js';

@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  @Inject(IpBlockService)
  private readonly ipBlocks: IpBlockService;

  @Inject(JwtService)
  private readonly jwtService: JwtService;

  @Inject(ConfigService)
  private readonly config: ConfigService;

  protected async getTracker(req: Record<string, unknown>): Promise<string> {
    return Promise.resolve(clientIp(req as unknown as Request));
  }

  protected async shouldSkip(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    return Promise.resolve(this.ipBlocks.isAllowlisted(clientIp(req)));
  }

  protected async handleRequest(details: ThrottlerRequest): Promise<boolean> {
    const req = details.context.switchToHttp().getRequest<Request>();
    const accountId =
      details.throttler.name === 'default' ? this.accountOf(req) : null;
    if (accountId === null) {
      return await super.handleRequest(details);
    }
    return await super.handleRequest({
      ...details,
      limit: Number(this.config.get('RATE_LIMIT_MAX_REQUESTS')),
      getTracker: () => `account:${accountId}`,
    });
  }

  protected async throwThrottlingException(
    context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    const http = context.switchToHttp();
    http
      .getResponse<Response>()
      .setHeader('Retry-After', Math.max(1, detail.timeToBlockExpire));
    if (isStrict(context)) {
      await this.ipBlocks.recordViolation(clientIp(http.getRequest<Request>()));
    }
    return super.throwThrottlingException(context, detail);
  }

  private accountOf(req: Request): number | null {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme.toLowerCase() !== 'bearer' || !token) {
      return null;
    }
    try {
      return this.jwtService.verify<{ id: number }>(token).id;
    } catch {
      return null;
    }
  }
}
