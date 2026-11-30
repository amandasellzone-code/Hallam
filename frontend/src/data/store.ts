import { accountLocalStorage } from '@/services/account-context';
import type { User, Offer, Demand, Transaction, VIPLevel, LeaderboardEntry, Badge, Notification, UserDemand, TradeOpportunity, UserTrade, VipUpgradeRequest, SupportTicket } from '@/types';
import { VEHICLE_VIP_RULES, calculateVehicleOrderProfit, getStoredVehicleVipRules } from './vehicle-program';

export const VIP_LEVELS: VIPLevel[] = VEHICLE_VIP_RULES.map((rule) => ({
  level: rule.level,
  name: rule.name,
  minTrade: rule.balanceMin,
  maxTrade: rule.balanceMax ?? 1000000000,
  minProfit: rule.grossProfitRate * 100,
  maxProfit: rule.grossProfitRate * 100,
  platformFee: 0,
  managementFee: 0,
  maxDailyOrders: rule.sequenceSize,
  upgradeCost: 0,
  benefits: [
    `${rule.sequenceSize} vehicle campaigns per sequence`,
    `${rule.dailyResets} assisted resets per day`,
    `${(rule.grossProfitRate * 100).toFixed(rule.grossProfitRate % 0.01 === 0 ? 0 : 1)}% net profit rate`,
    rule.balanceMax === null
      ? `Eligible balance: $${rule.balanceMin.toLocaleString()}+`
      : `Eligible balance: $${rule.balanceMin.toLocaleString()} - $${rule.balanceMax.toLocaleString()}`,
  ],
  color: rule.color,
}));

export function getStoredVipLevels(): VIPLevel[] {
  return getStoredVehicleVipRules().map((rule) => ({
    level: rule.level,
    name: rule.name,
    minTrade: rule.balanceMin,
    maxTrade: rule.balanceMax ?? 1000000000,
    minProfit: rule.grossProfitRate * 100,
    maxProfit: rule.grossProfitRate * 100,
    platformFee: 0,
    managementFee: 0,
    maxDailyOrders: rule.sequenceSize,
    upgradeCost: 0,
    benefits: [
      `${rule.sequenceSize} vehicle visibility campaigns per sequence`,
      `${rule.dailyResets} assisted resets per day`,
      rule.balanceMax === null
        ? `Eligible balance: $${rule.balanceMin.toLocaleString()}+`
        : `Eligible balance: $${rule.balanceMin.toLocaleString()} - $${rule.balanceMax.toLocaleString()}`,
    ],
    color: rule.color,
  }));
}

// Re-export 210 real-world offers from actual companies
export const OFFERS: Offer[] = [];

export const DEMANDS: Demand[] = [
  {
    id: 'dem-001', title: 'Corporate Gift Package', clientName: 'TechCorp International',
    description: 'Looking for 50 premium gift sets for executive team.',
    sellPrice: 1500, quantity: 50, urgency: 'High', location: 'New York, USA',
    category: 'Corporate', possibleMargin: 35, status: 'Open', deadline: '2026-05-30',
    totalAmount: 75000, lotSize: 7500, totalLots: 10, minLots: 2, maxLots: 10, pricePerLot: 7500
  },
  {
    id: 'dem-002', title: 'Retail Electronics Stock', clientName: 'DigitalMart Ltd',
    description: 'Need bulk smartphones and tablets for retail chain.',
    sellPrice: 4200, quantity: 100, urgency: 'Medium', location: 'London, UK',
    category: 'Electronics', possibleMargin: 28, status: 'Open', deadline: '2026-06-15',
    totalAmount: 420000, lotSize: 42000, totalLots: 10, minLots: 1, maxLots: 10, pricePerLot: 42000
  },
  {
    id: 'dem-003', title: 'Luxury Hotel Supplies', clientName: 'Grand Palace Hotel',
    description: 'High-end room accessories and amenities for renovation.',
    sellPrice: 850, quantity: 200, urgency: 'Urgent', location: 'Paris, FR',
    category: 'Hospitality', possibleMargin: 42, status: 'Open', deadline: '2026-05-20',
    totalAmount: 170000, lotSize: 17000, totalLots: 10, minLots: 2, maxLots: 10, pricePerLot: 17000
  },
  {
    id: 'dem-004', title: 'Automotive Accessories', clientName: 'Prestige Motors',
    description: 'Premium car accessories for dealership upgrade.',
    sellPrice: 2000, quantity: 75, urgency: 'Medium', location: 'Munich, DE',
    category: 'Automotive', possibleMargin: 38, status: 'Open', deadline: '2026-06-01',
    totalAmount: 150000, lotSize: 15000, totalLots: 10, minLots: 1, maxLots: 10, pricePerLot: 15000
  },
  {
    id: 'dem-005', title: 'Fashion Boutique Stock', clientName: 'Style Avenue',
    description: 'Designer accessories for new boutique opening.',
    sellPrice: 3200, quantity: 60, urgency: 'Low', location: 'Milan, IT',
    category: 'Fashion', possibleMargin: 45, status: 'Open', deadline: '2026-06-30',
    totalAmount: 192000, lotSize: 19200, totalLots: 10, minLots: 2, maxLots: 10, pricePerLot: 19200
  }
];

export const LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, userId: 'u1', name: 'Alexander K.', avatar: 'AK', totalProfit: 45820, operations: 156, vipLevel: 4 },
  { rank: 2, userId: 'u2', name: 'Sarah M.', avatar: 'SM', totalProfit: 38250, operations: 134, vipLevel: 3 },
  { rank: 3, userId: 'u3', name: 'James L.', avatar: 'JL', totalProfit: 31900, operations: 112, vipLevel: 3 },
  { rank: 4, userId: 'u4', name: 'Emma R.', avatar: 'ER', totalProfit: 28450, operations: 98, vipLevel: 2 },
  { rank: 5, userId: 'u5', name: 'Michael B.', avatar: 'MB', totalProfit: 22300, operations: 87, vipLevel: 2 },
  { rank: 6, userId: 'u6', name: 'Olivia S.', avatar: 'OS', totalProfit: 19800, operations: 76, vipLevel: 2 },
  { rank: 7, userId: 'u7', name: 'Daniel W.', avatar: 'DW', totalProfit: 16750, operations: 65, vipLevel: 1 },
  { rank: 8, userId: 'u8', name: 'Sophia C.', avatar: 'SC', totalProfit: 14200, operations: 58, vipLevel: 1 },
];

export const BADGES: Badge[] = [
  { id: 'bdg1', name: 'First Order', description: 'Complete your first operation', icon: 'trending-up', earned: true, earnedAt: '2026-04-15', color: '#34c759' },
  { id: 'bdg2', name: 'Profit Maker', description: 'Earn $1,000 in profits', icon: 'dollar-sign', earned: true, earnedAt: '2026-04-20', color: '#c8a45c' },
  { id: 'bdg3', name: 'VIP Climber', description: 'Reach VIP Level 1', icon: 'crown', earned: true, earnedAt: '2026-04-25', color: '#5856d6' },
  { id: 'bdg4', name: 'Team Builder', description: 'Refer 5 active users', icon: 'users', earned: false, color: '#007aff' },
  { id: 'bdg5', name: 'Premium Campaign', description: 'Complete a $10,000 vehicle campaign', icon: 'zap', earned: false, color: '#ff9500' },
  { id: 'bdg6', name: 'Consistent Operator', description: '30 days streak', icon: 'calendar', earned: false, color: '#ff3b30' },
];

export const NOTIFICATIONS: Notification[] = [];

