import { describe, expect, it } from 'vitest';
import {
  calculateProductOrderProfit,
  normalizeProductVipRules,
  normalizeProfitPolicy,
  PRODUCT_VIP_RULES,
} from './product-lot-program';

describe('product profit policy', () => {
  it('calculates percentage-based VIP profit', () => {
    const result = calculateProductOrderProfit(1000, 1, normalizeProfitPolicy({
      mode: 'percentage',
      vipLevels: [{ level: 1, percentage: 2, fixedAmount: 5 }],
    }));

    // La table VIP de l'admin de reference ne comporte aucune commission
    // plateforme ni logistique : le profit net est la commission brute.
    expect(result.netProfit).toBe(20);
    expect(result.payout).toBe(1020);
  });

  it('calculates exact fixed profit per completed data task', () => {
    const result = calculateProductOrderProfit(1000, 2, normalizeProfitPolicy({
      mode: 'fixed',
      vipLevels: [{ level: 2, percentage: 3.5, fixedAmount: 10 }],
    }));

    expect(result).toMatchObject({
      grossProfit: 10,
      platformFee: 0,
      logisticsFee: 0,
      netProfit: 10,
      payout: 1010,
    });
  });
});

describe('product VIP program normalization', () => {
  it('keeps backend balanceMax values instead of reverting to defaults', () => {
    const rules = normalizeProductVipRules([
      {
        level: 0,
        name: 'Starter Partner',
        balanceMin: 50,
        balanceMax: 1000,
        sequenceSize: 5,
        dailyResets: 3,
      },
      {
        level: 1,
        name: 'Bronze',
        balanceMin: 1001,
        balanceMax: 5000,
        sequenceSize: 20,
        dailyResets: 3,
      },
    ]);

    expect(rules[0]).toMatchObject({
      balanceMin: 50,
      balanceMax: 1000,
      sequenceSize: 5,
    });
    expect(rules[1]).toMatchObject({
      balanceMin: 1001,
      balanceMax: 5000,
      sequenceSize: 20,
    });
  });

  it('treats very large max values as unlimited', () => {
    const rules = normalizeProductVipRules([
      {
        level: 4,
        balanceMax: 1_000_000_000,
      },
    ]);

    expect(rules[4].balanceMax).toBeNull();
  });
});

describe('Hallam reference VIP table', () => {
  it('keeps the four reference levels with their admin thresholds and rates', () => {
    expect(PRODUCT_VIP_RULES.map((rule) => rule.name)).toEqual([
      'Starter Partner',
      'Bronze',
      'Silver',
      'Gold',
      'Diamond',
    ]);

    const [starter, bronze, silver, gold, diamond] = PRODUCT_VIP_RULES;

    expect(starter.balanceMin).toBe(50);
    expect(bronze.balanceMin).toBe(100);
    expect(silver.balanceMin).toBe(500);
    expect(gold.balanceMin).toBe(1800);
    expect(diamond.balanceMin).toBe(5000);

    // % Commission Per Data
    expect(bronze.commissionPerDataRate).toBe(0.005);
    expect(silver.commissionPerDataRate).toBe(0.015);
    expect(gold.commissionPerDataRate).toBe(0.02);
    expect(diamond.commissionPerDataRate).toBe(0.025);

    // % Ref Commission Per Data
    expect(bronze.refCommissionPerDataRate).toBe(0.0025);
    expect(silver.refCommissionPerDataRate).toBe(0.005);
    expect(gold.refCommissionPerDataRate).toBe(0.02);
    expect(diamond.refCommissionPerDataRate).toBe(0.002);

    // Set Of Data Per Day / Data Limit Per Set / Daily Withdrawal Limit
    expect([bronze, silver, gold, diamond].map((rule) => rule.setOfDataPerDay)).toEqual([3, 2, 2, 3]);
    expect([bronze, silver, gold, diamond].map((rule) => rule.dataLimitPerSet)).toEqual([40, 40, 45, 60]);
    expect([bronze, silver, gold, diamond].map((rule) => rule.dailyWithdrawalLimit)).toEqual([2, 3, 2, 2]);
  });
});
