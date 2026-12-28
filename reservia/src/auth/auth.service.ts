import {BadRequestException,ForbiddenException,Injectable,Logger,UnauthorizedException,} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { LoginAttemptsService } from './login-attempts.service.js';
import { SessionsService } from './sessions.service.js';
import type { LoginTokens } from './sessions.service.js';
import { MailService } from '../mail/mail.service.js';
import { UsersService } from '../users/users.service.js';
import { Users } from '../users/entities/users.entity.js';
import { LoginDto } from './dtos/login.dto.js';
import { UpdateProfileDto } from './dtos/update-profile.dto.js';
import { ChangePasswordDto } from './dtos/change-password.dto.js';
import { EmailVerificationService } from './email-verification.service.js';
import { GoogleLoginService } from './google-login.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AuditAction } from '../common/enums/audit-action.enum.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger('AuthService');

  constructor( private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly loginAttempts: LoginAttemptsService,
    private readonly mailService: MailService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly googleLoginService: GoogleLoginService,
    private readonly auditService: AuditService,
  ) {}

  async verifyEmail(
    email: string,
    code: string,
  ): Promise<LoginTokens> {
    return await this.sessionsService.open(
      await this.emailVerificationService.verify(email, code),
    );
  }

  async loginWithGoogle(idToken: string): Promise<LoginTokens> {
    return await this.sessionsService.open(
      await this.googleLoginService.findOrCreateUser(idToken),
    );
  }

  async login(loginDto: LoginDto, ip: string): Promise<LoginTokens> {
    const attempt = await this.loginAttempts.start(loginDto.email, ip);
    const user = await this.usersService.getUserByEmailWithPassword(
      loginDto.email,
    );
    const passMatch =
      !!user?.passwordHash &&
      (await bcrypt.compare(loginDto.password, user.passwordHash));
    if (!user || !passMatch) {
      if (user && attempt.isLast) {
        this.auditService
          .writeLog({
            userId: null,
            action: AuditAction.Update,
            entityName: 'users',
            entityId: user.id,
            newValues: { login: 'Too many wrong tries' },
            context: { ipAddress: ip, requestId: null },
          })
          .catch((error: unknown) => {
            this.logger.error(
              `Could not write audit log: ${(error as Error).message}`,
            );
          });
      }
      if (user?.isActive && attempt.isLast) {
        void this.mailService.sendLoginLocked({
          to: user.email,
          name: user.name,
          minutes: this.loginAttempts.lockMinutes,
        });
      }
      throw new UnauthorizedException('Invalid email or password', {
        errorCode: ErrorCode.WrongLogin,
      });
    }
    await this.loginAttempts.succeed(loginDto.email, ip);

    if (!user.isActive) {
      throw new UnauthorizedException('This account is deactivated', {
        errorCode: ErrorCode.AccountDisabled,
      });
    }

    if (!user.emailVerifiedAt) {
      throw new ForbiddenException('Please verify your email first', {
        errorCode: ErrorCode.EmailNotVerified,
      });
    }

    return await this.sessionsService.open(user);
  }

  async getProfile(id: number): Promise<Users> {
    return await this.usersService.getUserById(id);
  }

  async updateProfile(id: number, profile: UpdateProfileDto): Promise<Users> {
    return await this.usersService.updateProfile(id, profile);
  }

  async changePassword(id: number,passwords: ChangePasswordDto,):Promise<string>
  {
    const usr = await this.usersService.getUserById(id);
    const user = await this.usersService.getUserByEmailWithPassword(usr.email);
    if (!user) {
      throw new UnauthorizedException('This account no longer exists', {
        errorCode: ErrorCode.SessionEnded,
      });
    }

    if (!user.passwordHash) {
      throw new BadRequestException(
        'This account uses Google login; set a password with forgot password',
        { errorCode: ErrorCode.NoPasswordSet },
      );
    }

    const passMatch = await bcrypt.compare(
      passwords.currentPassword,
      user.passwordHash,
    );
    if (!passMatch) {
      throw new BadRequestException('Current password is incorrect', {
        errorCode: ErrorCode.WrongPassword,
      });
    }
    if (passwords.currentPassword === passwords.newPassword) {
      throw new BadRequestException(
        'newPassword must be different from currentPassword',
        { errorCode: ErrorCode.SamePassword },
      );
    }

    await this.usersService.updateUser(
      id,
      { password: passwords.newPassword },
      id,
    );
    return 'Password changed successfully';
  }

  
}