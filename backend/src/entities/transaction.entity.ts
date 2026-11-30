import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  type: string; // deposit, withdrawal, demand_payment

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  amount: number;

  @Column({ default: 'pending' })
  status: string; // pending, approved, rejected

  @Column({ default: '' })
  method: string;

  @Column({ type: 'text', default: '' })
  details: string;

  @Column({ default: '' })
  proofUrl: string;

  @Column({ default: '' })
  txHash: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.transactions)
  @JoinColumn({ name: 'userId' })
  user: User;
}
