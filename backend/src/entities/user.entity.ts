import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { UserTrade } from './trade.entity';
import { Transaction } from './transaction.entity';
import { KycDoc } from './kyc.entity';
import { SupportTicket } from './ticket.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ default: false })
  emailVerified: boolean;

  @Column({ default: '' })
  emailVerifyTokenHash: string;

  @Column({ nullable: true })
  emailVerifyTokenExpiresAt: Date;

  @Column({ default: '' })
  pendingEmail: string;

  @Column()
  passwordHash: string;

  @Column({ default: '' })
  pendingPasswordHash: string;

  @Column({ default: '' })
  passwordChangeTokenHash: string;

  @Column({ nullable: true })
  passwordChangeTokenExpiresAt: Date;

  @Column({ default: '' })
  name: string;

  @Column({ default: '' })
  username: string;

  @Column({ default: '' })
  legalName: string;

  @Column({ default: '' })
  phone: string;

  @Column({ type: 'int', default: 0 })
  vipLevel: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  balance: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  frozenBalance: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  totalProfit: number;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  todayProfit: number;

  @Column({ type: 'int', nullable: true })
  operationsOverride: number | null;

  @Column({ type: 'int', default: 0 })
  currentSequenceCompleted: number;

  @Column({ type: 'int', default: 0 })
  currentSequenceActive: number;

  @Column({ type: 'int', default: 0 })
  currentSequenceTotal: number;

  @Column({ type: 'int', default: 1 })
  currentSequenceNumber: number;

  @Column({ default: '' })
  referralCode: string;

  @Column({ type: 'uuid', nullable: true })
  referredById: string | null;

  @Column({ default: '' })
  referralCodeUsed: string;

  @Column({ type: 'text', default: '' })
  avatar: string;

  @Column({ default: 'not_submitted' })
  kycStatus: string; // not_submitted, pending, approved, rejected, revoked

  @Column({ default: false })
  kycVerified: boolean;

  @Column({ default: false })
  isAdmin: boolean;

  @Column({ default: false })
  isDefaultTeamUser: boolean;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  twoFactorEnabled: boolean;

  @Column({ default: false })
  trainingEligible: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  mentorTrainingUsedAt: Date | null;

  @Column({ default: '' })
  mentorTrainingEndReason: string;

  @Column({ default: '' })
  twoFactorSecret: string;

  @Column({ default: '' })
  refreshTokenHash: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => UserTrade, (trade) => trade.user)
  trades: UserTrade[];

  @OneToMany(() => Transaction, (tx) => tx.user)
  transactions: Transaction[];

  @OneToMany(() => KycDoc, (kyc) => kyc.user)
  kycDocs: KycDoc[];

  @OneToMany(() => SupportTicket, (ticket) => ticket.user)
  tickets: SupportTicket[];
}
