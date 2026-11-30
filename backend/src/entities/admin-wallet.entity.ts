import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('admin_wallets')
export class AdminWallet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  type: string; // crypto, mobile_money, bank

  @Column({ default: '' })
  coin: string;

  @Column({ default: '' })
  network: string;

  @Column({ default: '' })
  address: string;

  @Column({ default: '' })
  label: string;

  @Column({ default: '' })
  bankName: string;

  @Column({ default: '' })
  accountName: string;

  @Column({ default: '' })
  accountNumber: string;

  @Column({ default: '' })
  routingNumber: string;

  @Column({ default: '' })
  swiftCode: string;

  @Column({ default: '' })
  country: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}