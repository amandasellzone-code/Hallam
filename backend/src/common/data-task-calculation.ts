import { calculateProductOrderProfit, ProfitPolicy, ProductVipRule } from './product-program';

export function money(value: number): number {
  const amount = Number(value) || 0;
  return Math.round((amount + Number.EPSILON * Math.abs(amount)) * 100) / 100;
}

export function calculateDataTask(balance: number, price: number, vipLevel: number, policy: ProfitPolicy) {
  const balanceBeforeBuy = money(balance);
  const orderPrice = money(price);
  const balanceAfterBuy = money(balanceBeforeBuy - orderPrice);
  const projectedNegativeBalance = money(Math.max(0, -balanceAfterBuy));
  const profitMultiplier = projectedNegativeBalance > 0 ? 5 : 1;
  const baseProfit = calculateProductOrderProfit(orderPrice, vipLevel, policy);
  const netProfit = money(baseProfit.netProfit * profitMultiplier);
  const profit = {
    ...baseProfit,
    grossProfit: money(baseProfit.grossProfit * profitMultiplier),
    platformFee: money(baseProfit.platformFee * profitMultiplier),
    logisticsFee: money(baseProfit.logisticsFee * profitMultiplier),
    netProfit,
    payout: money(orderPrice + netProfit),
  };
  return {
    balanceBeforeBuy,
    orderPrice,
    balanceAfterBuy,
    projectedNegativeBalance,
    priorityListing: profitMultiplier === 5,
    profitMultiplier,
    baseProfit,
    profit,
    // Completion follows clearance of a negative balance; existing credits are already in balance.
    balanceAfterFulfill: money(Math.max(0, balanceAfterBuy) + profit.payout),
  };
}

interface AssignedDataTask {
  id?: string;
  sequencePosition: number;
  overridePrice: number;
  status: string;
  metadata?: Record<string, any>;
}

export function projectDataTaskSequence(input: {
  balance: number;
  completed: number;
  sequenceTotal: number;
  userId: string;
  sequenceNumber: number;
  date: string;
  vipLevel: number;
  rule: ProductVipRule;
  policy: ProfitPolicy;
  assignedOrders: AssignedDataTask[];
  activeTrade?: { totalCost: number; netProfit: number; grossProfit?: number; platformFee?: number; logisticsFee?: number } | null;
}) {
  const nextPosition = Math.max(1, Math.floor(input.completed) + 1);
  const seedKey = `${input.userId}-${input.vipLevel}-${Math.max(0, input.sequenceNumber - 1)}-${input.date}`;
  let seed = 0;
  for (const character of seedKey) seed = (seed * 31 + character.charCodeAt(0)) >>> 0;
  const minUse = Math.max(0.05, Math.min(0.98, Number(input.rule.balanceUsageMin) || 0.60));
  const maxUse = Math.max(minUse, Math.min(0.98, Number(input.rule.balanceUsageMax) || 0.95));
  let balance = money(input.balance);
  const positions: Array<ReturnType<typeof calculateDataTask> & { sequencePosition: number; assignedOrderId?: string }> = [];

  for (let position = nextPosition; position <= input.sequenceTotal; position += 1) {
    const assigned = input.assignedOrders.find(order => Number(order.sequencePosition) === position && ['pending', 'active'].includes(order.status));
    if (position === nextPosition && input.activeTrade) {
      // The purchase is already debited. Only its recorded payout remains to be credited.
      const price = money(input.activeTrade.totalCost);
      const netProfit = money(input.activeTrade.netProfit);
      const payout = money(price + netProfit);
      const row = calculateDataTask(money(balance + price), price, input.vipLevel, input.policy);
      if (assigned?.metadata?.balanceBeforeBuy !== undefined) row.balanceBeforeBuy = money(Number(assigned.metadata.balanceBeforeBuy));
      row.balanceAfterBuy = balance;
      row.projectedNegativeBalance = money(Math.max(0, -balance));
      row.profitMultiplier = Number(assigned?.metadata?.profitMultiplier) || row.profitMultiplier;
      row.priorityListing = row.profitMultiplier === 5;
      row.profit = {
        ...row.profit,
        grossProfit: money(Number(input.activeTrade.grossProfit ?? netProfit)),
        platformFee: money(Number(input.activeTrade.platformFee) || 0),
        logisticsFee: money(Number(input.activeTrade.logisticsFee) || 0),
        netProfit,
        payout,
      };
      row.balanceAfterFulfill = money(Math.max(0, balance) + payout);
      positions.push({ ...row, sequencePosition: position, assignedOrderId: assigned?.id });
      balance = row.balanceAfterFulfill;
      continue;
    }
    const spread = ((seed + (position - 1) * 19) % 100) / 100;
    const useRate = minUse + (maxUse - minUse) * spread;
    const ordinaryPrice = Math.max(40, Math.min(
      Math.round(balance * useRate),
      Math.max(40, Math.floor(balance * maxUse)),
      Math.max(40, Math.floor(balance * 0.98)),
    ));
    const row = calculateDataTask(balance, assigned ? Number(assigned.overridePrice) : ordinaryPrice, input.vipLevel, input.policy);
    positions.push({ ...row, sequencePosition: position, assignedOrderId: assigned?.id });
    balance = row.balanceAfterFulfill;
  }
  return { currentBalance: money(input.balance), nextExecutionPosition: nextPosition, sequenceTotal: input.sequenceTotal, positions };
}
