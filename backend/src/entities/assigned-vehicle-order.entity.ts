import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('assigned_vehicle_orders')
export class AssignedVehicleOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column({ default: '' })
  vehicleId: string;

  @Column()
  title: string;

  @Column({ default: 'Vehicle' })
  category: string;

  @Column({ type: 'int' })
  vipLevel: number;

  @Column({ type: 'int' })
  sequencePosition: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  overridePrice: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  projectedBalance: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  projectedNegativeBalance: number;

  @Column({ default: 'pending' })
  status: string; // pending, active, consumed, cancelled

  @Column({ type: 'text', default: '' })
  sourceUrl: string;

  @Column({ type: 'text', default: '' })
  image: string;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  metadata: Record<string, any>;

  @Column({ nullable: true })
  consumedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;
}
