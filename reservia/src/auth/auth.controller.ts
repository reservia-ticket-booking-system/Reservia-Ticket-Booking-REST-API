import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
} from '@nestjs/common';
import { PasswordResetService } from './password-reset.service.js';
import { ForgotPasswordDto } from './dtos/forgot-password.dto.js';
import { ResetPasswordDto } from './dtos/reset-password.dto.js';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dtos/register.dto.js';
import { LoginDto } from './dtos/login.dto.js';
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
  ) {}

  @StrictRateLimit()
  @Public()
  @Post('register')
  async register(@Body() user: RegisterDto): Promise<Users> {
    return await this.authService.register(user);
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

  @StrictRateLimit()
  @Patch('change-password')
  async changePassword(
    @CurrentUser() user: JwtPayload,
    @Body() passwords: ChangePasswordDto,
  ): Promise<string> {
    return await this.authService.changePassword(user.id, passwords);
  }
}
