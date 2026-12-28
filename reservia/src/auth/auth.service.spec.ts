import { Test, TestingModule } from '@nestjs/testing';
import { MailService } from '../mail/mail.service.js';
import { LoginAttemptsService } from './login-attempts.service.js';
import { SessionsService } from './sessions.service.js';
import { UsersService } from '../users/users.service.js';
import { EmailVerificationService } from './email-verification.service.js';
import { GoogleLoginService } from './google-login.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: {} },
        { provide: SessionsService, useValue: {} },
        { provide: LoginAttemptsService, useValue: {} },
        { provide: MailService, useValue: {} },
        { provide: EmailVerificationService, useValue: {} },
        { provide: GoogleLoginService, useValue: {} },
        { provide: AuditService, useValue: {} },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
