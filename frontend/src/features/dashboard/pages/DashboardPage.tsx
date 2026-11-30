import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Car,
  CheckCircle2,
  Crown,
  Gauge,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  TrendingUp,
} from 'lucide-react';
import { isKYCVerified, getStoredVipLevels, getUserTrades } from '@/data/store';
import { getDashboardVehicleIds, getVehicleCatalog } from '@/data/vehicle-catalog';
import { useApp } from '@/hooks/useApp';
import { tpl, useTranslation } from '@/hooks/useTranslation';
import { api } from '@/lib/api';

const WEEKDAY_KEYS: Record<string, string> = {
  Mon: 'dashDayMon',
  Tue: 'dashDayTue',
  Wed: 'dashDayWed',
  Thu: 'dashDayThu',
  Fri: 'dashDayFri',
  Sat: 'dashDaySat',
  Sun: 'dashDaySun',
};

type DashboardTrade = {
  id: string;
  title?: string;
  demandTitle?: string;
  status?: string;
  netProfit?: number | string;
  totalCost?: number | string;
  frozenBalance?: number | string;
  requiresBalanceClear?: boolean;
  updatedAt?: string;
  createdAt?: string;
};

const FEATURED_COUNT = 5;
const DEFAULT_DASHBOARD_VIDEO = '/videos/marketflow-dealer-dashboard.mp4';
const DEFAULT_DASHBOARD_POSTER = '/videos/marketflow-dealer-promo-poster.png';
const AUTOMOTIVE_BRANDS = [
  'acura', 'astonmartin', 'audi', 'bentley', 'bmw', 'cadillac', 'chevrolet',
  'ferrari', 'fiat', 'ford', 'honda', 'hyundai', 'infiniti', 'jeep', 'kia',
  'lamborghini', 'maserati', 'mazda', 'mini', 'mitsubishi', 'nissan', 'porsche', 'subaru',
  'toyota', 'volkswagen', 'volvo',
];
const LEGACY_DASHBOARD_VIDEOS = new Set([
  '/videos/dashboard-promo.mp4',
  '/videos/dashboard-promo-v2.mp4',
  '/videos/marketflow-ai-promo.mp4',
  '/videos/marketflow-realistic-promo.mp4',
]);

function resolveDashboardVideo(value: unknown) {
  const candidate = String(value || '').trim();
  return !candidate || LEGACY_DASHBOARD_VIDEOS.has(candidate)
    ? DEFAULT_DASHBOARD_VIDEO
    : candidate;
}
const DASHBOARD_CAR_FALLBACKS = [
  '/images/cars/rolls-royce-cullinan.jpg',
  '/images/cars/porsche-911-gt3.jpg',
  '/images/cars/mercedes-g63.jpg',
  '/images/cars/lamborghini-urus.jpg',
  '/images/cars/ferrari-sf90.jpg',
  '/images/cars/bentley-continental.jpg',
];
const DASHBOARD_BRAND_PRIORITY = [
  'Bugatti',
  'Rolls-Royce',
  'Maybach',
  'Bentley',
  'Ferrari',
  'Lamborghini',
  'McLaren',
  'Lucid',
  'Cadillac',
  'Rivian',
  'Alpine',
  'Ceer',
  'Maserati',
  'Porsche',
  'Mercedes-Benz',
  'Land Rover',
  'BMW',
  'Audi',
];
const DASHBOARD_PREMIUM_VEHICLE_IDS = [
  'cadillac-celestiq-2025',
  'ferrari-sf90xx-2024',
  'ferrari-daytona-2024',
  'lamborghini-temerario-2025',
  'lamborghini-revuelto-2024',
  'rolls-spectre-2024',
  'rolls-cullinan-2024',
  'bentley-batur-2024',
  'bentley-continental-2024',
  'lucid-sapphire-2024',
  'cadillac-escalade-iq-2025',
  'rivian-r2-2026',
  'rivian-r3-2026',
  'ceer-sports-2027',
  'ceer-luxury-2027',
  'alpine-a310-2026',
  'porsche-taycan-2025',
  'mercedes-amg-gt-2025',
  'maybach-eqs-2024',
];
const DASHBOARD_REJECTED_BRANDS = [
  'Seat',
  'Opel',
  'Volkswagen',
  'Smart',
  'Fiat',
  'Abarth',
  'Dacia',
  'Skoda',
  'Suzuki',
  'Daihatsu',
  'Isuzu',
];
const DASHBOARD_REJECTED_IMAGE_HINTS = [
  'seat-',
  'opel-',
  'vw-',
  'volkswagen-',
  'smart-',
  'fiat-',
  'abarth-',
  'dacia-',
  'skoda-',
  'isuzu-',
];

