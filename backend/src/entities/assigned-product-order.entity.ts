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

/**
 * Tache de donnees produit affectee a un membre.
 *
 * L'unite de quantite est le **DrivePoint** (le lot) : une affectee de
 * produit porte un rang de sequence, un prix et un statut.
 */
@Entity('assigned_product_orders')
export class AssignedProductOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column({ default: '' })
  productId: string;

  @Column()
  title: string;

  @Column({ default: 'PRODUCTS' })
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
