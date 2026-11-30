import { accountLocalStorage } from '@/services/account-context';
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

export function getStoredSalaryMilestones(): SalaryMilestone[] {
  try {
    const raw = accountLocalStorage.getItem('mf_platform_settings');
    const settings = raw ? JSON.parse(raw) : null;
    return normalizeSalaryMilestones(settings?.salaryMilestones);
  } catch {
    return SALARY_MILESTONES;
  }
}

export function calculateSalaryProgress(
  completedDates: Array<string | Date>,
  paidMilestoneDays: number[] = [],
  milestonesInput: unknown = SALARY_MILESTONES,
): SalaryProgress {
  const milestones = normalizeSalaryMilestones(milestonesInput);
  const completedDayKeys = new Set(
    completedDates
      .map(toDayKey)
      .filter((value): value is string => Boolean(value))
  );
  const consecutiveDays = countConsecutiveDays(completedDayKeys);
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

export function getPaidSalaryMilestoneDaysFromTransactions(transactions: any[]): number[] {
  return transactions
    .filter((tx) => String(tx.type || '') === 'salary_bonus' && String(tx.status || '') === 'approved')
    .map((tx) => {
      const details = parseDetails(tx.details || tx.description || '');
      return Number(details.salaryMilestoneDays || details.days || 0);
    })
    .filter((days) => Number.isFinite(days) && days > 0);
}

function countConsecutiveDays(dayKeys: Set<string>): number {
  let cursor = startOfDay(new Date());
  let count = 0;

  while (dayKeys.has(toDayKey(cursor)!)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }

  return count;
}

function toDayKey(value: string | Date): string | null {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return startOfDay(date).toISOString().slice(0, 10);
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function parseDetails(raw: string): Record<string, any> {
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
