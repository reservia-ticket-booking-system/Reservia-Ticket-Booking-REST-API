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

@Entity('password_resets')
@Index('idx_password_resets_user_id', ['user'])
export class PasswordResets {
  @PrimaryGeneratedColumn()
  id: number;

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
    unique: true,
    nullable: false,
  })
  tokenHash: string;

  @Column({
    name: 'expires_at',
    type: 'timestamptz',
    nullable: false,
  })
  expiresAt: Date;

  @Column({
    name: 'used_at',
    type: 'timestamptz',
    nullable: true,
  })
  usedAt: Date | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;
}