const DASHBOARD_PREMIUM_ID_SET = new Set(DASHBOARD_PREMIUM_VEHICLE_IDS);

function baseVehicleIdFromCarId(id: string) {
  return String(id || '')
    .replace(/-lot-\d+.*$/i, '')
    .replace(/-seq-\d+.*$/i, '');
}

function isDashboardPremiumCar(car: ReturnType<typeof getVehicleCatalog>[number]) {
  const title = String(car.demand.title || '');
  const image = String(car.demand.image || '').toLowerCase();
  const baseId = baseVehicleIdFromCarId(car.id);
  if (DASHBOARD_REJECTED_BRANDS.some((brand) => title.includes(brand))) return false;
  if (DASHBOARD_REJECTED_IMAGE_HINTS.some((hint) => image.includes(hint))) return false;
  if (DASHBOARD_PREMIUM_ID_SET.has(baseId)) return true;
  return (
    Number(car.demand.vipRequired || 0) >= 2
    && DASHBOARD_BRAND_PRIORITY.some((brand) => title.includes(brand))
  );
}

const DASHBOARD_BRAND_SORT_PRIORITY = [
  'Rolls-Royce',
  'Bugatti',
  'Ferrari',
  'Lamborghini',
  'Bentley',
  'Maybach',
  'Lucid',
  'Cadillac',
  'Rivian',
  'Ceer',
  'Alpine',
  'Porsche',
  'Maserati',
  'Mercedes-Benz',
  'McLaren',
  'Land Rover',
  'BMW',
  'Audi',
];

function formatCurrency(value: number, digits = 2) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(value) || 0);
}

function formatCompact(value: number) {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
  }).format(Number(value) || 0);
}

function getTradeTitle(trade: DashboardTrade, fallback: string) {
  return trade.title || trade.demandTitle || fallback;
}

function getDateValue(item: { updatedAt?: string; createdAt?: string }) {
  return new Date(item.updatedAt || item.createdAt || 0).getTime();
}

function buildWeeklyChart(trades: DashboardTrade[]) {
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const values = labels.map((day) => ({ day, profit: 0 }));

  trades
    .filter((trade) => trade.status === 'payment_approved')
    .forEach((trade) => {
      const date = new Date(trade.updatedAt || trade.createdAt || Date.now());
      const index = (date.getDay() + 6) % 7;
      values[index].profit += Number(trade.netProfit) || 0;
    });

  return values.map((item) => ({ ...item, profit: Math.round(item.profit * 100) / 100 }));
}

function StatTile({
  label,
  value,
  note,
  icon: Icon,
  tone = 'gold',
}: {
  label: string;
  value: string;
  note?: string;
  icon: React.ElementType;
  tone?: 'gold' | 'green' | 'blue' | 'red';
}) {
  const tones = {
    gold: 'border-[var(--border-gold)] bg-[var(--accent-gold)]/[0.09] text-[var(--gold-300)]',
    green: 'border-emerald-400/20 bg-emerald-500/[0.09] text-emerald-300',
    blue: 'border-sky-400/20 bg-sky-500/[0.09] text-sky-300',
    red: 'border-red-400/20 bg-red-500/[0.09] text-red-300',
  };

  return (
    <div className="rounded-2xl border border-[#d9c4e8]/15 bg-[#241533]/90 p-4 shadow-[0_12px_32px_rgba(7,3,12,0.2),inset_0_1px_0_rgba(255,255,255,0.05)]">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)]">{label}</span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border ${tones[tone]}`}>
          <Icon size={13} />
        </span>
      </div>
      <p className="tabular text-xl font-black tracking-tight text-white sm:text-2xl">{value}</p>
      {note && <p className="mt-1 line-clamp-1 text-[10px] text-[var(--text-secondary)]">{note}</p>}
    </div>
  );
}

