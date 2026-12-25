import {Check,Column,CreateDateColumn,DeleteDateColumn,Entity,Index,JoinColumn,ManyToOne,OneToMany,PrimaryGeneratedColumn,UpdateDateColumn,} from 'typeorm';
import type { Locations } from '../../locations/entities/locations.entity.js';
import type { Seats } from '../../seats/entities/seats.entity.js';
import type { Users } from '../../users/entities/users.entity.js';
import { decimalAsNumber } from '../../common/decimal.transformer.js';

@Entity('resources')
@Index('idx_resources_organizer_id', ['organizer'])
@Index('idx_resources_location_id', ['location'])
@Index('idx_resources_starts_at', ['startsAt'])
@Index('idx_resources_type', ['type'])
@Check('"ends_at" > "starts_at"')
@Check('"capacity" > 0')
@Check('"seats_per_row" > 0')
@Check('"price_per_ticket" >= 0')
export class Resources {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    name: 'name',
    type: 'varchar',
    length: 150,
    nullable: false,
  })
  name: string;

  @Column({
    name: 'description',
    type: 'text',
    nullable: true,
    select: false,
  })
  description: string | null;

  @Column({
    name: 'poster_url',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  posterUrl: string | null;

  @Column({
    name: 'type',
    type: 'varchar',
    length: 30,
    nullable: false,
  })
  type: string;

  @Column({
    name: 'starts_at',
    type: 'timestamptz',
    nullable: false,
  })
  startsAt: Date;

  @Column({
    name: 'ends_at',
    type: 'timestamptz',
    nullable: false,
  })
  endsAt: Date;

  @Column({
    name: 'seats_per_row',
    type: 'int',
    default: 10,
  })
  seatsPerRow: number;

  @Column({
    name: 'capacity',
    type: 'int',
    nullable: false,
  })
  capacity: number;

  @Column({
    name: 'price_per_ticket',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalAsNumber,
    nullable: false,
  })
  pricePerTicket: number;

  @Column({
    name: 'is_available',
    type: 'boolean',
    default: true,
  })
  isAvailable: boolean;

  @Column({
    name: 'postponed_at',
    type: 'timestamptz',
    nullable: true,
  })
  postponedAt: Date | null;

  @Column({
    name: 'cancel_requested_at',
    type: 'timestamptz',
    nullable: true,
  })
  cancelRequestedAt: Date | null;

  @Column({
    name: 'cancel_request_reason',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  cancelRequestReason: string | null;

  @Column({
    name: 'cancelled_at',
    type: 'timestamptz',
    nullable: true,
  })
  cancelledAt: Date | null;

  @Column({
    name: 'cancel_reason',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  cancelReason: string | null;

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

  @DeleteDateColumn({
    name: 'deleted_at',
    type: 'timestamptz',
  })
  deletedAt: Date;

    @ManyToOne('Users', { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'organizer_id',
  })
  organizer: Users;

  @ManyToOne('Locations', (location: Locations) => location.resources, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'location_id',
  })
  location: Locations;
    @OneToMany('Seats', (seat: Seats) => seat.resource)
  seats: Seats[];
}
