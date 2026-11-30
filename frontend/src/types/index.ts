export interface User {
  trainingEnabled?: boolean;
  trainingCompleted?: boolean;
  trainingEligible?: boolean;
  mentorTrainingUsedAt?: string | null;
  mentorTrainingEndReason?: string;
  trainingSessionId?: string | null;
  isMentorAccount?: boolean;
  id: string;
  name: string;
  username?: string;
  legalName?: string;
  email: string;
  emailVerified?: boolean;
  phone: string;
  vipLevel: number;
  balance: number;
  frozenBalance?: number;
  totalProfit: number;
  todayProfit: number;
  captureTotalOperations?: number;
  captureReviewCompleted?: number;
  captureReviewTotal?: number;
  captureNegativeAmount?: number;
  captureWalletTransactions?: import('@/data/store').MFTransaction[];
  referralCode: string;
  avatar?: string;
  kycVerified: boolean;
  kycStatus: string;
  kycDocument?: string;
  isAdmin: boolean;
  isDefaultTeamUser?: boolean;
  isActive: boolean;
  twoFactorEnabled?: boolean;
}

export interface NotificationMetadata {
  action?: string;
  kycStatus?: string;
  kycVerified?: boolean;
  [key: string]: unknown;
}

export interface Offer {
  id: string;
  title: string;
  category: string;
  description: string;
  buyPrice: number;
  sellPrice: number;
  estimatedProfit: number;
  roi: number;
  stock: number;
  vipRequired: number;
  companyName: string;
  image: string;
  status: 'Active' | 'Reserved' | 'Completed';
  location: string;
  // Lot system
  totalAmount: number;
  lotSize: number;
  totalLots: number;
  minLots: number;
  maxLots: number;
  pricePerLot: number;
}

export interface Demand {
  id: string;
  title: string;
  clientName: string;
  description: string;
  sellPrice: number;
  quantity: number;
  urgency: 'Low' | 'Medium' | 'High' | 'Urgent';
  location: string;
  category: string;
  possibleMargin: number;
  status: 'Open' | 'In Progress' | 'Fulfilled';
  deadline: string;
  // Lot system
  totalAmount: number;
  lotSize: number;
  totalLots: number;
  minLots: number;
  maxLots: number;
  pricePerLot: number;
}

/** A demand created when a user buys an offer */
export interface UserDemand {
  id: string;
  offerId: string;
  offerTitle: string;
  companyName: string;
  category: string;
  country: string;
  description: string;
  image: string;
  roi: number;
  vipRequired: number;
  lots: number;
  cost: number;
  status: 'active' | 'fulfilled' | 'cancelled';
  boughtAt: string;
  fulfilledAt?: string;
  // Profit breakdown after fulfillment
  grossProfit?: number;
  platformFee?: number;
  managementFee?: number;
  netProfit?: number;
  fulfillmentTxId?: string;
}

// ─── NEW: Brokerage Trade System ───

/** A supply offer from a vendor/manufacturer */
export interface SupplyOffer {
  id: string;
  supplierName: string;
  supplierCountry: string;
  description: string;
  pricePerUnit: number;     // buy price per unit
  pricePerLot: number;      // buy price per lot
  lotSize: number;          // units per lot
  totalLots: number;
  minLots: number;
  maxLots: number;
  stock: number;
  roi: number;              // potential ROI vs demand price
  deliveryTime: string;
  image: string;
  vipRequired: number;
  verified?: boolean;
  verificationLabel?: string;
  sourceUrl?: string;
}

/** Company reference info for the demander */
export interface CompanyRef {
  taxId: string;
  businessReg: string;
  website: string;
  rating: number;
  yearsActive: number;
  completedOrders: number;
}

