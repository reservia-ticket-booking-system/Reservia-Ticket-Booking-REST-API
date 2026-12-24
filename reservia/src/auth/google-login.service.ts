import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { DataSource, IsNull, Not } from 'typeorm';
import { EmailVerifications } from './entities/email-verifications.entity.js';
import { GoogleTokenVerifier } from './google-token.verifier.js';
import { Users } from '../users/entities/users.entity.js';
import { MailService } from '../mail/mail.service.js';
import { Role } from '../common/enums/role.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

@Injectable()
export class GoogleLoginService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly verifier: GoogleTokenVerifier,
    private readonly mailService: MailService,
  ) {}

  async findOrCreateUser(idToken: string): Promise<Users> {
    const profile = await this.verifier.verify(idToken);

    const { user, isNew } = await this.dataSource.transaction(
      async (manager) => {
        const linked = await manager.findOneBy(Users, {
          googleId: profile.googleId,
        });
        if (linked) {
          return { user: linked, isNew: false };
        }

        const now = new Date();
        const sameEmail = await manager.findOne(Users, {
          where: { email: profile.email },
          lock: { mode: 'pessimistic_write' },
        });
        if (!sameEmail) {
          const created = await manager.save(
            manager.create(Users, {
              name: profile.name,
              email: profile.email,
              role: Role.Customer,
              passwordHash: null,
              googleId: profile.googleId,
              emailVerifiedAt: now,
              isActive: true,
            }),
          );
          return { user: created, isNew: true };
        }

        if (!sameEmail.isActive) {
          return { user: sameEmail, isNew: false };
        }
        if (!sameEmail.emailVerifiedAt) {
          await manager.update(Users, sameEmail.id, {
            name: profile.name,
            phoneNumber: null,
            passwordHash: null,
            googleId: profile.googleId,
            emailVerifiedAt: now,
          });
          await manager.delete(EmailVerifications, {
            user: { id: sameEmail.id },
          });
          return { user: sameEmail, isNew: true };
        }
        const hasOtherGoogle = await manager.exists(Users, {
          where: { id: sameEmail.id, googleId: Not(IsNull()) },
        });
        if (!profile.googleOwnsEmail || hasOtherGoogle) {
          throw new ConflictException(
            'This email already has an account, please log in with the password',
            { errorCode: ErrorCode.UsePasswordLogin },
          );
        }
        await manager.update(Users, sameEmail.id, {
          googleId: profile.googleId,
        });
        return { user: sameEmail, isNew: false };
      },
    );

    if (!user.isActive) {
      throw new UnauthorizedException('This account is deactivated', {
        errorCode: ErrorCode.AccountDisabled,
      });
    }
    if (isNew) {
      void this.mailService.sendWelcome(profile.email, profile.name);
    }
    return user;
  }
}
