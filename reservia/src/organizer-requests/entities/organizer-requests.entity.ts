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

@Entity('organizer_requests')
@Index('idx_organizer_requests_status', ['status'])
@Index('uq_open_organizer_request_per_email', ['email'], {
  unique: true,
  where: `"decided_at" IS NULL`,
})
export class OrganizerRequests {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'organization_name', type: 'varchar', length: 100 })
  organizationName: string;

  @Column({ name: 'email', type: 'varchar', length: 150 })
  email: string;

  @Column({ name: 'phone_number', type: 'varchar', length: 20 })
  phoneNumber: string;

  @Column({ name: 'description', type: 'varchar', length: 1000 })
  description: string;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 20,
    default: RequestStatus.Unconfirmed,
  })
  status: RequestStatus;

  @Column({
    name: 'code_hash',
    type: 'varchar',
    length: 64,
    nullable: true,
    select: false,
  })
  codeHash: string | null;

  @Column({
    name: 'code_sent_at',
    type: 'timestamptz',
    nullable: true,
    select: false,
  })
  codeSentAt: Date | null;

  @Column({ name: 'wrong_codes', type: 'int', default: 0, select: false })
  wrongCodes: number;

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
