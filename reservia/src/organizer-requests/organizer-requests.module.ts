import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { MailModule } from '../mail/mail.module.js';
import { OrganizerRequests } from './entities/organizer-requests.entity.js';
import { OrganizerRequestsController } from './organizer-requests.controller.js';
import { OrganizerRequestsService } from './organizer-requests.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([OrganizerRequests]),
    AuditModule,
    AuthModule,
    MailModule,
  ],
  controllers: [OrganizerRequestsController],
  providers: [OrganizerRequestsService],
})
export class OrganizerRequestsModule {}