/** A demand from a buyer/client */
export interface TradeDemand {
  id: string;
  title: string;
  clientName: string;
  description: string;
  category: string;
  country: string;
  specifications: string;
  quantityNeeded: number;
  quantityFilled: number;
  quantityRemaining: number;
  pricePerUnit: number;     // selling price per unit to client
  totalBudget: number;
  lotSize: number;
  totalLots: number;
  minLots: number;
  maxLots: number;
  pricePerLot: number;      // selling price per lot to client
  deadline: string;
  urgency: 'Low' | 'Medium' | 'High' | 'Urgent';
  image: string;
  vipRequired: number;
  companyRefs: CompanyRef;
  contactEmail: string;
  sourceUrl?: string;
  assignedOrderId?: string;
  sequencePosition?: number;
}

/** A complete trade opportunity = demand + compatible supply offers */
export interface TradeOpportunity {
  id: string;
  demand: TradeDemand;
  supplyOffers: SupplyOffer[];
  bestRoi?: number;
  profileImage?: string;
  assignedOrderId?: string;
  sequencePosition?: number;
}

/** A user-initiated trade (purchase + fulfillment tracking) */
export interface UserTrade {
  id: string;
  userId?: string;
  userName?: string;
  email?: string;
  opportunityId: string;
  demandTitle: string;
  clientName: string;
  category: string;
  demandImage: string;
  demandCountry: string;
  // Purchase tracking
  purchases: TradePurchase[];
  totalLotsPurchased: number;
  totalInvested: number;
  // Demand specs
  demandPricePerLot: number;    // selling price
  demandLotSize: number;
  demandTotalLots: number;
  // Status
  status: 'awaiting_fulfillment' | 'buying' | 'ready_to_fulfill' | 'fulfilled' | 'payment_pending' | 'payment_approved' | 'cancelled';
  createdAt: string;
  fulfilledAt?: string;
  // Profit (filled on fulfill)
  grossProfit?: number;
  platformFee?: number;
  logisticsFee?: number;
  netProfit?: number;
  platformFeeRate?: number;
  logisticsFeeRate?: number;
  // Payment
  fulfillmentTxId?: string;
  paymentApprovedAt?: string;
  creditedAmount?: number;
  assignedOrderId?: string;
  sequencePosition?: number;
  frozenBalance?: number;
  requiresBalanceClear?: boolean;
  minimumFulfillBalance?: number;
  projectedNegativeBalance?: number;
  wentNegative?: boolean;
}

/** A single purchase from a supplier */
export interface TradePurchase {
  offerId: string;
  supplierName: string;
  supplierCountry: string;
  lots: number;
  pricePerLot: number;
  totalCost: number;
  boughtAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'deposit' | 'withdrawal' | 'profit' | 'commission' | 'fee' | 'salary_bonus';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  method?: string;
  proofImage?: string;
  createdAt: string;
  description: string;
}

export interface Operation {
  id: string;
  userId: string;
  offerId: string;
  demandId?: string;
  investedAmount: number;
  expectedProfit: number;
  actualProfit: number;
  lotsPurchased: number;
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  createdAt: string;
  completedAt?: string;
}

export interface VIPLevel {
  level: number;
  name: string;
  minTrade: number;
  maxTrade: number;
  minProfit: number;
  maxProfit: number;
  platformFee: number;
  managementFee: number;
  maxDailyOrders: number;
  upgradeCost: number;
  benefits: string[];
  color: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  avatar: string;
  totalProfit: number;
  operations: number;
  vipLevel: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earned: boolean;
  earnedAt?: string;
  color: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
  metadata?: NotificationMetadata;
}

export interface KYCDocument {
  id: string;
  userId: string;
  idCardFront?: string;
  idCardBack?: string;
  selfie?: string;
  proofOfAddress?: string;
  status: 'not_submitted' | 'pending' | 'approved' | 'rejected';
  submittedAt?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface VipUpgradeRequest {
  id: string;
  userId: string;
  userName: string;
  email: string;
  fromLevel: number;
  toLevel: number;
  cost: number;
  proofImage: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  email: string;
  subject: string;
  category: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  createdAt: string;
  updatedAt?: string;
  adminReply?: string;
}
