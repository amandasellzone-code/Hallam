import {
  calculateVehicleOrderProfit,
  normalizeProfitPolicy,
} from './vehicle-program';

describe('vehicle profit policy', () => {
  it('keeps percentage profit with VIP charges', () => {
    const result = calculateVehicleOrderProfit(1000, 1, normalizeProfitPolicy({
      mode: 'percentage',
      vipLevels: [{ level: 1, percentage: 2, fixedAmount: 5 }],
    }));

    expect(result).toMatchObject({
      grossProfit: 20,
      platformFee: 3,
      logisticsFee: 1,
      netProfit: 16,
      payout: 1016,
      grossProfitRate: 2,
    });
  });

  it('credits the exact fixed VIP amount without percentage charges', () => {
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
      grossProfitRate: 0,
      platformFeeRate: 0,
      logisticsFeeRate: 0,
    });
  });

  it('sanitizes invalid policy values', () => {
    const policy = normalizeProfitPolicy({
      mode: 'fixed',
      vipLevels: [{ level: 1, percentage: -4, fixedAmount: -20 }],
    });

    expect(policy.vipLevels[1]).toMatchObject({
      level: 1,
      percentage: 0,
      fixedAmount: 0,
    });
  });
});
