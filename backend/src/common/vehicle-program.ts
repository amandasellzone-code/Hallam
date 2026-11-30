export const MINIMUM_WORKING_BALANCE = 50;

export const VIP_BALANCE_REQUIREMENTS: Record<number, number> = {
  0: 50,
  1: 500,
  2: 2000,
  3: 5000,
  4: 10000,
};

export interface VehicleVipRule {
  level: number;
  balanceMin: number;
  balanceMax: number | null;
  sequenceSize: number;
  dailyResets: number;
  grossProfitRate: number;
  platformChargeRate: number;
  logisticsChargeRate: number;
  balanceUsageMin: number;
  balanceUsageMax: number;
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
  level: number;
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

export const VEHICLE_VIP_RULES: VehicleVipRule[] = [
  { level: 0, balanceMin: 50, balanceMax: 499, sequenceSize: 10, dailyResets: 3, grossProfitRate: 0.004, platformChargeRate: 0, logisticsChargeRate: 0, balanceUsageMin: 0.60, balanceUsageMax: 0.95 },
  { level: 1, balanceMin: 500, balanceMax: 1999, sequenceSize: 15, dailyResets: 3, grossProfitRate: 0.005, platformChargeRate: 0, logisticsChargeRate: 0, balanceUsageMin: 0.30, balanceUsageMax: 0.70 },
  { level: 2, balanceMin: 2000, balanceMax: 4999, sequenceSize: 20, dailyResets: 3, grossProfitRate: 0.006, platformChargeRate: 0, logisticsChargeRate: 0, balanceUsageMin: 0.75, balanceUsageMax: 0.95 },
  { level: 3, balanceMin: 5000, balanceMax: 9999, sequenceSize: 25, dailyResets: 3, grossProfitRate: 0.008, platformChargeRate: 0, logisticsChargeRate: 0, balanceUsageMin: 0.60, balanceUsageMax: 0.95 },
  { level: 4, balanceMin: 10000, balanceMax: null, sequenceSize: 35, dailyResets: 3, grossProfitRate: 0.01, platformChargeRate: 0, logisticsChargeRate: 0, balanceUsageMin: 0.60, balanceUsageMax: 0.95 },
];

export function normalizeVipProgram(value: unknown): VehicleVipRule[] {
  const incoming = Array.isArray(value) ? value : [];
  return VEHICLE_VIP_RULES.map((fallback) => {
    const candidate = incoming.find((item: any) => Number(item?.level) === fallback.level) as any;
    const legacyCandidate = isLegacyVipCandidate(candidate, fallback.level);
    return {
      ...fallback,
      balanceMin: legacyCandidate ? fallback.balanceMin : clampMoney(candidate?.minTrade ?? candidate?.balanceMin, fallback.balanceMin),
      balanceMax: legacyCandidate ? fallback.balanceMax : normalizeBalanceMax(candidate?.maxTrade ?? candidate?.balanceMax, fallback.balanceMax),
      sequenceSize: legacyCandidate ? fallback.sequenceSize : normalizeSequenceSize(candidate?.maxDailyOrders ?? candidate?.sequenceSize, fallback.sequenceSize),
      dailyResets: legacyCandidate ? fallback.dailyResets : clampInteger(candidate?.dailyResets, fallback.dailyResets, 1, 10),
      grossProfitRate: legacyCandidate ? fallback.grossProfitRate : clampMoneyRate(candidate?.grossProfitRate, fallback.grossProfitRate),
      platformChargeRate: 0,
      logisticsChargeRate: 0,
      balanceUsageMin: legacyCandidate ? fallback.balanceUsageMin : clampUnitRate(candidate?.balanceUsageMin, fallback.balanceUsageMin),
      balanceUsageMax: legacyCandidate ? fallback.balanceUsageMax : clampUnitRate(candidate?.balanceUsageMax, fallback.balanceUsageMax),
    };
  });
}

function normalizeSequenceSize(value: unknown, fallback: number): number {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed <= 1) return fallback;
  return Math.max(2, Math.min(100, parsed));
}

function isLegacyVipCandidate(candidate: any, level: number): boolean {
  if (!candidate || typeof candidate !== 'object') return false;
  const legacyMinimums = [0, 501, 5001, 25001, 100001];
  const legacyNames = ['starter', 'gold', 'elite', 'prime', 'executive'];
  const name = String(candidate?.name || '').trim().toLowerCase();
  const min = Number(candidate?.minTrade ?? candidate?.balanceMin);
  return legacyNames[level] === name && min === legacyMinimums[level];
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

export function getVehicleVipRule(level: number): VehicleVipRule {
  return VEHICLE_VIP_RULES.find((rule) => rule.level === level) || VEHICLE_VIP_RULES[0];
}

export function getVehicleVipRuleFromProgram(level: number, vipProgram: unknown): VehicleVipRule {
  const rules = normalizeVipProgram(vipProgram);
  return rules.find((rule) => rule.level === level) || rules[0] || getVehicleVipRule(level);
}

export function getMinimumBalanceForVip(level: number): number {
  return VIP_BALANCE_REQUIREMENTS[level] ?? Number.POSITIVE_INFINITY;
}

export function getMinimumBalanceForVipFromProgram(level: number, vipProgram: unknown): number {
  return getVehicleVipRuleFromProgram(level, vipProgram).balanceMin;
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
  policy: ProfitPolicy = DEFAULT_PROFIT_POLICY,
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
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed >= 999_999_999) return fallback;
  return Math.max(0, roundMoney(parsed));
}

function clampInteger(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = Math.floor(Number(value));
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}
