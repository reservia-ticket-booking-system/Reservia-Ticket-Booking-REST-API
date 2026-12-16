import { ForbiddenException } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { IpBlockMiddleware } from './ip-block.middleware.js';
import type { IpBlockService } from './ip-block.service.js';

describe('IpBlockMiddleware', () => {
  const setHeader = vi.fn();
  const res = { setHeader } as unknown as Response;

  it('lets a normal IP through', async () => {
    const ipBlocks = { getBlock: vi.fn(async () => null) };
    const next = vi.fn() as NextFunction;
    const mw = new IpBlockMiddleware(ipBlocks as unknown as IpBlockService);
    await mw.use({ ip: '::ffff:1.2.3.4' } as Request, res, next);
    expect(ipBlocks.getBlock).toHaveBeenCalledWith('1.2.3.4');
    expect(next).toHaveBeenCalled();
  });

  it('rejects a blocked IP with 403 and Retry-After', async () => {
    const ipBlocks = {
      getBlock: vi.fn(async () => ({
        ip: '1.2.3.4',
        reason: 'x',
        blockedBy: 'auto',
        blockedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      })),
    };
    const next = vi.fn() as NextFunction;
    const mw = new IpBlockMiddleware(ipBlocks as unknown as IpBlockService);
    await expect(
      mw.use({ ip: '1.2.3.4' } as Request, res, next),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(setHeader).toHaveBeenCalledWith('Retry-After', 60);
    expect(next).not.toHaveBeenCalled();
  });
});
