import { accountLocalStorage } from '@/services/account-context';
export type VehicleVipLevel = 0 | 1 | 2 | 3 | 4;

export interface VehicleVipRule {
  level: VehicleVipLevel;
  name: string;
  balanceMin: number;
  balanceMax: number | null;
  sequenceSize: number;
  dailyResets: number;
  grossProfitRate: number;
  platformChargeRate: number;
  logisticsChargeRate: number;
  balanceUsageMin: number;
  balanceUsageMax: number;
  color: string;
}

export interface VehicleProfitBreakdown {
  vehiclePrice: number;
  grossProfit: number;
  platformFee: number;
  logisticsFee: number;
  netProfit: number;
  payout: number;
  grossProfitRate: number;
  platformFeeRate: number;
  logisticsFeeRate: number;
}

export type ProfitMode = 'percentage' | 'fixed';

export interface VipProfitSetting {
  level: VehicleVipLevel;
  mode: ProfitMode;
  percentage: number;
  fixedAmount: number;
  platformCharge: number;
  logisticsCharge: number;
}

export interface ProfitPolicy {
  mode: ProfitMode;
  vipLevels: VipProfitSetting[];
}

export const MINIMUM_WORKING_BALANCE = 50;

export const VEHICLE_VIP_RULES: VehicleVipRule[] = [
  {
    level: 0,
    name: 'Starter Promoter',
    balanceMin: 50,
    balanceMax: 499,
    sequenceSize: 10,
    dailyResets: 3,
    grossProfitRate: 0.004,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.60,
    balanceUsageMax: 0.95,
    color: '#8e8e93',
  },
  {
    level: 1,
    name: 'Verified Promoter',
    balanceMin: 500,
    balanceMax: 1999,
    sequenceSize: 15,
    dailyResets: 3,
    grossProfitRate: 0.005,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.30,
    balanceUsageMax: 0.70,
    color: '#c8a45c',
  },
  {
    level: 2,
    name: 'Advanced Promoter',
    balanceMin: 2000,
    balanceMax: 4999,
    sequenceSize: 20,
    dailyResets: 3,
    grossProfitRate: 0.006,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.75,
    balanceUsageMax: 0.95,
    color: '#5856d6',
  },
  {
    level: 3,
    name: 'Senior Promoter',
    balanceMin: 5000,
    balanceMax: 9999,
    sequenceSize: 25,
    dailyResets: 3,
    grossProfitRate: 0.008,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.60,
    balanceUsageMax: 0.95,
    color: '#007aff',
  },
  {
    level: 4,
    name: 'Elite Promoter',
    balanceMin: 10000,
    balanceMax: null,
    sequenceSize: 35,
    dailyResets: 3,
    grossProfitRate: 0.01,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.60,
    balanceUsageMax: 0.95,
    color: '#ff9500',
  },
];

export function normalizeVehicleVipRules(value: unknown): VehicleVipRule[] {
  const source = Array.isArray(value) ? value : [];
  return VEHICLE_VIP_RULES.map((fallback) => {
    const candidate = source.find((item: any) => Number(item?.level) === fallback.level) as any;
    const legacyCandidate = isLegacyVipCandidate(candidate, fallback.level);
    return {
      ...fallback,
      name: normalizePromoterLevelName(candidate?.name, fallback.name),
      balanceMin: legacyCandidate ? fallback.balanceMin : clampMoney(candidate?.minTrade ?? candidate?.balanceMin, fallback.balanceMin),
      balanceMax: legacyCandidate ? fallback.balanceMax : normalizeBalanceMax(candidate?.maxTrade ?? candidate?.balanceMax, fallback.balanceMax),
      sequenceSize: legacyCandidate ? fallback.sequenceSize : normalizeSequenceSize(candidate?.maxDailyOrders ?? candidate?.sequenceSize, fallback.sequenceSize),
      dailyResets: legacyCandidate ? fallback.dailyResets : clampInteger(candidate?.dailyResets, fallback.dailyResets, 1, 10),
      grossProfitRate: legacyCandidate ? fallback.grossProfitRate : clampMoneyRate(candidate?.grossProfitRate, fallback.grossProfitRate),
      platformChargeRate: 0,
      logisticsChargeRate: 0,
      balanceUsageMin: legacyCandidate ? fallback.balanceUsageMin : clampUnitRate(candidate?.balanceUsageMin, fallback.balanceUsageMin),
      balanceUsageMax: legacyCandidate ? fallback.balanceUsageMax : clampUnitRate(candidate?.balanceUsageMax, fallback.balanceUsageMax),
      color: String(candidate?.color || fallback.color),
    };
  });
}

function normalizeSequenceSize(value: unknown, fallback: number): number {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed <= 1) return fallback;
  return Math.max(2, Math.min(100, parsed));
}

function normalizePromoterLevelName(value: unknown, fallback: string): string {
  const raw = String(value || '').trim();
  if (!raw) return fallback;
  const legacy = new Set(['starter', 'gold', 'elite', 'prime', 'executive']);
  return legacy.has(raw.toLowerCase()) ? fallback : raw;
}

function isLegacyVipCandidate(candidate: any, level: number): boolean {
  if (!candidate || typeof candidate !== 'object') return false;
  const legacyMinimums = [0, 501, 5001, 25001, 100001];
  const legacyNames = ['starter', 'gold', 'elite', 'prime', 'executive'];
  const name = String(candidate?.name || '').trim().toLowerCase();
  const min = Number(candidate?.minTrade ?? candidate?.balanceMin);
  return legacyNames[level] === name && min === legacyMinimums[level];
}

