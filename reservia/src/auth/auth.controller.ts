import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
} from '@nestjs/common';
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
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { JwtPayload } from './jwt.strategy.js';
import { StrictRateLimit } from '../security/strict-rate-limit.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  @StrictRateLimit()
  @Public()
  @Post('register')
  async register(@Body() user: RegisterDto): Promise<Users> {
    return await this.emailVerificationService.register(user);
  }

  @StrictRateLimit()
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto): Promise<{ accessToken: string }> {
    return await this.authService.login(loginDto);
  }

  @StrictRateLimit()
  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(
    @Body() body: VerifyEmailDto,
  ): Promise<{ accessToken: string }> {
    return await this.authService.verifyEmail(body.email, body.code);
  }

  @StrictRateLimit()
  @Public()
  @Post('resend-code')
  @HttpCode(HttpStatus.OK)
  resendCode(@Body() body: ForgotPasswordDto): string {
    return this.emailVerificationService.resend(body.email);
  }

  @StrictRateLimit()
  @Public()
  @Post('google')
  @HttpCode(HttpStatus.OK)
  async loginWithGoogle(
    @Body() body: GoogleLoginDto,
  ): Promise<{ accessToken: string }> {
    return await this.authService.loginWithGoogle(body.idToken);
  }

  @StrictRateLimit()
  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() body: ForgotPasswordDto): string {
    return this.passwordResetService.requestReset(body.email);
  }

  @StrictRateLimit()
  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() body: ResetPasswordDto): Promise<string> {
    return await this.passwordResetService.resetPassword(
      body.token,
      body.newPassword,
    );
  }

  @Get('me')
  async getProfile(@CurrentUser() user: JwtPayload): Promise<Users> {
    return await this.authService.getProfile(user.id);
  }

  @Patch('me')
  async updateProfile(
    @CurrentUser() user: JwtPayload,
    @Body() profile: UpdateProfileDto,
  ): Promise<Users> {
    return await this.authService.updateProfile(user.id, profile);
  }

  @StrictRateLimit()
  @Patch('change-password')
  async changePassword(
    @CurrentUser() user: JwtPayload,
    @Body() passwords: ChangePasswordDto,
  ): Promise<string> {
    return await this.authService.changePassword(user.id, passwords);
  }
}
