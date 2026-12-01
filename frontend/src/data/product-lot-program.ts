import { accountLocalStorage } from '@/services/account-context';

export type ProductVipLevel = 0 | 1 | 2 | 3 | 4;

export interface ProductVipRule {
  level: ProductVipLevel;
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
  /** Admin de reference : "% Commission Per Data". */
  commissionPerDataRate: number;
  /** Admin de reference : "% Ref Commission Per Data". */
  refCommissionPerDataRate: number;
  /** Admin de reference : "Set Of Data Per Day". */
  setOfDataPerDay: number;
  /** Admin de reference : "Data Limit Per Set". */
  dataLimitPerSet: number;
  /** Admin de reference : "Daily Withdrawal Limit". */
  dailyWithdrawalLimit: number;
  /** Admin de reference : "Withdrawal Fees". */
  withdrawalFees: number;
}

export interface ProductProfitBreakdown {
  productPrice: number;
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
  level: ProductVipLevel;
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

/**
 * Programme Hallam Station : 5 niveaux 0..4.
 * 0 = niveau de base "Starter Partner" (seuil minimal 50),
 * 1 = Bronze, 2 = Silver, 3 = Gold, 4 = Diamond.
 * Seuils et taux issus de l'admin de reference (VIP Table).
 */
export const PRODUCT_VIP_RULES: ProductVipRule[] = [
  {
    level: 0,
    name: 'Starter Partner',
    balanceMin: 50,
    balanceMax: 99,
    sequenceSize: 10,
    dailyResets: 3,
    grossProfitRate: 0.004,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.60,
    balanceUsageMax: 0.95,
    color: '#878385',
    commissionPerDataRate: 0,
    refCommissionPerDataRate: 0,
    setOfDataPerDay: 3,
    dataLimitPerSet: 40,
    dailyWithdrawalLimit: 2,
    withdrawalFees: 0,
  },
  {
    level: 1,
    name: 'Bronze',
    balanceMin: 100,
    balanceMax: 499,
    sequenceSize: 15,
    dailyResets: 3,
    grossProfitRate: 0.005,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.30,
    balanceUsageMax: 0.70,
    color: '#c9a227',
    commissionPerDataRate: 0.005,
    refCommissionPerDataRate: 0.0025,
    setOfDataPerDay: 3,
    dataLimitPerSet: 40,
    dailyWithdrawalLimit: 2,
    withdrawalFees: 0,
  },
  {
    level: 2,
    name: 'Silver',
    balanceMin: 500,
    balanceMax: 1799,
    sequenceSize: 20,
    dailyResets: 2,
    grossProfitRate: 0.015,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.75,
    balanceUsageMax: 0.95,
    color: '#a7a5a7',
    commissionPerDataRate: 0.015,
    refCommissionPerDataRate: 0.005,
    setOfDataPerDay: 2,
    dataLimitPerSet: 40,
    dailyWithdrawalLimit: 3,
    withdrawalFees: 0,
  },
  {
    level: 3,
    name: 'Gold',
    balanceMin: 1800,
    balanceMax: 4999,
    sequenceSize: 25,
    dailyResets: 2,
    grossProfitRate: 0.02,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.60,
    balanceUsageMax: 0.95,
    color: '#ffd700',
    commissionPerDataRate: 0.02,
    refCommissionPerDataRate: 0.02,
    setOfDataPerDay: 2,
    dataLimitPerSet: 45,
    dailyWithdrawalLimit: 2,
    withdrawalFees: 0,
  },
  {
    level: 4,
    name: 'Diamond',
    balanceMin: 5000,
    balanceMax: null,
    sequenceSize: 35,
    dailyResets: 3,
    grossProfitRate: 0.025,
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: 0.60,
    balanceUsageMax: 0.95,
    color: '#06daf6',
    commissionPerDataRate: 0.025,
    refCommissionPerDataRate: 0.002,
    setOfDataPerDay: 3,
    dataLimitPerSet: 60,
    dailyWithdrawalLimit: 2,
    withdrawalFees: 0,
  },
];

export function normalizeProductVipRules(value: unknown): ProductVipRule[] {
  const source = Array.isArray(value) ? value : [];
  return PRODUCT_VIP_RULES.map((fallback) => {
    const candidate = source.find((item: any) => Number(item?.level) === fallback.level) as any;
    const legacyCandidate = isLegacyVipCandidate(candidate, fallback.level);
    return {
      ...fallback,
      name: normalizePartnerLevelName(candidate?.name, fallback.name),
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

function normalizePartnerLevelName(value: unknown, fallback: string): string {
  const raw = String(value || '').trim();
  if (!raw) return fallback;
  const legacy = new Set(['starter', 'gold', 'elite', 'prime', 'executive']);
  return legacy.has(raw.toLowerCase()) ? fallback : raw;
}

const LEGACY_LEVEL_NAMES = ['starter', 'gold', 'elite', 'prime', 'executive'];
const LEGACY_LEVEL_MINIMUMS = [0, 501, 5001, 25001, 100001];

function isLegacyVipCandidate(candidate: any, level: number): boolean {
  if (!candidate || typeof candidate !== 'object') return false;
  const name = String(candidate?.name || '').trim().toLowerCase();
  const min = Number(candidate?.minTrade ?? candidate?.balanceMin);
  return LEGACY_LEVEL_NAMES[level] === name && min === LEGACY_LEVEL_MINIMUMS[level];
}

export function getStoredProductVipRules(): ProductVipRule[] {
  if (typeof localStorage === 'undefined') return PRODUCT_VIP_RULES;
  try {
    const settings = JSON.parse(accountLocalStorage.getItem('mf_platform_settings') || '{}');
    return normalizeProductVipRules(settings?.vipLevels);
  } catch {
    return PRODUCT_VIP_RULES;
  }
}

export const DEFAULT_PROFIT_POLICY: ProfitPolicy = {
  mode: 'percentage',
  vipLevels: PRODUCT_VIP_RULES.map((rule) => ({
    level: rule.level,
    mode: 'percentage',
    percentage: rule.grossProfitRate * 100,
    fixedAmount: [2, 5, 10, 20, 40][rule.level] || 0,
    platformCharge: 0,
    logisticsCharge: 0,
  })),
};

export function getProductVipRule(level: number, rules: ProductVipRule[] = getStoredProductVipRules()): ProductVipRule {
  return rules.find((rule) => rule.level === level) || rules[0] || PRODUCT_VIP_RULES[0];
}

export function getEligibleVipLevelForBalance(balance: number): ProductVipLevel {
  const safeBalance = Math.max(0, Number(balance) || 0);
  const matched = [...getStoredProductVipRules()]
    .reverse()
    .find((rule) => safeBalance >= rule.balanceMin && (rule.balanceMax === null || safeBalance <= rule.balanceMax));
  return matched?.level || 0;
}

export function canStartProductOrder(balance: number): { allowed: boolean; reason: string } {
  const safeBalance = Number(balance) || 0;
  if (safeBalance < 0) {
    return {
      allowed: false,
      reason: 'A required balance is active. Add funds before continuing your data tasks.',
    };
  }
  if (safeBalance < MINIMUM_WORKING_BALANCE) {
    return {
      allowed: false,
      reason: `A minimum balance of $${MINIMUM_WORKING_BALANCE} is required to start data tasks.`,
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

export function calculateProductOrderProfit(
  productPrice: number,
  vipLevel: number,
  policy: ProfitPolicy = getStoredProfitPolicy(),
): ProductProfitBreakdown {
  const rule = getProductVipRule(vipLevel);
  const safePrice = Math.max(0, Number(productPrice) || 0);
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
    productPrice: safePrice,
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

export function getProjectedBalanceAfterProductBuy(currentBalance: number, productPrice: number): number {
  return roundMoney((Number(currentBalance) || 0) - (Number(productPrice) || 0));
}

export function getProductSequencePositions(vipLevel: number): number[] {
  const rule = getProductVipRule(vipLevel);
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
