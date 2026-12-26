import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Bookings } from '../../bookings/entities/bookings.entity.js';
import { decimalAsNumber } from '../../common/decimal.transformer.js';

@Entity('online_payments')
@Index('idx_online_payments_booking_id', ['booking'])
@Index('idx_online_payments_next_check_at', ['nextCheckAt'])
@Index('uq_online_payments_transaction_id', ['transactionId'], { unique: true })
@Check('"amount" > 0')
export class OnlinePayments {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne('Bookings', { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'booking_id' })
  booking: Bookings;

  @Column({ name: 'transaction_id', type: 'varchar', length: 30 })
  transactionId: string;

  @Column({
    name: 'amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalAsNumber,
  })
  amount: number;

  @Column({ name: 'next_check_at', type: 'timestamptz', nullable: true })
  nextCheckAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
