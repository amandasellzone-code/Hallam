export interface SalaryMilestone {
  days: number;
  amount: number;
}

export interface SalaryProgress {
  consecutiveDays: number;
  nextMilestone: SalaryMilestone | null;
  unlockedMilestones: SalaryMilestone[];
  progressPercent: number;
  paidMilestoneDays: number[];
  milestones: SalaryMilestone[];
}

export const SALARY_MILESTONES: SalaryMilestone[] = [
  { days: 4, amount: 1000 },
  { days: 10, amount: 1500 },
  { days: 20, amount: 2000 },
  { days: 30, amount: 3000 },
];

export function normalizeSalaryMilestones(value: unknown): SalaryMilestone[] {
  const source = Array.isArray(value) ? value : SALARY_MILESTONES;
  const cleaned = source
    .map((item: any) => ({
      days: Math.max(1, Math.floor(Number(item?.days) || 0)),
      amount: Math.max(0, Number(item?.amount) || 0),
    }))
    .filter(item => item.days > 0 && item.amount >= 0)
    .sort((a, b) => a.days - b.days);

  const unique = new Map<number, SalaryMilestone>();
  cleaned.forEach(item => unique.set(item.days, item));
  const milestones = Array.from(unique.values());
  return milestones.length ? milestones : SALARY_MILESTONES;
}

export function calculateSalaryProgress(
  completedDates: Array<string | Date>,
  paidMilestoneDays: number[] = [],
  timeZone: BusinessTimeZone = 'Europe/London',
  milestonesInput: unknown = SALARY_MILESTONES,
): SalaryProgress {
  const milestones = normalizeSalaryMilestones(milestonesInput);
  const completedDayKeys = new Set(
    completedDates
      .map(value => getBusinessDateKey(value, timeZone))
      .filter((value): value is string => Boolean(value)),
  );
  const consecutiveDays = countConsecutiveDays(completedDayKeys, timeZone);
  const unlockedMilestones = milestones.filter((milestone) => consecutiveDays >= milestone.days);
  const nextMilestone = milestones.find((milestone) => consecutiveDays < milestone.days) || null;
  const progressTarget = nextMilestone?.days || milestones[milestones.length - 1].days;
  const progressPercent = Math.min(100, Math.round((consecutiveDays / progressTarget) * 100));

  return {
    consecutiveDays,
    nextMilestone,
    unlockedMilestones,
    progressPercent,
    paidMilestoneDays,
    milestones,
  };
}

export function getUnpaidSalaryMilestones(progress: SalaryProgress): SalaryMilestone[] {
  const paid = new Set(progress.paidMilestoneDays);
  return progress.unlockedMilestones.filter((milestone) => !paid.has(milestone.days));
}

function countConsecutiveDays(dayKeys: Set<string>, timeZone: BusinessTimeZone): number {
  let cursor = getBusinessDateKey(new Date(), timeZone);
  let count = 0;

  while (dayKeys.has(cursor)) {
    count += 1;
    cursor = addDateKeyDays(cursor, -1);
  }

  return count;
}
import {
  addDateKeyDays,
  BusinessTimeZone,
  getBusinessDateKey,
} from './business-time';