export const createMockUser = (): User => ({
  id: 'user-001', name: 'John Market', email: 'john@marketflow.com', phone: '+1 555 0123',
  vipLevel: 1, balance: 12580.50, totalProfit: 8450.00, todayProfit: 320.00,
  referralCode: 'MKT2026', kycVerified: true, kycStatus: 'approved', kycDocument: '/kyc/doc1.jpg',
  isAdmin: false, isActive: true
});

export const createMockAdmin = (): User => ({
  id: 'admin-001', name: 'Admin User', email: 'admin@marketflow.com', phone: '+1 555 0999',
  vipLevel: 4, balance: 500000, totalProfit: 150000, todayProfit: 5000,
  referralCode: 'ADMIN001', kycVerified: true, kycStatus: 'approved',
  isAdmin: true, isActive: true
});

export const createMockTransactions = (): Transaction[] => [
  { id: 'tx1', userId: 'user-001', type: 'deposit', amount: 5000, status: 'approved', method: 'USDT TRC20', createdAt: '2026-05-10', description: 'Initial deposit' },
  { id: 'tx2', userId: 'user-001', type: 'profit', amount: 850, status: 'approved', createdAt: '2026-05-11', description: 'Operation #245 profit' },
  { id: 'tx3', userId: 'user-001', type: 'withdrawal', amount: 1200, status: 'pending', method: 'USDT TRC20', createdAt: '2026-05-12', description: 'Withdrawal request' },
  { id: 'tx4', userId: 'user-001', type: 'profit', amount: 270, status: 'approved', createdAt: '2026-05-13', description: 'Operation #246 profit' },
  { id: 'tx5', userId: 'user-001', type: 'deposit', amount: 3000, status: 'approved', method: 'USDT TRC20', createdAt: '2026-05-14', description: 'Top-up' },
];

// Password validation
export function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (password.length < 8) errors.push('At least 8 characters');
  if (!/[A-Z]/.test(password)) errors.push('At least one uppercase letter');
  if (!/[a-z]/.test(password)) errors.push('At least one lowercase letter');
  if (!/[0-9]/.test(password)) errors.push('At least one number');
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) errors.push('At least one special character');
  return { valid: errors.length === 0, errors };
}

// Email validation
export function validateEmail(email: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
}

// Check if user can execute offer based on VIP + lot minimum
export function canUserExecuteOffer(userVipLevel: number, offer: Offer): { canExecute: boolean; reason: string; minInvestment: number } {
  const vip = getStoredVipLevels().find(v => v.level === userVipLevel);
  if (!vip) return { canExecute: false, reason: 'Invalid VIP level', minInvestment: 0 };

  // Check VIP requirement
  if (offer.vipRequired > userVipLevel) {
    return { canExecute: false, reason: `VIP ${offer.vipRequired}+ required`, minInvestment: offer.minLots * offer.pricePerLot };
  }

  const minInvestment = offer.minLots * offer.pricePerLot;

  // Check if min investment is within VIP range
  if (minInvestment > vip.maxTrade) {
    return { canExecute: false, reason: `Min investment $${minInvestment.toLocaleString()} exceeds VIP ${userVipLevel} limit ($${vip.maxTrade.toLocaleString()})`, minInvestment };
  }

  return { canExecute: true, reason: 'Eligible', minInvestment };
}

// Check if KYC is verified
export function isKYCVerified(user: User): boolean {
  return user.kycVerified && user.kycStatus === 'approved';
}

// ═══════════════════════════════════════════════════════════
// ─── PAYMENT METHODS DATA ───
// ═══════════════════════════════════════════════════════════

export interface CryptoCoin {
  symbol: string;
  name: string;
  networks: { id: string; name: string; prefix: string; regex: RegExp; example: string }[];
}

