export type BusinessTimeZone = 'America/New_York' | 'Europe/London';

const NORTH_AMERICAN_COUNTRIES = new Set([
  'ca',
  'can',
  'canada',
  'us',
  'usa',
  'united states',
  'united states of america',
]);

export function getBusinessTimeZone(country?: string | null): BusinessTimeZone {
  const normalized = String(country || '').trim().toLowerCase();
  return NORTH_AMERICAN_COUNTRIES.has(normalized) ? 'America/New_York' : 'Europe/London';
}

export function getKycResidenceCountry(address?: string | null): string {
  if (!address) return '';
  try {
    const parsed = JSON.parse(address);
    return String(parsed?.country || parsed?.residenceCountry || '').trim();
  } catch {
    return '';
  }
}

export function getBusinessDateKey(
  value: string | Date = new Date(),
  timeZone: BusinessTimeZone = 'Europe/London',
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addDateKeyDays(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getBusinessWeekKeys(
  value: string | Date = new Date(),
  timeZone: BusinessTimeZone = 'Europe/London',
): string[] {
  const todayKey = getBusinessDateKey(value, timeZone);
  const [year, month, day] = todayKey.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const mondayKey = addDateKeyDays(todayKey, -((weekday + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => addDateKeyDays(mondayKey, index));
}

export function getDateKeyWeekday(dateKey: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
  }).format(new Date(`${dateKey}T12:00:00.000Z`));
}
