import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

export async function isMentorAccount(repo: Repository<User>, userId: string): Promise<boolean> {
  if (process.env.MENTOR_TRAINING_ENABLED !== 'true') return false;
  const [row] = await repo.query(`SELECT EXISTS (
    SELECT 1 FROM training_mentors WHERE "accountId" = $1
    UNION ALL SELECT 1 FROM training_sessions WHERE "accountId" = $1
  ) AS mentor`, [userId]);
  return row?.mentor === true;
}
