import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('vip_upgrades')
export class VipUpgrade {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  userEmail: string;

  @Column()
  userName: string;

  @Column({ type: 'int' })
  currentLevel: number;

  @Column({ type: 'int' })
  targetLevel: number;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  cost: number;

  @Column({ default: 'pending' })
  status: string; // pending, approved, rejected

  @Column({ default: '' })
  adminNotes: string;

  @CreateDateColumn()
  createdAt: Date;
}
