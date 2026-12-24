import {BadRequestException,ForbiddenException,Injectable,UnauthorizedException,} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service.js';
import { Users } from '../users/entities/users.entity.js';
import { LoginDto } from './dtos/login.dto.js';
import { UpdateProfileDto } from './dtos/update-profile.dto.js';
import { ChangePasswordDto } from './dtos/change-password.dto.js';
import { EmailVerificationService } from './email-verification.service.js';
import { GoogleLoginService } from './google-login.service.js';
import { JwtPayload } from './jwt.strategy.js';

@Injectable()
export class AuthService {
  constructor( private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly googleLoginService: GoogleLoginService,
  ) {}

  async verifyEmail(
    email: string,
    code: string,
  ): Promise<{ accessToken: string }> {
    return await this.newToken(
      await this.emailVerificationService.verify(email, code),
    );
  }

  async loginWithGoogle(idToken: string): Promise<{ accessToken: string }> {
    return await this.newToken(
      await this.googleLoginService.findOrCreateUser(idToken),
    );
  }

  async login(loginDto: LoginDto): Promise<{ accessToken: string }> {
    const user = await this.usersService.getUserByEmailWithPassword(
      loginDto.email,
    );
    if (!user?.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passMatch = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );
    if (!passMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('This account is deactivated');
    }

    if (!user.emailVerifiedAt) {
      throw new ForbiddenException('Please verify your email first');
    }

    return await this.newToken(user);
  }

  private async newToken(user: Users): Promise<{ accessToken: string }> {
    const payloads: JwtPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
    return { accessToken: await this.jwtService.signAsync(payloads) };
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
      throw new UnauthorizedException('This account no longer exists');
    }

    if (!user.passwordHash) {
      throw new BadRequestException(
        'This account uses Google login; set a password with forgot password',
      );
    }

    const passMatch = await bcrypt.compare(
      passwords.currentPassword,
      user.passwordHash,
    );
    if (!passMatch) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    if (passwords.currentPassword === passwords.newPassword) {
      throw new BadRequestException(
        'newPassword must be different from currentPassword',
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