function CarStockCard({ car, index, t }: { car: ReturnType<typeof getVehicleCatalog>[number]; index: number; t: (key: string) => string }) {
  const signal = ((index * 17) % 11) - 5;
  const fallbackImage = DASHBOARD_CAR_FALLBACKS[index % DASHBOARD_CAR_FALLBACKS.length];
  const title = car.demand.title.replace(/\s+Lot\s+\d+$/i, '').replace(/^\d+\s+/, '').trim();

  return (
    <button className="group w-[236px] flex-none overflow-hidden rounded-2xl border border-[#c896f0]/20 bg-[#1a1026] text-left shadow-[0_18px_48px_rgba(5,2,10,0.36)] ring-1 ring-white/[0.035]">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0b0d12]">
        <img
          src={car.demand.image}
          alt={car.demand.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(event) => {
            const image = event.currentTarget;
            if (image.src.endsWith(fallbackImage)) return;
            image.src = fallbackImage;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/8 to-transparent" />
        <div className="absolute left-3 top-3 rounded-full border border-[var(--accent-gold)]/25 bg-black/65 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--gold-200)] backdrop-blur">
          {tpl(t('dashLevelPrefix'), { n: car.demand.vipRequired })}
        </div>
        <div className="absolute bottom-3 right-3 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/85 backdrop-blur">
          {t('dashCuratedBadge')}
        </div>
      </div>
      <div className="p-3.5">
        <p className="line-clamp-1 text-[15px] font-black leading-tight text-white">{title}</p>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">{car.demand.category} - {car.demand.country}</p>
        <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.035] px-3 py-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--gold-300)]">{t('dashDealerSignal')}</span>
          <span className={`text-xs font-black ${signal >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
            {signal >= 0 ? '+' : ''}{signal}%
          </span>
        </div>
      </div>
    </button>
  );
}

export function DashboardPage() {
  const { user, balance, refreshUser, updateUser } = useApp();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [backendTrades, setBackendTrades] = useState<DashboardTrade[] | null>(null);
  const [backendPerformance, setBackendPerformance] = useState<any | null>(null);
  const [dashboardVideo, setDashboardVideo] = useState(DEFAULT_DASHBOARD_VIDEO);
  const [query, setQuery] = useState('');
  const [vipLevels, setVipLevels] = useState(() => getStoredVipLevels());

  useEffect(() => {
    const refreshVipLevels = () => setVipLevels(getStoredVipLevels());
    window.addEventListener('storage', refreshVipLevels);
    return () => window.removeEventListener('storage', refreshVipLevels);
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!user) {
      setBackendTrades([]);
      setBackendPerformance(null);
      return;
    }

    const [tradesResult, performanceResult, settingsResult] = await Promise.allSettled([
      api.getMyTrades(),
      api.getMyPerformance(),
      api.getPublicPlatformSettings(),
      refreshUser(),
    ]);
    setBackendTrades(tradesResult.status === 'fulfilled' && Array.isArray(tradesResult.value) ? tradesResult.value : null);
    const performance = performanceResult.status === 'fulfilled' ? performanceResult.value : null;
    setBackendPerformance(performance);
    if (performance) {
      updateUser({
        balance: Number(performance.balance) || 0,
        frozenBalance: Number(performance.frozenBalance) || 0,
        totalProfit: Number(performance.totalProfit) || 0,
        todayProfit: Number(performance.todayProfit) || 0,
      } as any);
    }
    if (settingsResult.status === 'fulfilled' && settingsResult.value?.dashboardVideo) {
      setDashboardVideo(resolveDashboardVideo(settingsResult.value.dashboardVideo));
    }
  }, [refreshUser, updateUser, user?.id]);

  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      if (!cancelled) void loadDashboard();
    };
    refresh();
    const intervalId = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    window.addEventListener('marketflow:account-refresh', refresh);
    window.addEventListener('marketflow:orders-reset', refresh);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('marketflow:account-refresh', refresh);
      window.removeEventListener('marketflow:orders-reset', refresh);
    };
  }, [loadDashboard]);

  const localTrades = user ? getUserTrades().filter((trade: any) => trade.userId === user.id || trade.email === user.email) : [];
  const userTrades = (backendTrades ?? localTrades) as DashboardTrade[];

  const currentBalance = Number(balance) || 0;
  const isCaptureMode = String(user?.id || '').startsWith('capture-');
  const captureFrozenAmount = Number(user?.frozenBalance || 0);
  const captureReviewCompleted = Number(user?.captureReviewCompleted ?? 0);
  const captureReviewTotal = Number(user?.captureReviewTotal ?? 0);
  const activeOrder = userTrades.find((trade) => ['buying', 'payment_pending', 'ready_to_fulfill'].includes(String(trade.status)));
  const accountFrozenAmount = Number(user?.frozenBalance || 0);
  const activeOrderFrozenAmount = currentBalance < 0 ? Number(activeOrder?.frozenBalance || captureFrozenAmount || 0) : 0;
  const frozenAmount = Math.max(accountFrozenAmount, activeOrderFrozenAmount);
  const completedOrders = userTrades.filter((trade) => trade.status === 'payment_approved');
  const activeOrders = userTrades.filter((trade) => ['buying', 'payment_pending', 'ready_to_fulfill'].includes(String(trade.status)));
  const accountTotalProfit = Number(user?.totalProfit) || 0;
  const performanceTotalProfit = Number(backendPerformance?.totalProfit);
  const totalProfit = Number.isFinite(performanceTotalProfit)
    ? Math.max(accountTotalProfit, performanceTotalProfit)
    : accountTotalProfit;
  const todayProfit = backendPerformance && Number.isFinite(Number(backendPerformance.todayProfit))
    ? Number(backendPerformance.todayProfit)
    : Number(user?.todayProfit) || 0;
  const weeklyChart = (Array.isArray(backendPerformance?.weekly?.data)
    ? backendPerformance.weekly.data
    : buildWeeklyChart(userTrades)
  ).map((item: { day: string; profit: number }) => ({
    ...item,
    day: WEEKDAY_KEYS[item.day] ? t(WEEKDAY_KEYS[item.day]) : item.day,
  }));

  const vipLevel = Number(user?.vipLevel || 0);
  const vip = vipLevels.find((level) => level.level === vipLevel) || vipLevels[0];
  const sequenceTarget = isCaptureMode && captureReviewTotal > 0 ? captureReviewTotal : vip?.maxDailyOrders || 10;
  const completedRatingsCount = isCaptureMode ? Math.min(captureReviewCompleted, sequenceTarget) : completedOrders.length;
  const kycApproved = Boolean(user && isKYCVerified(user));
  const kycPending = user?.kycStatus === 'pending';
  const kycBadgeLabel = kycApproved ? t('dashKycVerifiedBadge') : kycPending ? t('dashKycPendingBadge') : t('dashVerifyKycBadge');
  const dailyScore = isCaptureMode
    ? {
        score: Number((user as any)?.dailyScore || 0),
        completedSequences: Math.floor((Number((user as any)?.dailyScore || 0) / 100) * 3),
        totalSequences: 3,
      }
    : backendPerformance?.dailyScore || { score: 0, completedSequences: 0, totalSequences: 3 };
  const dailyScoreValue = Math.max(0, Math.min(100, Number(dailyScore.score) || 0));

  const featuredCars = useMemo(() => {
    const q = query.trim().toLowerCase();
    const dashboardIds = getDashboardVehicleIds();
    const seenModels = new Set<string>();
    const catalog = getVehicleCatalog();
    const manualDashboardCars = dashboardIds
      .map(id => catalog.find(car => car.id === id))
      .filter(Boolean)
      .filter(isDashboardPremiumCar) as typeof catalog;
    const premiumPool = catalog.filter(isDashboardPremiumCar);
    const preferredCars = manualDashboardCars.length >= FEATURED_COUNT
      ? manualDashboardCars
      : [
        ...manualDashboardCars,
        ...DASHBOARD_PREMIUM_VEHICLE_IDS
          .map(id => premiumPool.find(car => baseVehicleIdFromCarId(car.id) === id))
          .filter(Boolean) as typeof catalog,
        ...premiumPool,
      ];
    const allCars = preferredCars
      .filter((car) => {
        if (!q) return true;
        return `${car.demand.title} ${car.demand.category} ${car.demand.country}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aBase = baseVehicleIdFromCarId(a.id);
        const bBase = baseVehicleIdFromCarId(b.id);
        const aIdPriority = DASHBOARD_PREMIUM_VEHICLE_IDS.indexOf(aBase);
        const bIdPriority = DASHBOARD_PREMIUM_VEHICLE_IDS.indexOf(bBase);
        if (aIdPriority !== bIdPriority) return (aIdPriority === -1 ? 999 : aIdPriority) - (bIdPriority === -1 ? 999 : bIdPriority);
        const aPriority = DASHBOARD_BRAND_SORT_PRIORITY.findIndex((brand) => a.demand.title.includes(brand));
        const bPriority = DASHBOARD_BRAND_SORT_PRIORITY.findIndex((brand) => b.demand.title.includes(brand));
        return (aPriority === -1 ? 999 : aPriority) - (bPriority === -1 ? 999 : bPriority) || String(a.demand.title).localeCompare(String(b.demand.title));
      })
      .filter((car) => {
        const modelKey = car.demand.title.replace(/\s+Lot\s+\d+$/i, '').replace(/^\d+\s+/, '').trim();
        if (seenModels.has(modelKey)) return false;
        seenModels.add(modelKey);
        return true;
      });
    return allCars.slice(0, FEATURED_COUNT);
  }, [query]);

  return (
    <div className="space-y-5 px-4 pb-8 pt-4">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-[26px] border border-[#cfaaea]/20 bg-[radial-gradient(circle_at_top_left,rgba(168,93,224,0.26),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(71,199,196,0.1),transparent_30%),linear-gradient(145deg,#2a173b,#130b1d_58%,#171022)] shadow-[0_28px_90px_rgba(6,2,10,0.46)]"
      >
        <div className="grid gap-0 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="p-5 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--gold-300)]">{t('dashVisibilityCenter')}</p>
                <h1 className="mt-1 text-[28px] font-black leading-none tracking-tight text-white sm:text-3xl">{t('dashReputationOverview')}</h1>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!kycApproved) navigate('/kyc');
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                    kycApproved
                      ? 'cursor-default border-emerald-400/20 bg-emerald-500/10 text-emerald-300'
                      : 'border-red-400/25 bg-red-500/10 text-red-300 hover:bg-red-500/15'
                  }`}
                  aria-label={kycApproved ? t('dashKycVerifiedAria') : `${kycBadgeLabel}. Open KYC verification`}
                >
                  {kycApproved ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
                  {kycBadgeLabel}
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold)]/12 px-3 py-1 text-[11px] font-black text-[var(--gold-200)] shadow-[0_10px_28px_rgba(217,181,93,0.12)]">
                  <Crown size={13} /> {vip?.name || t('dashStarterPromoter')}
                </span>
              </div>
            </div>

            <div className="mb-4 rounded-2xl border border-[#dbc3ed]/15 bg-[#120a1c]/55 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--text-muted)]">
                {currentBalance < 0 ? t('dashRequiredBalance') : t('dashAvailableBalance')}
              </p>
              <p className={`tabular mt-1 text-[42px] font-black leading-none tracking-tight sm:text-5xl ${currentBalance < 0 ? 'text-red-300' : 'text-white'}`}>
                {formatCurrency(currentBalance)}
              </p>
              <p className="mt-2 max-w-[26rem] text-xs leading-relaxed text-[var(--text-secondary)]">
                {t('dashBalanceDesc')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <StatTile
                label={t('dashReservedBalance')}
                value={formatCurrency(frozenAmount)}
                note={frozenAmount > 0 ? t('dashReservedNote') : t('dashNoReservedNote')}
                icon={Lock}
                tone={frozenAmount > 0 ? 'red' : 'blue'}
              />
              <StatTile
                label={t('totalProfit')}
                value={formatCurrency(totalProfit)}
                note={t('dashTotalProfitNote')}
                icon={TrendingUp}
                tone="green"
              />
              <StatTile
                label={t('dashToday')}
                value={formatCurrency(todayProfit)}
                note={t('dashCreditedToday')}
                icon={Gauge}
                tone="gold"
              />
              <StatTile
                label={t('dashCampaigns')}
                value={`${completedRatingsCount}/${sequenceTarget}`}
                note={tpl(t('dashActiveCampaignsNote'), { n: activeOrders.length })}
                icon={Car}
                tone="blue"
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-gold)]/15 bg-[var(--accent-gold)]/[0.055] px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--gold-300)]">{t('dashVisibilityStandard')}</p>
                <div className="mt-1 flex gap-0.5 text-[var(--accent-gold)]" aria-label={t('dashFiveStarAria')}>
                  {[0, 1, 2, 3, 4].map((item) => <Star key={item} size={13} className="fill-current" />)}
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black text-white">{t('dashCollectorClubs')}</p>
                <p className="mt-0.5 text-[9px] text-[var(--text-muted)]">{t('dashCoverageAnalysis')}</p>
              </div>
            </div>
          </div>

          <div className="relative min-h-[240px] overflow-hidden bg-[#100918] sm:min-h-[280px]">
            <video
              key={dashboardVideo}
              src={dashboardVideo}
              poster={DEFAULT_DASHBOARD_POSTER}
              className="absolute inset-0 h-full w-full object-cover opacity-85"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#100918] via-[#100918]/35 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5">
              <div className="rounded-[24px] border border-white/10 bg-black/45 p-4 backdrop-blur-xl">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--gold-300)]">{t('dashVipStatus')}</span>
                  <span className="vip-badge vip-badge--1"><Crown size={10} /> {vip?.name || t('dashStarterPromoter')}</span>
                </div>
                <p className="text-lg font-black text-white">{vip?.name || t('dashStarterShort')}</p>
                <p className="mt-1 text-xs text-white/70">{tpl(t('dashSequenceSizeNote'), { n: sequenceTarget })}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="rounded-[22px] border border-[#d4b7e8]/15 bg-[#1b1029] p-5 shadow-[0_16px_45px_rgba(7,3,12,0.22)]"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--gold-300)]">{t('dashDailyScore')}</p>
            <h2 className="mt-1 text-xl font-black text-white">{t('dashSequencesTarget')}</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{t('dashProgressNote')}</p>
          </div>
          <div className="text-right">
            <p className="tabular text-4xl font-black text-white">{dailyScoreValue}%</p>
            <p className="text-[10px] text-[var(--text-muted)]">{tpl(t('dashSequencesCount'), { n: Number(dailyScore.completedSequences) || 0 })}</p>
          </div>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-black/35">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#7b2cbf] via-[#a85de0] to-[#47c7c4]"
            style={{ width: `${dailyScoreValue}%` }}
          />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[32, 32, 31].map((value, index) => {
            const complete = (Number(dailyScore.completedSequences) || 0) > index;
            return (
              <div
                key={index}
                className={`rounded-2xl border px-3 py-3 text-center ${complete ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200' : 'border-white/[0.07] bg-white/[0.025] text-[var(--text-secondary)]'}`}
              >
                <p className="text-xs font-black">{tpl(t('dashSequenceLabel'), { n: index + 1 })}</p>
                <p className="text-[10px]">+{value}%</p>
              </div>
            );
          })}
        </div>
      </motion.section>

      <section>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-[22px] border border-[#d4b7e8]/15 bg-[#1b1029] p-5 shadow-[0_16px_45px_rgba(7,3,12,0.22)]"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--gold-300)]">{t('dashPerformance')}</p>
              <h2 className="mt-1 text-lg font-black text-white">{t('dashApprovedEarnings')}</h2>
            </div>
            <button onClick={() => navigate('/records')} className="rounded-full border border-white/[0.08] px-3 py-1 text-[11px] font-bold text-[var(--gold-300)]">
              {t('dashViewRecords')}
            </button>
          </div>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyChart} margin={{ top: 8, right: 10, bottom: 0, left: -22 }}>
                <defs>
                  <linearGradient id="dealerProfitGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a85de0" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#a85de0" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} />
                <Tooltip
                  contentStyle={{
                    background: '#211331',
                    border: '1px solid rgba(255,255,255,0.09)',
                    borderRadius: 14,
                    color: '#fff',
                    fontSize: 12,
                  }}
                  formatter={(value: number) => [formatCurrency(value), t('dashNetProfit')]}
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  stroke="#b873e6"
                  strokeWidth={2.5}
                  fill="url(#dealerProfitGradient)"
                  dot={{ r: 3, fill: '#b873e6', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#d9aef4', stroke: '#211331', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

      </section>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="overflow-hidden rounded-[22px] border border-[#ded0e8] bg-[#f8f5fb] py-5"
      >
        <div className="mb-4 px-5">
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#6f2a9e]">{t('dashGlobalNetwork')}</p>
          <h2 className="mt-1 text-lg font-black text-[#101216]">{t('dashLeadingMarques')}</h2>
        </div>
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#f8f5fb] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#f8f5fb] to-transparent" />
          <motion.div
            className="flex w-max items-center gap-10 px-5"
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 42, ease: 'linear', repeat: Infinity }}
          >
            {[...AUTOMOTIVE_BRANDS, ...AUTOMOTIVE_BRANDS].map((brand, index) => (
              <div key={`${brand}-${index}`} className="flex h-16 w-28 shrink-0 items-center justify-center">
                <img
                  src={`/images/brands/${brand}.svg`}
                  alt={brand}
                  className="max-h-11 max-w-[104px] object-contain grayscale"
                  loading="lazy"
                />
              </div>
            ))}
          </motion.div>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-[24px] border border-[#d4b7e8]/15 bg-[radial-gradient(circle_at_top_left,rgba(168,93,224,0.16),transparent_36%),linear-gradient(145deg,#211331,#120a1c)] p-4 shadow-[0_20px_70px_rgba(6,2,10,0.34)] sm:p-5"
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--gold-300)]">{t('dashLuxuryPreview')}</p>
            <h2 className="mt-1 text-lg font-black text-white">{tpl(t('dashCuratedCars'), { n: formatCompact(getVehicleCatalog().length) })}</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-[var(--text-secondary)]">
              {t('dashCampaignNote')}
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('dashSearchCars')}
              className="h-10 rounded-2xl border-white/[0.08] bg-black/25 pl-9 text-sm"
            />
          </div>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
          {featuredCars.map((car, index) => (
            <CarStockCard key={car.id} car={car} index={index} t={t} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => navigate('/orders')} className="btn btn--primary">
            <Car size={15} /> {t('dashOpenCampaignCenter')}
          </button>
          <button onClick={() => navigate('/vip')} className="btn btn--secondary">
            <Crown size={15} /> {t('dashVipProgram')}
          </button>
        </div>
      </motion.section>

      {activeOrder && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[24px] border border-[var(--border-gold)] bg-[var(--accent-gold)]/[0.08] p-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-gold)]/15 text-[var(--gold-300)]">
              <CheckCircle2 size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-white">{t('dashActivePromoterReview')}</p>
              <p className="mt-1 line-clamp-1 text-xs text-[var(--text-secondary)]">{getTradeTitle(activeOrder, t('dashPromoterCampaign'))}</p>
              <button onClick={() => navigate('/orders')} className="mt-3 rounded-full bg-[var(--accent-gold)] px-4 py-2 text-xs font-black text-black">
                {t('dashContinueRating')}
              </button>
            </div>
          </div>
        </motion.section>
      )}
    </div>
  );
}

