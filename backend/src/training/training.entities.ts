import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { createHash, createHmac, randomUUID } from 'crypto';

@Entity('training_mentors')
export class TrainingMentor {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() name: string;
  @Column({ default: '' }) experience: string;
  @Column({ type: 'decimal', precision: 2, scale: 1, default: 0 }) rating: number;
  @Column({ type: 'decimal', precision: 4, scale: 1, default: 0 }) experienceYears: number;
  @Column({ default: '' }) country: string;
  @Column({ default: 'formation' }) accountLabel: string;
  @Column({ default: true }) active: boolean;
  @Column({ type: 'uuid', unique: true }) accountId: string;
  @CreateDateColumn() createdAt: Date;
}

@Entity('training_sessions')
@Index('training_one_ongoing_per_student', ['studentId'], { unique: true, where: "status IN ('pending', 'approved', 'active', 'closing', 'completed')" })
@Index('training_one_occupant', ['mentorId'], { unique: true, where: "status IN ('approved', 'active', 'closing')" })
export class TrainingSession {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) studentId: string;
  @Column({ type: 'uuid' }) mentorId: string;
  @Column({ type: 'uuid' }) accountId: string;
  @Column({ default: 'pending' }) status: string;
  @Column({ type: 'uuid', nullable: true }) approvedBy: string | null;
  @Column({ type: 'uuid', nullable: true }) closedBy: string | null;
  @CreateDateColumn() createdAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) closedAt: Date | null;
}

@Entity('training_access_codes')
@Index('training_access_code_hash_unique', ['codeHash'], { unique: true })
@Index('training_access_code_session_idx', ['sessionId'])
export class TrainingAccessCode {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid' }) sessionId: string;
  @Column({ type: 'uuid' }) studentId: string;
  @Column({ type: 'uuid' }) mentorAccountId: string;
  @Column({ type: 'text' }) codeHash: string;
  @Column({ type: 'varchar', length: 8, default: '' }) codePreview: string;
  @Column({ default: true }) active: boolean;
  @CreateDateColumn() createdAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) revokedAt: Date | null;

  static createFor(session: TrainingSession) {
    const record = new TrainingAccessCode();
    record.id = randomUUID();
    const code = TrainingAccessCode.valueFor(record.id);
    record.sessionId = session.id;
    record.studentId = session.studentId;
    record.mentorAccountId = session.accountId;
    record.codeHash = createHash('sha256').update(code).digest('hex');
    record.codePreview = code.slice(-8);
    record.active = true;
    record.revokedAt = null;
    return record;
  }

  static valueFor(id: string) {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET is required for training codes');
    return `MF-${createHmac('sha256', secret).update(`training-code:${id}`).digest('hex').slice(0, 32).toUpperCase()}`;
  }
}
