import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import type { Users } from '../../users/entities/users.entity.js';

@Entity('sessions')
@Index('idx_sessions_user_id', ['user'])
export class Sessions {
  @PrimaryColumn({
    name: 'id',
    type: 'uuid',
  })
  id: string;

  @ManyToOne('Users', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'user_id',
  })
  user: Users;

  @Column({
    name: 'token_hash',
    type: 'varchar',
    length: 64,
    nullable: false,
  })
  tokenHash: string;

  @Column({
    name: 'previous_token_hash',
    type: 'varchar',
    length: 64,
    nullable: true,
  })
  previousTokenHash: string | null;

  @Column({
    name: 'refreshed_at',
    type: 'timestamptz',
    nullable: false,
  })
  refreshedAt: Date;

  @Column({
    name: 'expires_at',
    type: 'timestamptz',
    nullable: false,
  })
  expiresAt: Date;

  @Column({
    name: 'created_at',
    type: 'timestamptz',
    nullable: false,
  })
  createdAt: Date;
}
