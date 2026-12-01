import { calculateDataTask, projectDataTaskSequence } from './data-task-calculation';
import { getProductVipRule, normalizeProfitPolicy } from './product-program';

const percentage = normalizeProfitPolicy({
  mode: 'percentage', vipLevels: [{ level: 0, percentage: 1 }],
});
const fixed = normalizeProfitPolicy({
  mode: 'fixed', vipLevels: [{ level: 0, fixedAmount: 2.35 }],
});
const sequence = {
  balance: 1000, completed: 0, sequenceTotal: 5, userId: 'user-1', sequenceNumber: 1,
  date: '2026-10-07', vipLevel: 0, rule: getProductVipRule(0), policy: percentage,
  assignedOrders: [
    { sequencePosition: 1, overridePrice: 1500, status: 'pending' },
    { sequencePosition: 2, overridePrice: 2000, status: 'pending' },
    { sequencePosition: 4, overridePrice: 3000, status: 'pending' },
  ],
};

describe('campaign balance propagation', () => {
  it('carries reserved principal and percentage profit x5 through every following position', () => {
    const { positions } = projectDataTaskSequence(sequence);
    expect(positions[0]).toMatchObject({ balanceBeforeBuy: 1000, balanceAfterBuy: -500, profitMultiplier: 5, profit: { netProfit: 75 }, balanceAfterFulfill: 1575 });
    expect(positions[1]).toMatchObject({ balanceBeforeBuy: 1575, balanceAfterBuy: -425, profit: { netProfit: 100 }, balanceAfterFulfill: 2100 });
    expect(positions[2].balanceBeforeBuy).toBe(2100);
    expect(positions[3].balanceBeforeBuy).toBe(positions[2].balanceAfterFulfill);
    expect(positions[3].balanceAfterFulfill).toBe(3150);
    expect(positions[4].balanceBeforeBuy).toBe(3150);
  });

  it('uses the configured fixed profit including cents for all subsequent positions', () => {
    const { positions } = projectDataTaskSequence({ ...sequence, policy: fixed });
    expect(positions[0].profit.netProfit).toBe(11.75);
    expect(positions[1].balanceBeforeBuy).toBe(1511.75);
    expect(positions[2].balanceBeforeBuy).toBe(2011.75);
    expect(positions[3].balanceBeforeBuy).toBe(2014.10);
    expect(positions[4].balanceBeforeBuy).toBe(3011.75);
  });

  it('does not add a clearance credit again when an open campaign already has funds', () => {
    const { positions } = projectDataTaskSequence({
      ...sequence, balance: 100, completed: 1,
      assignedOrders: [{ sequencePosition: 2, overridePrice: 2000, status: 'active', metadata: { profitMultiplier: 5 } }],
      activeTrade: { totalCost: 2000, netProfit: 100 },
    });
    expect(positions[0]).toMatchObject({ balanceAfterBuy: 100, profitMultiplier: 5, profit: { netProfit: 100 }, balanceAfterFulfill: 2200 });
    expect(positions[1].balanceBeforeBuy).toBe(2200);
  });

  it('keeps the recorded profit for an open campaign after a policy change', () => {
    const { positions } = projectDataTaskSequence({
      ...sequence, balance: -500, policy: fixed,
      assignedOrders: [{ sequencePosition: 1, overridePrice: 1500, status: 'active', metadata: { profitMultiplier: 5 } }],
      activeTrade: { totalCost: 1500, netProfit: 75 },
    });
    expect(positions[0].balanceAfterFulfill).toBe(1575);
    expect(positions[1].profit.netProfit).toBe(2.35);
  });

  it('starts with the current balance and never replays completed reservations or deposits', () => {
    const { positions } = projectDataTaskSequence({ ...sequence, balance: 2400.25, completed: 2 });
    expect(positions[0]).toMatchObject({ sequencePosition: 3, balanceBeforeBuy: 2400.25 });
    expect(positions).toHaveLength(3);
    expect(projectDataTaskSequence({ ...sequence, completed: 5 }).positions).toEqual([]);
  });

  it('does not multiply affordable reservations and rounds balance arithmetic to cents', () => {
    const calculation = calculateDataTask(100.30, 100.10, 0, fixed);
    expect(calculation).toMatchObject({ balanceAfterBuy: 0.20, profitMultiplier: 1, profit: { netProfit: 2.35 }, balanceAfterFulfill: 102.65 });
    expect(calculateDataTask(100, 100.005, 0, fixed).orderPrice).toBe(100.01);
  });
});