export function getStoredVehicleVipRules(): VehicleVipRule[] {
  if (typeof localStorage === 'undefined') return VEHICLE_VIP_RULES;
  try {
    const settings = JSON.parse(accountLocalStorage.getItem('mf_platform_settings') || '{}');
    return normalizeVehicleVipRules(settings?.vipLevels);
  } catch {
    return VEHICLE_VIP_RULES;
  }
}

export const DEFAULT_PROFIT_POLICY: ProfitPolicy = {
  mode: 'percentage',
  vipLevels: VEHICLE_VIP_RULES.map((rule) => ({
    level: rule.level,
    mode: 'percentage',
    percentage: rule.grossProfitRate * 100,
    fixedAmount: [2, 5, 10, 20, 40][rule.level] || 0,
    platformCharge: 0,
    logisticsCharge: 0,
  })),
};

export function getVehicleVipRule(level: number, rules: VehicleVipRule[] = getStoredVehicleVipRules()): VehicleVipRule {
  return rules.find((rule) => rule.level === level) || rules[0] || VEHICLE_VIP_RULES[0];
}

export function getEligibleVipLevelForBalance(balance: number): VehicleVipLevel {
  const safeBalance = Math.max(0, Number(balance) || 0);
  const matched = [...getStoredVehicleVipRules()]
    .reverse()
    .find((rule) => safeBalance >= rule.balanceMin && (rule.balanceMax === null || safeBalance <= rule.balanceMax));
  return matched?.level || 0;
}

export function canStartVehicleOrder(balance: number): { allowed: boolean; reason: string } {
  const safeBalance = Number(balance) || 0;
  if (safeBalance < 0) {
    return {
      allowed: false,
      reason: 'A required balance is active. Add funds before continuing your promoter campaigns.',
    };
  }
  if (safeBalance < MINIMUM_WORKING_BALANCE) {
    return {
      allowed: false,
      reason: `A minimum balance of $${MINIMUM_WORKING_BALANCE} is required to start vehicle campaigns.`,
    };
  }
  return { allowed: true, reason: 'Ready' };
}

export function getStoredProfitPolicy(): ProfitPolicy {
  if (typeof localStorage === 'undefined') return DEFAULT_PROFIT_POLICY;
  try {
    const settings = JSON.parse(accountLocalStorage.getItem('mf_platform_settings') || '{}');
    return normalizeProfitPolicy(settings?.profitPolicy);
  } catch {
    return DEFAULT_PROFIT_POLICY;
  }
}

export function normalizeProfitPolicy(value: unknown): ProfitPolicy {
  const source = value && typeof value === 'object'
    ? value as Partial<ProfitPolicy>
    : {};
  const mode: ProfitMode = source.mode === 'fixed' ? 'fixed' : 'percentage';
  const incoming = Array.isArray(source.vipLevels) ? source.vipLevels : [];

  return {
    mode,
    vipLevels: DEFAULT_PROFIT_POLICY.vipLevels.map((fallback) => {
      const candidate = incoming.find((item) => Number(item?.level) === fallback.level);
      return {
        level: fallback.level,
        mode: candidate?.mode === 'fixed' || candidate?.mode === 'percentage'
          ? candidate.mode
          : mode,
        percentage: clampMoneyRate(candidate?.percentage, fallback.percentage),
        fixedAmount: clampMoney(candidate?.fixedAmount, fallback.fixedAmount),
        platformCharge: 0,
        logisticsCharge: 0,
      };
    }),
  };
}

export function calculateVehicleOrderProfit(
  vehiclePrice: number,
  vipLevel: number,
  policy: ProfitPolicy = getStoredProfitPolicy(),
): VehicleProfitBreakdown {
  const rule = getVehicleVipRule(vipLevel);
  const safePrice = Math.max(0, Number(vehiclePrice) || 0);
  const normalizedPolicy = normalizeProfitPolicy(policy);
  const vipProfit = normalizedPolicy.vipLevels.find((item) => item.level === rule.level)
    || DEFAULT_PROFIT_POLICY.vipLevels[rule.level];
  const isFixed = vipProfit.mode === 'fixed';
  const grossProfitRate = isFixed ? 0 : vipProfit.percentage / 100;
  const grossProfit = isFixed
    ? roundMoney(vipProfit.fixedAmount)
    : roundMoney(safePrice * grossProfitRate);
  const platformFee = 0;
  const logisticsFee = 0;
  const netProfit = grossProfit;

  return {
    vehiclePrice: safePrice,
    grossProfit,
    platformFee,
    logisticsFee,
    netProfit,
    payout: roundMoney(safePrice + netProfit),
    grossProfitRate: isFixed ? 0 : vipProfit.percentage,
    platformFeeRate: 0,
    logisticsFeeRate: 0,
  };
}

export function getProjectedBalanceAfterVehicleBuy(currentBalance: number, vehiclePrice: number): number {
  return roundMoney((Number(currentBalance) || 0) - (Number(vehiclePrice) || 0));
}

export function getVehicleSequencePositions(vipLevel: number): number[] {
  const rule = getVehicleVipRule(vipLevel);
  return Array.from({ length: rule.sequenceSize }, (_, index) => index + 1);
}

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function clampMoneyRate(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(100, Math.max(0, parsed)) : fallback;
}

function clampUnitRate(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : fallback;
}

function clampMoney(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(1_000_000, Math.max(0, roundMoney(parsed))) : fallback;
}

function normalizeBalanceMax(value: unknown, fallback: number | null): number | null {
  if (value === null) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  if (parsed >= 999_999_999) return null;
  return Math.min(1_000_000, Math.max(0, Math.round(parsed)));
}

function clampInteger(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = Math.floor(Number(value));
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}
