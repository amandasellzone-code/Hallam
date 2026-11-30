import { describe, expect, it } from 'vitest';
import {
  calculateVehicleOrderProfit,
  normalizeVehicleVipRules,
  normalizeProfitPolicy,
} from './vehicle-program';

describe('vehicle profit policy', () => {
  it('calculates percentage-based VIP profit', () => {
    const result = calculateVehicleOrderProfit(1000, 1, normalizeProfitPolicy({
      mode: 'percentage',
      vipLevels: [{ level: 1, percentage: 2, fixedAmount: 5 }],
    }));

    expect(result.netProfit).toBe(16);
    expect(result.payout).toBe(1016);
  });

  it('calculates exact fixed profit per completed review', () => {
    const result = calculateVehicleOrderProfit(1000, 2, normalizeProfitPolicy({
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

describe('vehicle VIP program normalization', () => {
  it('keeps backend balanceMax values instead of reverting to defaults', () => {
    const rules = normalizeVehicleVipRules([
      {
        level: 0,
        name: 'Starter',
        balanceMin: 50,
        balanceMax: 1000,
        sequenceSize: 5,
        dailyResets: 3,
      },
      {
        level: 1,
        name: 'Gold',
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
    const rules = normalizeVehicleVipRules([
      {
        level: 4,
        balanceMax: 1_000_000_000,
      },
    ]);

    expect(rules[4].balanceMax).toBeNull();
  });
});
