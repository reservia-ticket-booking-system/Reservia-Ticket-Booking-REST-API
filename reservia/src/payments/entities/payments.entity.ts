import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Bookings } from '../../bookings/entities/bookings.entity.js';
import { PaymentMethod } from '../../common/enums/payment-method.enum.js';
import { PaymentStatus } from '../../common/enums/payment-status.enum.js';
import { decimalAsNumber } from '../../common/decimal.transformer.js';

@Entity('payments')
@Index('idx_payments_booking_status', ['booking', 'status'])
@Index('idx_payments_status_paid_at', ['status', 'paidAt'])
@Index('uq_payments_transaction_id', ['transactionId'], {
  unique: true,
  where: `"status" <> 'rejected'`,
})
@Check('"amount" >= 0')
export class Payments {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne('Bookings', (booking: Bookings) => booking.payments, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'booking_id',
  })
  booking: Bookings;

  @Column({
    name: 'amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalAsNumber,
    nullable: false,
  })
  amount: number;

  @Column({
    name: 'payment_method',
    type: 'varchar',
    length: 20,
    nullable: false,
  })
  paymentMethod: PaymentMethod;

  @Column({
    name: 'transaction_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  transactionId: string | null;

  @Column({
    name: 'sender_number',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  senderNumber: string | null;

  @Column({
    name: 'note',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  note: string | null;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 20,
    nullable: false,
  })
  status: PaymentStatus;

  @Column({
    name: 'paid_at',
    type: 'timestamptz',
    nullable: true,
  })
  paidAt: Date | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
  })
  updatedAt: Date;
}
