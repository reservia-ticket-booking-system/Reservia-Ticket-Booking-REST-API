import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Users } from '../../users/entities/users.entity.js';
import { RequestStatus } from '../../common/enums/request-status.enum.js';
import { ResourceType } from '../../common/enums/resource-type.enum.js';

@Entity('organizer_requests')
@Index('idx_organizer_requests_user_id', ['user'])
@Index('idx_organizer_requests_status', ['status'])
@Index('uq_pending_organizer_request_per_user', ['user'], {
  unique: true,
  where: `"status" = 'pending'`,
})
export class OrganizerRequests {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne('Users', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Users;

  @Column({ name: 'organization_name', type: 'varchar', length: 100 })
  organizationName: string;

  @Column({ name: 'phone_number', type: 'varchar', length: 20 })
  phoneNumber: string;

  @Column({ name: 'event_type', type: 'varchar', length: 20 })
  eventType: ResourceType;

  @Column({ name: 'description', type: 'varchar', length: 1000 })
  description: string;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 20,
    default: RequestStatus.Pending,
  })
  status: RequestStatus;

  @Column({
    name: 'reject_reason',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  rejectReason: string | null;

  @ManyToOne('Users', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'decided_by' })
  decidedBy: Users | null;

  @Column({ name: 'decided_at', type: 'timestamptz', nullable: true })
  decidedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
