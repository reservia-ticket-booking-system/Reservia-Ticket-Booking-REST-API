import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Users } from '../../users/entities/users.entity.js';
import type { Resources } from '../../resources/entities/resources.entity.js';
import type { Tickets } from '../../tickets/entities/tickets.entity.js';
import type { Payments } from '../../payments/entities/payments.entity.js';
import { BookingStatus } from '../../common/enums/booking-status.enum.js';
import { decimalAsNumber } from '../../common/decimal.transformer.js';



@Entity('bookings')
@Index('idx_bookings_user_id', ['user'])
@Index('idx_bookings_resource_id', ['resource'])
@Index('idx_bookings_status', ['status'])
@Check('"total_amount" >= 0')
export class Bookings {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne('Users', {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'user_id',
  })
  user: Users;


  @ManyToOne('Resources', {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'resource_id',
  })
  resource: Resources;

  @Column({
    name: 'total_amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalAsNumber,
    nullable: false,
  })
  totalAmount: number;


  @Column({
    name: 'status',
    type: 'varchar',
    length: 20,
    nullable: false,
    default: BookingStatus.Pending,
  })
  status: BookingStatus;

  @OneToMany('Tickets', (ticket: Tickets) => ticket.booking)
  tickets: Tickets[];

  @OneToMany('Payments', (payment: Payments) => payment.booking)
  payments: Payments[];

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
