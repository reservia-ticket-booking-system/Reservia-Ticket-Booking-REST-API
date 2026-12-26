import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import type { TokenPayload } from 'google-auth-library';
import { ErrorCode } from '../common/enums/error-code.enum.js';

export type GoogleProfile = {
  googleId: string;
  email: string;
  name: string;
  googleOwnsEmail: boolean;
};

@Injectable()
export class GoogleTokenVerifier {
  private readonly clientId: string;
  private readonly client = new OAuth2Client();

  constructor(config: ConfigService) {
    this.clientId = config.get<string>('GOOGLE_CLIENT_ID', '');
  }

  async verify(idToken: string): Promise<GoogleProfile> {
    if (!this.clientId) {
      throw new ServiceUnavailableException('Google login is not set up', {
        errorCode: ErrorCode.GoogleLoginOff,
      });
    }
    let payload: TokenPayload | undefined;
    try {
      const ticket = await this.client.verifyIdToken({
        idToken: idToken,
        audience: this.clientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException('Google login failed', {
        errorCode: ErrorCode.GoogleLoginFailed,
      });
    }
    if (!payload?.email || !payload.email_verified) {
      throw new UnauthorizedException('Google did not confirm this email', {
        errorCode: ErrorCode.GoogleLoginFailed,
      });
    }
    const email = payload.email.toLowerCase();
    return {
      googleId: payload.sub,
      email: email,
      name: (payload.name ?? email.split('@')[0]).slice(0, 100),
      googleOwnsEmail: email.endsWith('@gmail.com') || Boolean(payload.hd),
    };
  }
}
