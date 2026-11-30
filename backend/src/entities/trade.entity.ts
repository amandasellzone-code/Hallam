import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('user_trades')
export class UserTrade {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  tradeId: string;

  @Column()
  title: string;

  @Column()
  category: string;

  @Column()
  supplierName: string;

  @Column()
  supplierCountry: string;

  @Column({ type: 'int' })
  lots: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  lotSize: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  buyPrice: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  sellPrice: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  grossProfit: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  platformFee: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  logisticsFee: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  netProfit: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  totalCost: number;

  @Column({ default: 'buying' })
  status: string; // buying, payment_pending, payment_approved, cancelled

  @Column({ default: '' })
  image: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.trades)
  @JoinColumn({ name: 'userId' })
  user: User;
}