export const CRYPTO_COINS: CryptoCoin[] = [
  {
    symbol: 'BTC', name: 'Bitcoin', networks: [
      { id: 'btc', name: 'Bitcoin', prefix: '1 or 3 or bc1', regex: /^(1[a-km-zA-HJ-NP-Z1-9]{25,34}|3[a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{39,59})$/i, example: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa' },
    ]
  },
  {
    symbol: 'ETH', name: 'Ethereum', networks: [
      { id: 'erc20', name: 'ERC20 (Ethereum)', prefix: '0x', regex: /^0x[a-fA-F0-9]{40}$/, example: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb' },
    ]
  },
  {
    symbol: 'USDT', name: 'Tether USDT', networks: [
      { id: 'trc20', name: 'TRC20 (Tron)', prefix: 'T', regex: /^T[a-zA-Z0-9]{33}$/, example: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t' },
      { id: 'erc20', name: 'ERC20 (Ethereum)', prefix: '0x', regex: /^0x[a-fA-F0-9]{40}$/, example: '0xdAC17F958D2ee523a2206206994597C13D831ec7' },
      { id: 'bep20', name: 'BEP20 (BSC)', prefix: '0x', regex: /^0x[a-fA-F0-9]{40}$/, example: '0x55d398326f99059fF775485246999027B3197955' },
    ]
  },
  {
    symbol: 'USDC', name: 'USD Coin', networks: [
      { id: 'erc20', name: 'ERC20 (Ethereum)', prefix: '0x', regex: /^0x[a-fA-F0-9]{40}$/, example: '0xA0b86a33E6441e0A421e56E4773C3C1C3E1f3E2a' },
      { id: 'trc20', name: 'TRC20 (Tron)', prefix: 'T', regex: /^T[a-zA-Z0-9]{33}$/, example: 'TEz9o4DcuE2LgcWbEyZ6E2LgcWbEyZ6E2L' },
      { id: 'bep20', name: 'BEP20 (BSC)', prefix: '0x', regex: /^0x[a-fA-F0-9]{40}$/, example: '0x8AC76a51cc950d9822D68b83fE1Ad97b32Cd580d' },
    ]
  },
  {
    symbol: 'BNB', name: 'Binance Coin', networks: [
      { id: 'bep20', name: 'BEP20 (BSC)', prefix: '0x', regex: /^0x[a-fA-F0-9]{40}$/, example: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c' },
    ]
  },
  {
    symbol: 'TRX', name: 'Tron', networks: [
      { id: 'trc20', name: 'TRC20 (Tron)', prefix: 'T', regex: /^T[a-zA-Z0-9]{33}$/, example: 'TV6MuMXfmLbBqPZvBHdwFsDnQAePKC gnFD' },
    ]
  },
  {
    symbol: 'SOL', name: 'Solana', networks: [
      { id: 'sol', name: 'Solana', prefix: '', regex: /^[A-Za-z0-9]{32,44}$/, example: 'HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH' },
    ]
  },
  {
    symbol: 'XRP', name: 'Ripple', networks: [
      { id: 'xrp', name: 'XRP Ledger', prefix: 'r', regex: /^r[a-zA-Z0-9]{24,34}$/, example: 'rN7n7otQDd6FczFgLdlqtyMVrn3HMfHgFj' },
    ]
  },
];

export interface MobileOperator {
  id: string;
  name: string;
  countries: string[];
}

export const MOBILE_OPERATORS: MobileOperator[] = [
  { id: 'mtn', name: 'MTN Mobile Money', countries: ['Nigeria', 'Ghana', 'Uganda', 'Ivory Coast', 'Cameroon', 'South Africa', 'Rwanda', 'Zambia', 'Benin', 'Guinea', 'Liberia'] },
  { id: 'orange', name: 'Orange Money', countries: ['France', 'Senegal', 'Ivory Coast', 'Mali', 'Guinea', 'Cameroon', 'Morocco', 'Madagascar', 'Egypt'] },
  { id: 'vodafone', name: 'Vodafone Cash', countries: ['Ghana', 'Egypt', 'South Africa', 'Kenya'] },
  { id: 'airtel', name: 'Airtel Money', countries: ['Nigeria', 'Kenya', 'Uganda', 'Zambia', 'Malawi', 'Rwanda', 'India'] },
  { id: 'm-pesa', name: 'M-Pesa', countries: ['Kenya', 'Tanzania', 'Mozambique', 'Democratic Republic of the Congo', 'Ghana', 'Egypt'] },
  { id: 'wave', name: 'Wave', countries: ['Senegal', 'Ivory Coast', 'Mali', 'Burkina Faso'] },
  { id: 'opay', name: 'OPay', countries: ['Nigeria', 'Egypt', 'Morocco', 'South Africa', 'Ghana', 'Kenya', 'Ethiopia', 'Tanzania', 'Uganda', 'Algeria', 'Sudan'] },
  { id: 'paypal', name: 'PayPal', countries: ['United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Belgium', 'Austria', 'Switzerland', 'India', 'Singapore', 'Hong Kong', 'Japan', 'South Korea', 'Brazil', 'Mexico'] },
  { id: 'applepay', name: 'Apple Pay', countries: ['United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Italy', 'Spain', 'Ireland', 'Netherlands', 'Belgium', 'Switzerland', 'Austria', 'Singapore', 'Hong Kong', 'Japan', 'South Korea', 'United Arab Emirates', 'Saudi Arabia', 'New Zealand', 'Brazil'] },
  { id: 'googlepay', name: 'Google Pay', countries: ['United States', 'United Kingdom', 'India', 'Canada', 'Australia', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Belgium', 'Singapore', 'Hong Kong', 'Japan', 'South Korea', 'United Arab Emirates', 'Saudi Arabia', 'Brazil', 'Mexico', 'Poland', 'Russia', 'Ukraine'] },
  { id: 'alipay', name: 'Alipay', countries: ['China', 'Hong Kong', 'Singapore', 'Malaysia', 'Thailand', 'South Korea', 'Japan', 'Australia', 'United States', 'United Kingdom', 'Canada', 'Germany', 'France', 'Italy'] },
  { id: 'wechatpay', name: 'WeChat Pay', countries: ['China', 'Hong Kong', 'Malaysia', 'South Africa', 'Singapore'] },
  { id: 'binancepay', name: 'Binance Pay', countries: ['United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Belgium', 'Switzerland', 'Austria', 'Singapore', 'Hong Kong', 'Japan', 'South Korea', 'United Arab Emirates', 'Saudi Arabia', 'Brazil', 'Mexico', 'India', 'Nigeria', 'South Africa', 'Turkey', 'Ukraine'] },
];

export interface BankInfo {
  id: string;
  name: string;
  countries: string[];
}

export const BANKS: BankInfo[] = [
  { id: 'chase', name: 'JPMorgan Chase', countries: ['United States'] },
  { id: 'boa', name: 'Bank of America', countries: ['United States'] },
  { id: 'wells', name: 'Wells Fargo', countries: ['United States'] },
  { id: 'citi', name: 'Citibank', countries: ['United States', 'United Kingdom', 'Germany', 'France', 'Italy', 'Spain', 'Singapore', 'Hong Kong', 'United Arab Emirates', 'India', 'China', 'Brazil', 'Mexico', 'Australia'] },
  { id: 'hsbc', name: 'HSBC', countries: ['United Kingdom', 'Hong Kong', 'Singapore', 'United Arab Emirates', 'China', 'India', 'Australia', 'Canada', 'United States', 'France', 'Germany', 'Spain', 'Italy', 'Malaysia', 'Mexico', 'Turkey'] },
  { id: 'barclays', name: 'Barclays', countries: ['United Kingdom', 'United States', 'Germany', 'France', 'Spain', 'Italy', 'India', 'South Africa', 'UAE'] },
  { id: 'deutsche', name: 'Deutsche Bank', countries: ['Germany', 'United States', 'United Kingdom', 'Spain', 'Italy', 'France', 'China', 'India', 'Japan', 'Singapore', 'Hong Kong', 'UAE'] },
  { id: 'bnp', name: 'BNP Paribas', countries: ['France', 'Belgium', 'Italy', 'Spain', 'Germany', 'United States', 'United Kingdom', 'Poland', 'Turkey', 'Morocco', 'Algeria', 'Tunisia'] },
  { id: 'santander', name: 'Banco Santander', countries: ['Spain', 'United Kingdom', 'United States', 'Brazil', 'Mexico', 'Argentina', 'Chile', 'Colombia', 'Peru', 'Poland', 'Portugal', 'Germany', 'Italy'] },
  { id: 'ing', name: 'ING Bank', countries: ['Netherlands', 'Germany', 'Belgium', 'Spain', 'Italy', 'France', 'Poland', 'Australia', 'Romania', 'Turkey', 'Czech Republic'] },
  { id: 'comme', name: 'Commerzbank', countries: ['Germany', 'Poland', 'Czech Republic', 'Hungary', 'Slovakia', 'Romania', 'Bulgaria'] },
  { id: 'creditag', name: 'Credit Agricole', countries: ['France', 'Italy', 'Spain', 'Portugal', 'Greece', 'Morocco', 'Egypt', 'Ukraine', 'Poland', 'Romania', 'Serbia', 'Brazil', 'India'] },
  { id: 'socgen', name: 'Societe Generale', countries: ['France', 'Czech Republic', 'Romania', 'Russia', 'Morocco', 'Tunisia', 'Algeria', 'Ivory Coast', 'Senegal', 'Cameroon', 'Guinea', 'Ghana', 'Madagascar', 'India', 'China', 'Japan', 'Hong Kong', 'Singapore', 'Australia'] },
  { id: 'banque_populaire', name: 'Banque Populaire', countries: ['France'] },
  { id: 'caisse_epargne', name: "Caisse d'Epargne", countries: ['France'] },
  { id: 'credit_mutuel', name: 'Credit Mutuel', countries: ['France', 'Germany', 'Belgium', 'Luxembourg'] },
  { id: 'cic', name: 'CIC', countries: ['France'] },
  { id: 'la_banque_postale', name: 'La Banque Postale', countries: ['France'] },
  { id: 'lcl', name: 'LCL', countries: ['France'] },
  { id: 'boursobank', name: 'BoursoBank', countries: ['France'] },
  { id: 'fortuneo', name: 'Fortuneo Banque', countries: ['France'] },
  { id: 'monabanq', name: 'Monabanq', countries: ['France'] },
  { id: 'axa_banque', name: 'AXA Banque', countries: ['France', 'Belgium', 'Luxembourg'] },
  { id: 'credit_cooperatif', name: 'Credit Cooperatif', countries: ['France'] },
  { id: 'banque_palatine', name: 'Banque Palatine', countries: ['France'] },
  { id: 'qonto', name: 'Qonto', countries: ['France', 'Germany', 'Italy', 'Spain'] },
  { id: 'shine', name: 'Shine', countries: ['France'] },
  { id: 'wise', name: 'Wise', countries: ['France', 'United Kingdom', 'Germany', 'Spain', 'Italy', 'Belgium', 'Netherlands', 'Portugal', 'Ireland', 'Austria', 'Switzerland', 'Poland', 'Romania', 'Czech Republic', 'Hungary', 'Greece', 'Sweden', 'Denmark', 'Norway', 'Finland'] },
  { id: 'hello_bank', name: 'Hello bank!', countries: ['France', 'Belgium', 'Germany', 'Italy'] },
  { id: 'nickel', name: 'Nickel', countries: ['France', 'Spain', 'Belgium', 'Portugal', 'Germany'] },
  { id: 'n26', name: 'N26', countries: ['Germany', 'France', 'Spain', 'Italy', 'Austria', 'Belgium', 'Netherlands', 'Portugal', 'Ireland', 'Luxembourg', 'Finland', 'Estonia', 'Latvia', 'Lithuania', 'Slovenia', 'Slovakia', 'Greece'] },
  { id: 'revolut', name: 'Revolut', countries: ['United Kingdom', 'France', 'Germany', 'Spain', 'Italy', 'Ireland', 'Netherlands', 'Belgium', 'Portugal', 'Austria', 'Poland', 'Romania', 'Switzerland', 'Sweden', 'Denmark', 'Norway', 'Finland', 'Czech Republic', 'Hungary', 'Greece', 'Lithuania', 'Latvia', 'Estonia', 'Luxembourg', 'Croatia', 'Bulgaria', 'Slovakia', 'Slovenia', 'Cyprus', 'Malta'] },
  { id: 'unicredit', name: 'UniCredit', countries: ['Italy', 'Germany', 'Austria', 'Poland', 'Czech Republic', 'Hungary', 'Romania', 'Bulgaria', 'Croatia', 'Serbia', 'Bosnia and Herzegovina', 'Russia', 'Turkey'] },
  { id: 'intesa_sanpaolo', name: 'Intesa Sanpaolo', countries: ['Italy', 'Slovakia', 'Serbia', 'Croatia', 'Hungary', 'Slovenia', 'Romania', 'Bosnia and Herzegovina', 'Albania', 'Egypt'] },
  { id: 'fineco', name: 'FinecoBank', countries: ['Italy', 'United Kingdom'] },
  { id: 'poste_italiane', name: 'BancoPosta', countries: ['Italy'] },
  { id: 'bper', name: 'BPER Banca', countries: ['Italy'] },
  { id: 'banco_bpm', name: 'Banco BPM', countries: ['Italy'] },
  { id: 'monte_paschi', name: 'Banca Monte dei Paschi di Siena', countries: ['Italy'] },
  { id: 'bbva', name: 'BBVA', countries: ['Spain', 'Portugal', 'France', 'Italy', 'Germany', 'United Kingdom', 'Mexico', 'Turkey', 'Argentina', 'Colombia', 'Peru', 'Venezuela', 'Uruguay'] },
  { id: 'caixabank', name: 'CaixaBank', countries: ['Spain', 'Portugal'] },
  { id: 'bankinter', name: 'Bankinter', countries: ['Spain', 'Portugal', 'Ireland', 'Luxembourg'] },
  { id: 'sabadell', name: 'Banco Sabadell', countries: ['Spain', 'United Kingdom', 'Mexico'] },
  { id: 'abanca', name: 'Abanca', countries: ['Spain', 'Portugal', 'France', 'Germany', 'United Kingdom', 'Switzerland', 'Venezuela', 'Mexico', 'Panama', 'Brazil'] },
  { id: 'openbank', name: 'Openbank', countries: ['Spain', 'Portugal', 'Germany', 'Netherlands'] },
  { id: 'lloyds', name: 'Lloyds Bank', countries: ['United Kingdom'] },
  { id: 'natwest', name: 'NatWest', countries: ['United Kingdom'] },
  { id: 'nationwide', name: 'Nationwide Building Society', countries: ['United Kingdom'] },
  { id: 'halifax', name: 'Halifax', countries: ['United Kingdom'] },
  { id: 'monzo', name: 'Monzo', countries: ['United Kingdom', 'United States'] },
  { id: 'starling', name: 'Starling Bank', countries: ['United Kingdom'] },
  { id: 'abn_amro', name: 'ABN AMRO', countries: ['Netherlands', 'Belgium', 'Germany', 'France', 'United Kingdom'] },
  { id: 'rabobank', name: 'Rabobank', countries: ['Netherlands', 'Belgium', 'Germany', 'United Kingdom', 'Ireland', 'Australia', 'New Zealand', 'United States'] },
  { id: 'bunq', name: 'bunq', countries: ['Netherlands', 'Germany', 'France', 'Spain', 'Italy', 'Belgium', 'Ireland', 'Portugal', 'Austria', 'Luxembourg'] },
  { id: 'kbc', name: 'KBC Bank', countries: ['Belgium', 'Czech Republic', 'Slovakia', 'Hungary', 'Bulgaria', 'Ireland'] },
  { id: 'belfius', name: 'Belfius', countries: ['Belgium'] },
  { id: 'argenta', name: 'Argenta', countries: ['Belgium', 'Netherlands'] },
  { id: 'erste', name: 'Erste Bank', countries: ['Austria', 'Czech Republic', 'Slovakia', 'Hungary', 'Romania', 'Croatia', 'Serbia'] },
  { id: 'raiffeisen', name: 'Raiffeisen Bank', countries: ['Austria', 'Switzerland', 'Germany', 'Czech Republic', 'Slovakia', 'Hungary', 'Romania', 'Bulgaria', 'Croatia', 'Serbia', 'Bosnia and Herzegovina', 'Albania', 'Kosovo'] },
  { id: 'sparkasse', name: 'Sparkasse', countries: ['Germany', 'Austria'] },
  { id: 'dz_bank', name: 'DZ Bank', countries: ['Germany'] },
  { id: 'dkb', name: 'DKB', countries: ['Germany'] },
  { id: 'nordea', name: 'Nordea', countries: ['Sweden', 'Denmark', 'Norway', 'Finland', 'Estonia', 'Latvia', 'Lithuania', 'Poland'] },
  { id: 'danske_bank', name: 'Danske Bank', countries: ['Denmark', 'Norway', 'Sweden', 'Finland', 'Ireland', 'United Kingdom', 'Lithuania', 'Latvia', 'Estonia'] },
  { id: 'seb', name: 'SEB', countries: ['Sweden', 'Denmark', 'Norway', 'Finland', 'Estonia', 'Latvia', 'Lithuania', 'Germany', 'United Kingdom'] },
  { id: 'swedbank', name: 'Swedbank', countries: ['Sweden', 'Estonia', 'Latvia', 'Lithuania'] },
  { id: 'handelsbanken', name: 'Handelsbanken', countries: ['Sweden', 'Norway', 'Finland', 'Denmark', 'Netherlands', 'Luxembourg'] },
  { id: 'aib', name: 'AIB', countries: ['Ireland', 'United Kingdom'] },
  { id: 'bank_of_ireland', name: 'Bank of Ireland', countries: ['Ireland', 'United Kingdom'] },
  { id: 'permanent_tsb', name: 'Permanent TSB', countries: ['Ireland'] },
  { id: 'pko_bank_polski', name: 'PKO Bank Polski', countries: ['Poland'] },
  { id: 'pekao', name: 'Bank Pekao', countries: ['Poland'] },
  { id: 'mbank', name: 'mBank', countries: ['Poland', 'Czech Republic', 'Slovakia'] },
  { id: 'millennium_bcp', name: 'Millennium BCP', countries: ['Portugal', 'Poland', 'Switzerland', 'Mozambique', 'Angola'] },
  { id: 'caixa_geral', name: 'Caixa Geral de Depositos', countries: ['Portugal', 'France', 'Spain', 'Luxembourg', 'Switzerland', 'Germany', 'Belgium', 'United Kingdom', 'Angola', 'Mozambique'] },
  { id: 'otp_bank', name: 'OTP Bank', countries: ['Hungary', 'Bulgaria', 'Croatia', 'Serbia', 'Romania', 'Slovenia', 'Albania', 'Moldova', 'Montenegro'] },
  { id: 'alpha_bank', name: 'Alpha Bank', countries: ['Greece', 'Cyprus', 'Romania', 'United Kingdom'] },
  { id: 'eurobank', name: 'Eurobank', countries: ['Greece', 'Cyprus', 'Bulgaria', 'Luxembourg', 'United Kingdom'] },
  { id: 'standard', name: 'Standard Chartered', countries: ['United Kingdom', 'Hong Kong', 'Singapore', 'India', 'China', 'South Korea', 'United Arab Emirates', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Bahrain', 'Oman', 'Nigeria', 'Kenya', 'Ghana', 'Bangladesh', 'Pakistan', 'Indonesia', 'Malaysia', 'Thailand', 'Vietnam', 'Taiwan'] },
  { id: 'ubs', name: 'UBS', countries: ['Switzerland', 'United States', 'United Kingdom', 'Germany', 'France', 'Italy', 'Spain', 'Singapore', 'Hong Kong', 'Japan', 'Australia', 'Luxembourg', 'Austria', 'Netherlands', 'Belgium', 'China', 'India', 'UAE'] },
  { id: 'credit_suisse', name: 'Credit Suisse', countries: ['Switzerland', 'United States', 'United Kingdom', 'Germany', 'France', 'Italy', 'Spain', 'Singapore', 'Hong Kong', 'Japan', 'Australia', 'Luxembourg', 'Austria', 'Netherlands', 'Belgium', 'China', 'India', 'UAE', 'Brazil', 'Mexico'] },
  { id: 'icbc', name: 'ICBC', countries: ['China', 'Hong Kong', 'Singapore', 'Japan', 'South Korea', 'Australia', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Belgium', 'Luxembourg', 'United Kingdom', 'United States', 'Canada', 'Russia', 'India', 'Indonesia', 'Malaysia', 'Thailand', 'Vietnam', 'UAE', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Turkey', 'Brazil', 'Argentina', 'Mexico', 'South Africa', 'Nigeria', 'Kenya', 'Ghana', 'Egypt'] },
  { id: 'ccb', name: 'China Construction Bank', countries: ['China', 'Hong Kong', 'Singapore', 'Japan', 'South Korea', 'Australia', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Luxembourg', 'United Kingdom', 'United States', 'Russia', 'Malaysia', 'Vietnam', 'UAE', 'Saudi Arabia', 'Qatar', 'Brazil', 'Argentina', 'South Africa', 'Nigeria', 'Kenya', 'Ghana', 'Egypt', 'Zambia'] },
  { id: 'sbi', name: 'State Bank of India', countries: ['India', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Singapore', 'Hong Kong', 'UAE', 'Saudi Arabia', 'Qatar', 'Bahrain', 'Oman', 'Nepal', 'Bhutan', 'Sri Lanka', 'Mauritius', 'South Africa', 'Kenya', 'Tanzania'] },
  { id: 'hdfc', name: 'HDFC Bank', countries: ['India', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Singapore', 'Hong Kong', 'UAE', 'Saudi Arabia', 'Qatar', 'Bahrain', 'Kuwait', 'Oman', 'Kenya', 'South Africa'] },
  { id: 'axis', name: 'Axis Bank', countries: ['India', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Singapore', 'Hong Kong', 'UAE', 'Saudi Arabia', 'Qatar', 'Bahrain', 'Kuwait', 'Oman'] },
  { id: 'icici', name: 'ICICI Bank', countries: ['India', 'United Kingdom', 'United States', 'Canada', 'Singapore', 'Hong Kong', 'UAE', 'Saudi Arabia', 'Qatar', 'Bahrain', 'Oman', 'South Africa', 'Kenya', 'Mauritius', 'Sri Lanka', 'Bangladesh'] },
  { id: 'fnb', name: 'First National Bank', countries: ['South Africa', 'Namibia', 'Botswana', 'Zambia', 'Swaziland', 'Lesotho', 'Mozambique', 'Ghana', 'Tanzania'] },
  { id: 'absa', name: 'Absa Bank', countries: ['South Africa', 'Kenya', 'Botswana', 'Ghana', 'Mozambique', 'Seychelles', 'Tanzania', 'Uganda', 'Zambia', 'Namibia'] },
  { id: 'gtbank', name: 'Guaranty Trust Bank', countries: ['Nigeria', 'United Kingdom', 'Ghana', 'Gambia', 'Sierra Leone', 'Liberia', 'Guinea', 'Ivory Coast', 'Kenya', 'Tanzania', 'Uganda', 'Rwanda'] },
  { id: 'uba', name: 'United Bank for Africa', countries: ['Nigeria', 'Ghana', 'Kenya', 'Tanzania', 'Uganda', 'Cameroon', 'Gabon', 'Congo', 'Chad', 'Guinea', 'Liberia', 'Mali', 'Mozambique', 'Senegal', 'Sierra Leone', 'Togo', 'Zambia', 'United States', 'United Kingdom', 'France'] },
  { id: 'rbc', name: 'Royal Bank of Canada', countries: ['Canada', 'United States', 'United Kingdom', 'Germany', 'France', 'Spain', 'Caribbean'] },
  { id: 'td', name: 'TD Bank', countries: ['Canada', 'United States'] },
  { id: 'anz', name: 'ANZ Bank', countries: ['Australia', 'New Zealand', 'Singapore', 'Hong Kong', 'Japan', 'China', 'India', 'Indonesia', 'Vietnam', 'Philippines', 'Cambodia', 'Laos', 'Myanmar', 'Taiwan', 'South Korea', 'United Kingdom', 'United States', 'Germany', 'France'] },
  { id: 'commbank', name: 'Commonwealth Bank', countries: ['Australia', 'New Zealand', 'Singapore', 'Hong Kong', 'China', 'Japan', 'Indonesia', 'Vietnam', 'India', 'United Kingdom', 'United States'] },
  { id: 'mufg', name: 'MUFG Bank', countries: ['Japan', 'United States', 'United Kingdom', 'Germany', 'France', 'Netherlands', 'Spain', 'Italy', 'Singapore', 'Hong Kong', 'China', 'South Korea', 'Thailand', 'Vietnam', 'Indonesia', 'Malaysia', 'Philippines', 'India', 'Australia', 'Brazil', 'Mexico', 'UAE', 'Saudi Arabia', 'Turkey', 'Russia'] },
];

// Get operators/banks available for a country
export function getMobileOperatorsForCountry(country: string) {
  return MOBILE_OPERATORS.filter(op => op.countries.includes(country));
}

export function getBanksForCountry(country: string) {
  return BANKS.filter(b => b.countries.includes(country));
}

export function validateCryptoAddress(address: string, coinSymbol: string, networkId: string): { valid: boolean; error: string } {
  const coin = CRYPTO_COINS.find(c => c.symbol === coinSymbol);
  if (!coin) return { valid: false, error: 'Unknown cryptocurrency' };
  const network = coin.networks.find(n => n.id === networkId);
  if (!network) return { valid: false, error: 'Unknown network for this coin' };
  if (!address.trim()) return { valid: false, error: 'Wallet address is required' };
  if (!network.regex.test(address.trim())) return { valid: false, error: `Invalid address format for ${network.name}. Expected format: ${network.prefix}...` };
  return { valid: true, error: '' };
}

// ═══════════════════════════════════════════════════════════
// ─── TRANSACTION HELPERS ───
// ═══════════════════════════════════════════════════════════

export interface MFTransaction {
  id: string;
  userId: string;
  userName: string;
  email: string;
  type: 'deposit' | 'withdrawal' | 'demand_payment';
  status: 'pending' | 'approved' | 'rejected';
  amount: number;
  description: string;
  proofImage?: string;
  txHash?: string;
  method?: string;
  methodDetails?: any;
  createdAt: string;
  updatedAt?: string;
  offerTitle?: string;
  offerId?: string;
  grossProfit?: number;
  platformFee?: number;
  managementFee?: number;
  netProfit?: number;
}

const TX_KEY = 'mf_transactions';

export function getTransactions(): MFTransaction[] {
  try { const raw = accountLocalStorage.getItem(TX_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}

export function saveTransaction(tx: MFTransaction) {
  const txs = getTransactions();
  const existingIndex = txs.findIndex(existing => existing.id === tx.id);
  if (existingIndex >= 0) {
    txs[existingIndex] = { ...txs[existingIndex], ...tx };
  } else {
    txs.push(tx);
  }
  accountLocalStorage.setItem(TX_KEY, JSON.stringify(txs));
}

export function updateTransaction(id: string, updates: Partial<MFTransaction>) {
  const txs = getTransactions();
  const idx = txs.findIndex(t => t.id === id);
  if (idx >= 0) { txs[idx] = { ...txs[idx], ...updates, updatedAt: new Date().toISOString() }; accountLocalStorage.setItem(TX_KEY, JSON.stringify(txs)); }
}

export function getUserTransactions(email: string): MFTransaction[] {
  return getTransactions().filter(t => t.email === email);
}

export function getPendingTransactions(type?: string): MFTransaction[] {
  const txs = getTransactions().filter(t => t.status === 'pending');
  return type ? txs.filter(t => t.type === type) : txs;
}

// ═══════════════════════════════════════════════════════════
// ─── USER DEMAND MANAGEMENT ───
// ═══════════════════════════════════════════════════════════

const UD_KEY = 'mf_user_demands';

export function getUserDemands(): UserDemand[] {
  try { const raw = accountLocalStorage.getItem(UD_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}

export function getUserActiveDemands(): UserDemand[] {
  return getUserDemands().filter(d => d.status === 'active');
}

export function getUserFulfilledDemands(): UserDemand[] {
  return getUserDemands().filter(d => d.status === 'fulfilled');
}

export function saveUserDemand(demand: UserDemand) {
  const demands = getUserDemands();
  demands.push(demand);
  accountLocalStorage.setItem(UD_KEY, JSON.stringify(demands));
}

export function updateUserDemand(id: string, updates: Partial<UserDemand>) {
  const demands = getUserDemands();
  const idx = demands.findIndex(d => d.id === id);
  if (idx >= 0) { demands[idx] = { ...demands[idx], ...updates }; accountLocalStorage.setItem(UD_KEY, JSON.stringify(demands)); }
}

export function deleteUserDemand(id: string) {
  const demands = getUserDemands().filter(d => d.id !== id);
  accountLocalStorage.setItem(UD_KEY, JSON.stringify(demands));
}

// Get all user demands for current email
export function getDemandsForEmail(_email: string): UserDemand[] {
  return getUserDemands();
}

// ═══════════════════════════════════════════════════════════
// ─── TRADE CATALOG (105,000+ trades) ───
// ═══════════════════════════════════════════════════════════

const TRADES_BATCH_DIR = '/trades';
const TRADES_STORAGE_KEY = 'mf_admin_trades';
const ROTATION_KEY = 'mf_trade_rotation';
const TRADE_EXEC_KEY = 'mf_trade_exec_counter';

// Lightweight index entry
interface TradeIndexEntry {
  id: string;
  cat: string;
  vip: number;
  batch: number;
  title: string;
  client: string;
  country: string;
}

let indexCache: TradeIndexEntry[] | null = null;
let batchCache: Map<number, TradeOpportunity[]> = new Map();
let userTradesCache: TradeOpportunity[] | null = null;

// Generate next trade execution ID: MF_DD_MM_52XXX
export function getNextTradeExecId(): string {
  const counter = parseInt(accountLocalStorage.getItem(TRADE_EXEC_KEY) || '0');
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const next = counter + 1;
  accountLocalStorage.setItem(TRADE_EXEC_KEY, String(next));
  return `MF_${day}_${month}_52${String(next).padStart(3, '0')}`;
}

// Read .gz assets safely whether the dev server auto-decodes gzip or returns raw gzip bytes.
async function decompressGzip(response: Response): Promise<string> {
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const isRawGzip = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;

  if (!isRawGzip) {
    return new TextDecoder().decode(bytes);
  }

  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Gzip decompression is not supported by this browser');
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  const decompressed = stream.pipeThrough(new DecompressionStream('gzip'));
  return new Response(decompressed).text();
}

// Load the lightweight index (~1MB compressed)
export async function loadTradeIndex(): Promise<TradeIndexEntry[]> {
  if (indexCache) return indexCache;
  try {
    // Try compressed version first
    let res = await fetch(`${TRADES_BATCH_DIR}/index.json.gz`);
    let text: string;
    if (res.ok) {
      text = await decompressGzip(res);
    } else {
      res = await fetch(`${TRADES_BATCH_DIR}/index.json`);
      if (!res.ok) { indexCache = []; return []; }
      text = await res.text();
    }
    const data = JSON.parse(text) as TradeIndexEntry[];
    indexCache = data;
    return indexCache;
  } catch (error) {
    console.error('Failed to load trade index:', error);
    indexCache = [];
    return [];
  }
}

// Load a specific batch
export async function loadTradeBatch(batchNum: number): Promise<TradeOpportunity[]> {
  if (batchCache.has(batchNum)) return batchCache.get(batchNum)!;
  try {
    const res = await fetch(`${TRADES_BATCH_DIR}/batch-${String(batchNum).padStart(2, '0')}.json.gz`);
    if (!res.ok) return [];
    const text = await decompressGzip(res);
    const data = JSON.parse(text) as TradeOpportunity[];
    batchCache.set(batchNum, data);
    return data;
  } catch (error) {
    console.error(`Failed to load trade batch ${batchNum}:`, error);
    return [];
  }
}

// Load specific trades by IDs
export async function loadTradesByIds(ids: string[]): Promise<TradeOpportunity[]> {
  if (ids.length === 0) return [];
  const index = await loadTradeIndex();
  if (index.length === 0) return [];
  const idSet = new Set(ids);
  const batchMap: Map<number, string[]> = new Map();
  for (const entry of index) {
    if (idSet.has(entry.id)) {
      if (!batchMap.has(entry.batch)) batchMap.set(entry.batch, []);
      batchMap.get(entry.batch)!.push(entry.id);
    }
  }
  const results: TradeOpportunity[] = [];
  for (const [batchNum, batchIds] of batchMap) {
    const batch = await loadTradeBatch(batchNum);
    if (batch.length === 0) continue;
    const batchIdSet = new Set(batchIds);
    results.push(...batch.filter(t => batchIdSet.has(t.id)));
  }
  return results;
}

// Load user-facing 10k trades (single file, ~3MB)
async function loadUserTrades(): Promise<TradeOpportunity[]> {
  if (userTradesCache) return userTradesCache;
  try {
    const res = await fetch(`${TRADES_BATCH_DIR}/user-trades.json.gz`);
    if (!res.ok) {
      const curatedIds = new Set(CURATED_RECENT_TRADES.map(trade => trade.id));
      userTradesCache = [
        ...CURATED_RECENT_TRADES,
        ...TRADE_OPPORTUNITIES.filter(trade => !curatedIds.has(trade.id)),
      ];
      return userTradesCache;
    }
    const text = await decompressGzip(res);
    const data = JSON.parse(text) as TradeOpportunity[];
    const curatedIds = new Set(CURATED_RECENT_TRADES.map(trade => trade.id));
    userTradesCache = [
      ...CURATED_RECENT_TRADES,
      ...data.filter(trade => !curatedIds.has(trade.id)),
    ];
    return userTradesCache;
  } catch (error) {
    console.error('Failed to load user trades:', error);
    const curatedIds = new Set(CURATED_RECENT_TRADES.map(trade => trade.id));
    userTradesCache = [
      ...CURATED_RECENT_TRADES,
      ...TRADE_OPPORTUNITIES.filter(trade => !curatedIds.has(trade.id)),
    ];
    return userTradesCache;
  }
}

// Get trades for admin (localStorage or defaults)
export function getAdminTrades(): TradeOpportunity[] {
  try {
    const saved = accountLocalStorage.getItem(TRADES_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return TRADE_OPPORTUNITIES;
}

// Save trades (admin edits)
export function saveTradeOpportunities(trades: TradeOpportunity[]) {
  accountLocalStorage.setItem(TRADES_STORAGE_KEY, JSON.stringify(trades));
}

export function resetTradeOpportunities() {
  accountLocalStorage.removeItem(TRADES_STORAGE_KEY);
}

export function getTradeById(id: string): TradeOpportunity | undefined {
  return getAdminTrades().find(t => t.id === id);
}

// ═══════════════════════════════════════════════════════════
// ─── ROTATION SYSTEM (10k visible / 105k total) ───
// ═══════════════════════════════════════════════════════════

interface RotationState {
  lastRotationDate: string;
  visibleTradeIds: string[];
  tradeShowHistory: Record<string, string[]>;
}

function getRotationState(): RotationState {
  try {
    const raw = accountLocalStorage.getItem(ROTATION_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { lastRotationDate: '', visibleTradeIds: [], tradeShowHistory: {} };
}

function saveRotationState(state: RotationState) {
  accountLocalStorage.setItem(ROTATION_KEY, JSON.stringify(state));
}

const VISIBLE_TRADE_TARGET_COUNT = 300;
const VISIBLE_TRADES_PER_VIP = 75;
const DUPLICATE_TITLE_SPACING = 12;

function normalizeTradeDemandTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(new|latest|bulk|wholesale|premium|original|brand|high|quality|2024|2025|2026)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function spreadDuplicateTradeTitles(trades: TradeOpportunity[], targetCount: number): TradeOpportunity[] {
  const pool = [...trades];
  const result: TradeOpportunity[] = [];

  while (pool.length > 0 && result.length < targetCount) {
    const recentTitles = new Set(
      result
        .slice(-DUPLICATE_TITLE_SPACING)
        .map(trade => normalizeTradeDemandTitle(trade.demand.title) || trade.demand.title || trade.id)
    );
    const nextIndex = pool.findIndex((trade) => {
      const key = normalizeTradeDemandTitle(trade.demand.title) || trade.demand.title || trade.id;
      return !recentTitles.has(key);
    });
    const [next] = pool.splice(nextIndex >= 0 ? nextIndex : 0, 1);
    result.push(next);
  }

  return result;
}

// Select trades with rotation: 300 visible, max 2x/month, repeated titles spaced apart
export async function getVisibleTrades(userVipLevel: number): Promise<TradeOpportunity[]> {
  const today = new Date().toISOString().split('T')[0];
  const state = getRotationState();

  // Load user trades
  const allTrades = await loadUserTrades();

  // Filter by VIP level
  const eligible = allTrades.filter(t => t.demand.vipRequired <= userVipLevel);
  const curatedEligibleIds = new Set(
    CURATED_RECENT_TRADES
      .filter(trade => trade.demand.vipRequired <= userVipLevel)
      .map(trade => trade.id)
  );

  // Check if we already have today's selection
  if (state.lastRotationDate === today && state.visibleTradeIds.length > 0) {
    const eligibleById = new Map(eligible.map(t => [t.id, t]));
    const currentSelection = state.visibleTradeIds
      .map(id => eligibleById.get(id))
      .filter((trade): trade is TradeOpportunity => Boolean(trade));
    const compactSelection = spreadDuplicateTradeTitles(currentSelection, VISIBLE_TRADE_TARGET_COUNT);
    const desiredMinimum = Math.min(VISIBLE_TRADE_TARGET_COUNT, eligible.length);
    const includesCuratedTrades = compactSelection.some(trade => curatedEligibleIds.has(trade.id));
    if (compactSelection.length >= Math.min(100, desiredMinimum) && includesCuratedTrades) {
      state.visibleTradeIds = compactSelection.map(t => t.id);
      saveRotationState(state);
      return compactSelection;
    }
    state.visibleTradeIds = [];
  }

  // Clean history older than 30 days
  const monthAgo = new Date();
  monthAgo.setDate(monthAgo.getDate() - 30);
  const monthAgoStr = monthAgo.toISOString().split('T')[0];
  const history = state.tradeShowHistory;
  for (const id of Object.keys(history)) {
    history[id] = history[id].filter((d: string) => d >= monthAgoStr);
    if (history[id].length === 0) delete history[id];
  }

  // Filter out trades shown 2+ times this month
  const available = eligible.filter(t => {
    const h = history[t.id] || [];
    return h.length < 2;
  });

  // Select a balanced starter set per VIP level, then fill from the remaining eligible trades.
  const selected: TradeOpportunity[] = available.filter(trade => curatedEligibleIds.has(trade.id)).slice(0, 40);
  const perVip = VISIBLE_TRADES_PER_VIP;

  for (let vip = 0; vip <= 4; vip++) {
    const alreadySelected = new Set(selected.map(t => t.id));
    const vipTrades = available.filter(t => t.demand.vipRequired === vip && !alreadySelected.has(t.id));
    const shuffled = [...vipTrades].sort(() => Math.random() - 0.5);
    selected.push(...shuffled.slice(0, Math.min(perVip, shuffled.length)));
  }

  // Fill remaining if any VIP level didn't have enough
  const targetCount = VISIBLE_TRADE_TARGET_COUNT;
  const remaining = targetCount - selected.length;
  if (remaining > 0) {
    const alreadySelected = new Set(selected.map(t => t.id));
    const extras = available
      .filter(t => !alreadySelected.has(t.id))
      .sort(() => Math.random() - 0.5)
      .slice(0, remaining);
    selected.push(...extras);
  }

  const finalSelection = spreadDuplicateTradeTitles(selected.sort(() => Math.random() - 0.5), targetCount);

  // Update state
  for (const t of finalSelection) {
    if (!history[t.id]) history[t.id] = [];
    history[t.id].push(today);
  }
  state.lastRotationDate = today;
  state.visibleTradeIds = finalSelection.map(t => t.id);
  state.tradeShowHistory = history;
  saveRotationState(state);

  return finalSelection;
}

// Get all trade IDs for admin (from index)
export async function getAllTradeIds(): Promise<TradeIndexEntry[]> {
  return loadTradeIndex();
}

export function getTradeOpportunityById(id: string): TradeOpportunity | undefined {
  return TRADE_OPPORTUNITIES.find(t => t.id === id);
}

export function getCompatibleTradesForUser(userVipLevel: number): TradeOpportunity[] {
  return TRADE_OPPORTUNITIES.filter(t => t.demand.vipRequired <= userVipLevel);
}

// ═══════════════════════════════════════════════════════════
// ─── USER TRADE MANAGEMENT ───
// ═══════════════════════════════════════════════════════════

const UT_KEY = 'mf_user_trades';

export function getUserTrades(): UserTrade[] {
  try { const raw = accountLocalStorage.getItem(UT_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}

export function getUserBuyingTrades(): UserTrade[] {
  return getUserTrades().filter(t => t.status === 'buying');
}

export function getUserReadyTrades(): UserTrade[] {
  return getUserTrades().filter(t => t.status === 'ready_to_fulfill');
}

export function getUserFulfilledTrades(): UserTrade[] {
  return getUserTrades().filter(t => ['fulfilled', 'payment_pending', 'payment_approved'].includes(t.status));
}

// Count how many BUY trades the user created TODAY
export function getDailyBuyCount(): number {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const trades = getUserTrades();
    return trades.filter(t => t.status === 'buying' && t.createdAt && t.createdAt.startsWith(todayStr)).length;
  } catch { return 0; }
}

export function saveUserTrade(trade: UserTrade) {
  const trades = getUserTrades();
  trades.push(trade);
  accountLocalStorage.setItem(UT_KEY, JSON.stringify(trades));
}

export function updateUserTrade(id: string, updates: Partial<UserTrade>) {
  const trades = getUserTrades();
  const idx = trades.findIndex(t => t.id === id);
  if (idx >= 0) { trades[idx] = { ...trades[idx], ...updates }; accountLocalStorage.setItem(UT_KEY, JSON.stringify(trades)); }
}

export function deleteUserTrade(id: string) {
  const trades = getUserTrades().filter(t => t.id !== id);
  accountLocalStorage.setItem(UT_KEY, JSON.stringify(trades));
}

// Check if a trade has purchased enough lots to fulfill
export function checkReadyToFulfill(trade: UserTrade): boolean {
  return trade.totalLotsPurchased >= trade.demandTotalLots;
}

// ═══════════════════════════════════════════════════════════
// ─── VIP LOT ELIGIBILITY ───
// ═══════════════════════════════════════════════════════════

export interface LotEligibility {
  canBuy: boolean;
  maxLots: number;       // max lots user can buy at once
  reason: string;        // human-readable reason
}

// Check if user can buy a lot at the given price
// VIP eligibility is based on price PER LOT (not per unit)
// Legacy affordability helper kept for old local fallbacks.
export function getLotEligibility(pricePerLot: number, userVipLevel: number): LotEligibility {
  const vipLevels = getStoredVipLevels();
  const vip = vipLevels.find(v => v.level === userVipLevel) || vipLevels[0];
  
  if (pricePerLot > vip.maxTrade) {
    // Need higher VIP
    const neededVip = vipLevels.find(v => v.level > userVipLevel && pricePerLot <= v.maxTrade);
    if (neededVip) {
      return { canBuy: false, maxLots: 0, reason: `VIP ${neededVip.level}+ required (lot price $${pricePerLot.toLocaleString()} exceeds your $${vip.maxTrade.toLocaleString()} limit)` };
    }
    return { canBuy: false, maxLots: 0, reason: `Lot price $${pricePerLot.toLocaleString()} exceeds all VIP limits` };
  }
  
  if (pricePerLot < vip.minTrade) {
    return { canBuy: false, maxLots: 0, reason: `Minimum balance $${vip.minTrade} required` };
  }
  
  // Can buy multiple lots as long as each individual lot is within limit
  const maxLots = Math.floor(vip.maxTrade / Math.max(pricePerLot, 1));
  return { canBuy: true, maxLots, reason: `Eligible — up to ${maxLots} lot(s) per transaction` };
}

// ═══════════════════════════════════════════════════════════
// ─── PROFIT CALCULATION (BROKERAGE MODEL) ───
// ═══════════════════════════════════════════════════════════

export interface ProfitBreakdown {
  grossProfit: number;
  platformFee: number;
  logisticsFee: number;
  netProfit: number;
  platformFeeRate: number;
  logisticsFeeRate: number;
  invested: number;
  revenue: number;
}

// Calculate profit for the car order model:
// Buy locks the order cost, fulfillment generates the VIP-based payout.
// Net Result = campaign value * configured promoter rate or fixed campaign amount.
// Reserved Campaigns can apply a multiplier before the net result is credited.
export function calculateBrokerageProfit(
  lotsPurchased: number,
  demandPricePerLot: number,   // selling price per lot
  supplyPricePerLot: number,    // buying price per lot
  userVipLevel: number
): ProfitBreakdown {
  const invested = lotsPurchased * supplyPricePerLot;
  const vehicleProfit = calculateVehicleOrderProfit(invested, userVipLevel);
  const revenue = lotsPurchased * demandPricePerLot;
  return {
    grossProfit: vehicleProfit.grossProfit,
    platformFee: vehicleProfit.platformFee,
    logisticsFee: vehicleProfit.logisticsFee,
    netProfit: vehicleProfit.netProfit,
    platformFeeRate: vehicleProfit.platformFeeRate,
    logisticsFeeRate: vehicleProfit.logisticsFeeRate,
    invested,
    revenue,
  };
}

// ═══════════════════════════════════════════════════════════
// ─── VIP UPGRADE MANAGEMENT ───
// ═══════════════════════════════════════════════════════════

const VUP_KEY = 'mf_vip_upgrades';

export function getVipUpgrades(): VipUpgradeRequest[] {
  try { const raw = accountLocalStorage.getItem(VUP_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}

export function saveVipUpgrade(req: VipUpgradeRequest) {
  const upgrades = getVipUpgrades();
  upgrades.push(req);
  accountLocalStorage.setItem(VUP_KEY, JSON.stringify(upgrades));
}

export function updateVipUpgrade(id: string, status: 'approved' | 'rejected', note?: string): VipUpgradeRequest | undefined {
  const upgrades = getVipUpgrades();
  const idx = upgrades.findIndex(u => u.id === id);
  if (idx >= 0) {
    upgrades[idx] = { ...upgrades[idx], status, reviewedAt: new Date().toISOString(), reviewNote: note };
    accountLocalStorage.setItem(VUP_KEY, JSON.stringify(upgrades));
    return upgrades[idx];
  }
}

// ═══════════════════════════════════════════════════════════
// ─── SUPPORT TICKET MANAGEMENT ───
// ═══════════════════════════════════════════════════════════

const TK_KEY = 'mf_support_tickets';

export function getSupportTickets(): SupportTicket[] {
  try { const raw = accountLocalStorage.getItem(TK_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}

export function getUserTickets(email: string): SupportTicket[] {
  return getSupportTickets().filter(t => t.email === email);
}

export function saveSupportTicket(ticket: SupportTicket) {
  const tickets = getSupportTickets();
  tickets.push(ticket);
  accountLocalStorage.setItem(TK_KEY, JSON.stringify(tickets));
}

export function updateSupportTicket(id: string, updates: Partial<SupportTicket>) {
  const tickets = getSupportTickets();
  const idx = tickets.findIndex(t => t.id === id);
  if (idx >= 0) { tickets[idx] = { ...tickets[idx], ...updates, updatedAt: new Date().toISOString() }; accountLocalStorage.setItem(TK_KEY, JSON.stringify(tickets)); }
}

// Legacy profit calc for offer-based demands (kept for compatibility)
export function calculateProfit(lotCount: number, pricePerLot: number, roi: number, userVipLevel: number): ProfitBreakdown {
  const invested = lotCount * pricePerLot;
  const vehicleProfit = calculateVehicleOrderProfit(invested, userVipLevel);
  return {
    grossProfit: vehicleProfit.grossProfit,
    platformFee: vehicleProfit.platformFee,
    logisticsFee: vehicleProfit.logisticsFee,
    netProfit: vehicleProfit.netProfit,
    platformFeeRate: vehicleProfit.platformFeeRate,
    logisticsFeeRate: vehicleProfit.logisticsFeeRate,
    invested,
    revenue: vehicleProfit.payout,
  };
}
