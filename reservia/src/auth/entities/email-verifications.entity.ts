import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Users } from '../../users/entities/users.entity.js';

@Entity('email_verifications')
export class EmailVerifications {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne('Users', {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'user_id',
  })
  user: Users;

  @Column({
    name: 'code_hash',
    type: 'varchar',
    length: 64,
    nullable: false,
  })
  codeHash: string;

  @Column({
    name: 'wrong_attempts',
    type: 'int',
    default: 0,
  })
  wrongAttempts: number;

  @Column({
    name: 'expires_at',
    type: 'timestamptz',
    nullable: false,
  })
  expiresAt: Date;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;
}
