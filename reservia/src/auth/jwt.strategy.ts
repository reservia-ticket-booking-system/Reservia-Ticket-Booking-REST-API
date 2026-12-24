
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../users/users.service.js';

export type JwtPayload = {
  id: number;
  email: string;
  role: string;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService,private readonly usersService: UsersService,){
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payloads: JwtPayload & { iat: number }): Promise<JwtPayload> {
    const user = await this.usersService.getUserForToken(payloads.id);
    if (!user) {
      throw new UnauthorizedException('This account no longer exists');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('This account is deactivated');
    }
    if (
      user.passwordChangedAt &&
      payloads.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)
    ) {
      throw new UnauthorizedException(
        'The password was changed, please log in again',
      );
    }
    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }
}
