import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { UnauthorizedException } from '@nestjs/common';
import { IGNORE_BAD_LOGIN_KEY } from '../decorators/ignore-bad-login.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  private isMarked(key: string, context: ExecutionContext): boolean {
    const mark = this.reflector.getAllAndOverride<boolean>(key, [
      context.getHandler(),
      context.getClass(),
    ]);
    return mark === true;
  }

  canActivate(context: ExecutionContext) {
    if (this.isMarked(IS_PUBLIC_KEY, context)) {
      const request = context.switchToHttp().getRequest();
      if (!request.headers.authorization) {
        return true;
      }
    }
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    if (!user && this.isMarked(IGNORE_BAD_LOGIN_KEY, context)) {
      return null;
    }
    if (err || !user) {
      throw err || new UnauthorizedException();
    }
    return user;
  }
}
