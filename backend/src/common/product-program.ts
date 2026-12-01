/**
 * Programme Hallam Station : niveaux VIP et politique de commission.
 *
 * Source de verite : la table VIP de l'admin de reference
 * (https://hallam-agency.com/admin/dashboard/memberships.php).
 *
 *   VIP Level | Minimum deposit | % Commission Per Data | % Ref Commission Per Data
 *             | Set Of Data Per Day | Data Limit Per Set | Daily Withdrawal Limit
 *   Bronze   | 100  | 0.5%  | 0.25% | 3 | 40 | 2
 *   Silver   | 500  | 1.5%  | 0.50% | 2 | 40 | 3
 *   Gold     | 1800 | 2%    | 2.00% | 2 | 45 | 2
 *   Diamond  | 5000 | 2.50% | 0.20% | 3 | 60 | 2
 *
 * Le niveau 0 est le niveau d'entree de la plateforme (seuil 50), conserve
 * pour ne casser ni `vip-badge--N`, ni `vipRequired`, ni les donnees en base.
 *
 * Le lot s'appelle **DrivePoint** : une tache de donnees produit.
 */

export const MINIMUM_WORKING_BALANCE = 50;

export const VIP_BALANCE_REQUIREMENTS: Record<number, number> = {
  0: 50,
  1: 100,
  2: 500,
  3: 1800,
  4: 5000,
};

export interface ProductVipRule {
  level: number;
  /** Nom du niveau : Starter Partner, Bronze, Silver, Gold, Diamond. */
  name: string;
  balanceMin: number;
  balanceMax: number | null;
  sequenceSize: number;
  dailyResets: number;
  /** % Commission Per Data de l'admin de reference. */
  grossProfitRate: number;
  platformChargeRate: number;
  logisticsChargeRate: number;
  balanceUsageMin: number;
  balanceUsageMax: number;
  /** % Ref Commission Per Data. */
  refCommissionPerDataRate: number;
  /** Set Of Data Per Day. */
  setOfDataPerDay: number;
  /** Data Limit Per Set. */
  dataLimitPerSet: number;
  /** Daily Withdrawal Limit. */
  dailyWithdrawalLimit: number;
  /** Withdrawal Fees. */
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
    balanceUsageMin: 0.60,
    balanceUsageMax: 0.95,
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
    refCommissionPerDataRate: 0.002,
    setOfDataPerDay: 3,
    dataLimitPerSet: 60,
    dailyWithdrawalLimit: 2,
    withdrawalFees: 0,
  },
];

const LEGACY_LEVEL_NAMES = ['starter', 'gold', 'elite', 'prime', 'executive'];
const LEGACY_LEVEL_MINIMUMS = [0, 501, 5001, 25001, 100001];

export function normalizeVipProgram(value: unknown): ProductVipRule[] {
  const incoming = Array.isArray(value) ? value : [];
  return PRODUCT_VIP_RULES.map((fallback) => {
    const candidate = incoming.find((item: any) => Number(item?.level) === fallback.level) as any;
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
    };
  });
}

function normalizePartnerLevelName(value: unknown, fallback: string): string {
  const raw = String(value || '').trim();
  if (!raw) return fallback;
  const legacy = new Set(LEGACY_LEVEL_NAMES);
  return legacy.has(raw.toLowerCase()) ? fallback : raw;
}

function isLegacyVipCandidate(candidate: any, level: number): boolean {
  if (!candidate || typeof candidate !== 'object') return false;
  const name = String(candidate?.name || '').trim().toLowerCase();
  const min = Number(candidate?.minTrade ?? candidate?.balanceMin);
  return LEGACY_LEVEL_NAMES[level] === name && min === LEGACY_LEVEL_MINIMUMS[level];
}

function normalizeSequenceSize(value: unknown, fallback: number): number {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed <= 1) return fallback;
  return Math.max(2, Math.min(100, parsed));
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

export function getProductVipRule(level: number): ProductVipRule {
  return PRODUCT_VIP_RULES.find((rule) => rule.level === level) || PRODUCT_VIP_RULES[0];
}

export function getProductVipRuleFromProgram(level: number, vipProgram: unknown): ProductVipRule {
  const rules = normalizeVipProgram(vipProgram);
  return rules.find((rule) => rule.level === level) || rules[0] || getProductVipRule(level);
}

export function getMinimumBalanceForVip(level: number): number {
  return VIP_BALANCE_REQUIREMENTS[level] ?? Number.POSITIVE_INFINITY;
}

export function getMinimumBalanceForVipFromProgram(level: number, vipProgram: unknown): number {
  return getProductVipRuleFromProgram(level, vipProgram).balanceMin;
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
  policy: ProfitPolicy = DEFAULT_PROFIT_POLICY,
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
