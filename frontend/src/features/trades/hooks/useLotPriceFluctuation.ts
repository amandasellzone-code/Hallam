import { useEffect, useRef, useState } from 'react';

interface OrderSignalState {
  pct: number;
  drift: number;
  nextDriftAt: number;
  prevPct: number;
}

const MIN_PCT = -10;
const MAX_PCT = 10;
const TICK_MIN = 500;
const TICK_MAX = 1000;
const STEP_SIGMA = 0.18;
const DRIFT_MIN = 3_600_000;
const DRIFT_MAX = 7_200_000;

function randDrift() {
  return (Math.random() - 0.5) * 0.16;
}

function randDriftDelay() {
  return DRIFT_MIN + Math.random() * (DRIFT_MAX - DRIFT_MIN);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function randn() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function useLotPriceFluctuation() {
  const statesRef = useRef<Record<string, OrderSignalState>>({});
  const [tick, setTick] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleNext = () => {
    const delay = TICK_MIN + Math.random() * (TICK_MAX - TICK_MIN);
    timerRef.current = setTimeout(() => {
      const now = Date.now();

      for (const id in statesRef.current) {
        const state = statesRef.current[id];
        state.prevPct = state.pct;

        if (now >= state.nextDriftAt) {
          state.drift = randDrift();
          state.nextDriftAt = now + randDriftDelay();
        }

        const step = state.drift + randn() * STEP_SIGMA;
        let next = state.pct + step;

        if (next > MAX_PCT) {
          next = MAX_PCT;
          state.drift = -Math.abs(state.drift);
        }
        if (next < MIN_PCT) {
          next = MIN_PCT;
          state.drift = Math.abs(state.drift);
        }

        state.pct = clamp(next, MIN_PCT, MAX_PCT);
      }

      setTick((value) => value + 1);
      scheduleNext();
    }, delay);
  };

  useEffect(() => {
    scheduleNext();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function ensureState(id: string): OrderSignalState {
    if (!statesRef.current[id]) {
      const initPct = (Math.random() - 0.5) * 12;
      statesRef.current[id] = {
        pct: clamp(initPct, MIN_PCT, MAX_PCT),
        prevPct: 0,
        drift: randDrift(),
        nextDriftAt: Date.now() + randDriftDelay(),
      };
    }
    return statesRef.current[id];
  }

  function getLotPrice(tradeId: string, basePrice: number): number {
    const state = ensureState(tradeId);
    return Math.round(basePrice * (1 + state.pct / 100));
  }

  function getLotPriceDelta(tradeId: string): number {
    const state = ensureState(tradeId);
    return parseFloat(state.pct.toFixed(1));
  }

  function getLotPriceDirection(tradeId: string): 'up' | 'down' | 'flat' {
    const state = ensureState(tradeId);
    if (state.pct > state.prevPct + 0.001) return 'up';
    if (state.pct < state.prevPct - 0.001) return 'down';
    return 'flat';
  }

  void tick;

  return { getLotPrice, getLotPriceDelta, getLotPriceDirection };
}
