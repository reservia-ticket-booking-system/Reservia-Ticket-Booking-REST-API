import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { PasswordResetService } from './password-reset.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { EmailVerifications } from './entities/email-verifications.entity.js';
import { EmailVerificationService } from './email-verification.service.js';
import { GoogleLoginService } from './google-login.service.js';
import { GoogleTokenVerifier } from './google-token.verifier.js';
import { PasswordResets } from './entities/password-resets.entity.js';
import { UsersModule } from '../users/users.module.js';
import { MailModule } from '../mail/mail.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PasswordResets, EmailVerifications]),
    UsersModule,
    MailModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.getOrThrow('JWT_EXPIRES_IN'),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordResetService,
    EmailVerificationService,
    GoogleLoginService,
    GoogleTokenVerifier,
    JwtStrategy,
  ],
})
export class AuthModule {}
