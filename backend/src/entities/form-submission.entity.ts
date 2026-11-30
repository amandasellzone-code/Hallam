import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('form_submissions')
export class FormSubmission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'form_type' })
  formType: string;

  @Column({ default: 'new' })
  status: string;

  @Column({ name: 'full_name', default: '' })
  fullName: string;

  @Column({ default: '' })
  email: string;

  @Column({ default: '' })
  phone: string;

  @Column({ default: '' })
  country: string;

  @Column({ type: 'text', default: '{}' })
  payload: string;

  @Column({ name: 'admin_notes', type: 'text', default: '' })
  adminNotes: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
