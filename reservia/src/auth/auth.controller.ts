import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { SessionsService } from './sessions.service.js';
import {
  clearRefreshCookie,
  readRefreshCookie,
  sendTokens,
} from './refresh-cookie.js';
import { clientIp } from '../security/client-ip.js';
import { EmailVerificationService } from './email-verification.service.js';
import { VerifyEmailDto } from './dtos/verify-email.dto.js';
import { GoogleLoginDto } from './dtos/google-login.dto.js';
import { PasswordResetService } from './password-reset.service.js';
import { ForgotPasswordDto } from './dtos/forgot-password.dto.js';
import { ResetPasswordDto } from './dtos/reset-password.dto.js';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dtos/register.dto.js';
import { LoginDto } from './dtos/login.dto.js';
import { UpdateProfileDto } from './dtos/update-profile.dto.js';
import { ChangePasswordDto } from './dtos/change-password.dto.js';
import { Users } from '../users/entities/users.entity.js';
import { IgnoreBadLogin } from '../common/decorators/ignore-bad-login.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { JwtPayload } from './jwt.strategy.js';
import { StrictRateLimit } from '../security/strict-rate-limit.decorator.js';
import {
  Returns,
  ReturnsMessage,
} from '../common/decorators/returns.decorator.js';
import { AccessToken } from './responses/access-token.response.js';
import { UserResponse } from '../users/responses/user.response.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Returns(UserResponse)
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post('register')
  async register(@Body() user: RegisterDto): Promise<Users> {
    return await this.emailVerificationService.register(user);
  }

  @Returns(AccessToken)
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string }> {
    return sendTokens(
      response,
      await this.authService.login(loginDto, clientIp(request)),
    );
  }

  @Returns(AccessToken)
  @Public()
  @IgnoreBadLogin()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string }> {
    try {
      const token = readRefreshCookie(request);
      return sendTokens(response, await this.sessionsService.refresh(token));
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        clearRefreshCookie(response);
      }
      throw error;
    }
  }

  @ReturnsMessage()
  @Public()
  @IgnoreBadLogin()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser() user: JwtPayload | null,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<string> {
    await this.sessionsService.endByToken(readRefreshCookie(request));
    if (user) {
      await this.sessionsService.end(user.sessionId);
    }
    clearRefreshCookie(response);
    return 'Logged out';
  }

  @ReturnsMessage()
  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  async logoutAll(
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) response: Response,
  ): Promise<string> {
    await this.sessionsService.endAll(user.id);
    clearRefreshCookie(response);
    return 'Logged out on every device';
  }

  @Returns(AccessToken)
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(
    @Body() body: VerifyEmailDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string }> {
    return sendTokens(
      response,
      await this.authService.verifyEmail(body.email, body.code),
    );
  }

  @ReturnsMessage()
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post('resend-code')
  @HttpCode(HttpStatus.OK)
  resendCode(@Body() body: ForgotPasswordDto): string {
    return this.emailVerificationService.resend(body.email);
  }

  @Returns(AccessToken)
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post('google')
  @HttpCode(HttpStatus.OK)
  async loginWithGoogle(
    @Body() body: GoogleLoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string }> {
    return sendTokens(
      response,
      await this.authService.loginWithGoogle(body.idToken),
    );
  }

  @ReturnsMessage()
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() body: ForgotPasswordDto): string {
    return this.passwordResetService.requestReset(body.email);
  }

  @ReturnsMessage()
  @StrictRateLimit()
  @Public()
  @IgnoreBadLogin()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @Body() body: ResetPasswordDto,
    @Req() request: Request,
  ): Promise<string> {
    return await this.passwordResetService.resetPassword(
      body.token,
      body.newPassword,
      clientIp(request),
    );
  }

  @Returns(UserResponse)
  @Get('me')
  async getProfile(@CurrentUser() user: JwtPayload): Promise<Users> {
    return await this.authService.getProfile(user.id);
  }

  @Returns(UserResponse)
  @Patch('me')
  async updateProfile(
    @CurrentUser() user: JwtPayload,
    @Body() profile: UpdateProfileDto,
  ): Promise<Users> {
    return await this.authService.updateProfile(user.id, profile);
  }

  @ReturnsMessage()
  @StrictRateLimit()
  @Patch('change-password')
  async changePassword(
    @CurrentUser() user: JwtPayload,
    @Body() passwords: ChangePasswordDto,
  ): Promise<string> {
    return await this.authService.changePassword(user.id, passwords);
  }
}
