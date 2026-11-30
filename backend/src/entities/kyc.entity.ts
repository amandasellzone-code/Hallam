import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('kyc_docs')
export class KycDoc {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ default: '' })
  docType: string; // passport, drivers_license, id_card

  @Column({ type: 'text', default: '' })
  personal: string; // JSON string

  @Column({ type: 'text', default: '' })
  address: string; // JSON string

  @Column({ type: 'text', default: '' })
  frontUrl: string;

  @Column({ type: 'text', default: '' })
  backUrl: string;

  @Column({ type: 'text', default: '' })
  selfieUrl: string;

  @Column({ type: 'text', default: '' })
  adminNotes: string;

  @CreateDateColumn()
  submittedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.kycDocs)
  @JoinColumn({ name: 'userId' })
  user: User;
}
