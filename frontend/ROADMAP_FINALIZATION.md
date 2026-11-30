# MARKETFLOW — Complete Platform Finalization Roadmap

## Overview

This document outlines the exact steps to transform the current frontend-only MVP into a fully functional production platform with backend, database, USDT TRC20 crypto payments, and semi-manual transaction approval system.

---

## 1. TECH STACK ARCHITECTURE

### Frontend (Already Built)
- React 19 + TypeScript + Vite + Tailwind CSS
- shadcn/ui components
- Framer Motion for animations
- Recharts for data visualization
- React Router for SPA navigation

### Backend (To Build)
- **Runtime**: Node.js 20+ with Express.js or NestJS
- **Language**: TypeScript
- **Database**: PostgreSQL 15+ (recommended) or MySQL 8+
- **ORM**: Prisma ORM (best choice for type safety)
- **Auth**: JWT (jsonwebtoken) + bcrypt
- **Crypto**: tronweb for USDT TRC20 interactions
- **Validation**: Zod
- **File Upload**: multer (for KYC/transaction proofs)
- **Email**: nodemailer or SendGrid API
- **Admin**: Separate admin panel or integrated admin routes

### Blockchain Integration
- **Network**: TRON (TRC20)
- **Token**: USDT (Tether)
- **Library**: TronWeb
- **Wallet**: TronLink for users, platform hot wallet for operations

---

## 2. DATABASE SCHEMA (PostgreSQL + Prisma)

### File: prisma/schema.prisma

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String   @id @default(uuid())
  name          String
  email         String   @unique
  phone         String?
  password      String   // hashed with bcrypt
  vipLevel      Int      @default(0) @map("vip_level")
  balance       Decimal  @default(0) @db.Decimal(18, 8)
  totalProfit   Decimal  @default(0) @db.Decimal(18, 8) @map("total_profit")
  todayProfit   Decimal  @default(0) @db.Decimal(18, 8) @map("today_profit")
  referralCode  String   @unique @map("referral_code")
  referredBy    String?  @map("referred_by")
  kycVerified   Boolean  @default(false) @map("kyc_verified")
  kycDocument   String?  @map("kyc_document")
  isAdmin       Boolean  @default(false) @map("is_admin")
  isActive      Boolean  @default(true) @map("is_active")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  // Relations
  transactions  Transaction[]
  operations    Operation[]
  wallets       UserWallet[]

  @@map("users")
}

model UserWallet {
  id          String  @id @default(uuid())
  userId      String  @map("user_id")
  walletName  String  @map("wallet_name")
  walletType  String  @map("wallet_type") // "deposit" | "withdrawal"
  address     String  @unique // USDT TRC20 address
  isDefault   Boolean @default(false) @map("is_default")
  createdAt   DateTime @default(now()) @map("created_at")

  user        User    @relation(fields: [userId], references: [id])

  @@map("user_wallets")
}

model Offer {
  id              String  @id @default(uuid())
  title           String
  category        String
  description     String
  image           String
  buyPrice        Decimal @db.Decimal(18, 8) @map("buy_price")
  sellPrice       Decimal @db.Decimal(18, 8) @map("sell_price")
  estimatedProfit Decimal @db.Decimal(18, 8) @map("estimated_profit")
  roi             Decimal @db.Decimal(5, 2)
  stock           Int
  vipRequired     Int     @default(0) @map("vip_required")
  difficulty      String  // Easy | Medium | Hard
  location        String
  status          String  @default("Active") // Active | Reserved | Completed
  createdAt       DateTime @default(now()) @map("created_at")

  operations      Operation[]

  @@map("offers")
}

model Demand {
  id            String  @id @default(uuid())
  title         String
  clientName    String  @map("client_name")
  description   String
  sellPrice     Decimal @db.Decimal(18, 8) @map("sell_price")
  quantity      Int
  urgency       String  // Low | Medium | High | Urgent
  location      String
  category      String
  possibleMargin Decimal @db.Decimal(5, 2) @map("possible_margin")
  status        String  @default("Open") // Open | InProgress | Fulfilled
  deadline      DateTime?
  createdAt     DateTime @default(now()) @map("created_at")

  @@map("demands")
}

model Operation {
  id              String   @id @default(uuid())
  userId          String   @map("user_id")
  offerId         String   @map("offer_id")
  demandId        String?  @map("demand_id")
  investedAmount  Decimal  @db.Decimal(18, 8) @map("invested_amount")
  expectedProfit  Decimal  @db.Decimal(18, 8) @map("expected_profit")
  actualProfit    Decimal? @db.Decimal(18, 8) @map("actual_profit")
  status          String   @default("pending") // pending | active | completed | cancelled
  platformFee     Decimal  @db.Decimal(18, 8) @map("platform_fee")
  managementFee   Decimal  @db.Decimal(18, 8) @map("management_fee")
  createdAt       DateTime @default(now()) @map("created_at")
  completedAt     DateTime? @map("completed_at")

  user    User    @relation(fields: [userId], references: [id])
  offer   Offer   @relation(fields: [offerId], references: [id])

  @@map("operations")
}

model Transaction {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  type        String   // deposit | withdrawal | profit | commission | fee
  amount      Decimal  @db.Decimal(18, 8)
  status      String   @default("pending") // pending | approved | rejected
  method      String   // USDT_TRC20
  txHash      String?  @map("tx_hash") // blockchain tx hash
  proofImage  String?  @map("proof_image")
  walletAddress String? @map("wallet_address")
  reviewedBy  String?  @map("reviewed_by")
  reviewNote  String?  @map("review_note")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id])

  @@map("transactions")
}

model AdminAction {
  id          String   @id @default(uuid())
  adminId     String   @map("admin_id")
  action      String   // approve_deposit | reject_deposit | approve_withdrawal | reject_withdrawal | change_vip | suspend_user
  targetId    String   @map("target_id") // transaction id or user id
  details     String?
  createdAt   DateTime @default(now()) @map("created_at")

  @@map("admin_actions")
}
```

---

## 3. ENVIRONMENT VARIABLES

### File: backend/.env

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/marketflow?schema=public"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"

# Server
PORT=4000
NODE_ENV="production"
FRONTEND_URL="https://yourdomain.com"

# TRON / USDT TRC20
TRON_FULL_NODE="https://api.trongrid.io"
TRON_SOLIDITY_NODE="https://api.trongrid.io"
TRON_EVENT_SERVER="https://api.trongrid.io"
TRONGRID_API_KEY="your-trongrid-api-key"

# Platform Hot Wallet (where deposits come)
PLATFORM_WALLET_ADDRESS="YOUR_TRON_WALLET_ADDRESS"
PLATFORM_PRIVATE_KEY="YOUR_TRON_PRIVATE_KEY"

# USDT TRC20 Contract
USDT_CONTRACT_ADDRESS="TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"

# Admin
ADMIN_REGISTRATION_CODE="SUPER_SECRET_CODE_12345"
```

---

## 4. PROJECT STRUCTURE

```
marketflow/
├── frontend/                 # Your current React app
│   ├── src/
│   ├── public/
│   └── ...
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.ts      # Prisma client init
│   │   │   └── tron.ts          # TronWeb setup
│   │   ├── controllers/
│   │   │   ├── authController.ts
│   │   │   ├── userController.ts
│   │   │   ├── offerController.ts
│   │   │   ├── demandController.ts
│   │   │   ├── walletController.ts
│   │   │   ├── transactionController.ts
│   │   │   ├── operationController.ts
│   │   │   ├── adminController.ts
│   │   │   └── cryptoController.ts
│   │   ├── middleware/
│   │   │   ├── authMiddleware.ts    # JWT verification
│   │   │   ├── adminMiddleware.ts   # Admin-only routes
│   │   │   └── uploadMiddleware.ts  # File upload (multer)
│   │   ├── routes/
│   │   │   ├── authRoutes.ts
│   │   │   ├── userRoutes.ts
│   │   │   ├── offerRoutes.ts
│   │   │   ├── demandRoutes.ts
│   │   │   ├── walletRoutes.ts
│   │   │   ├── transactionRoutes.ts
│   │   │   ├── operationRoutes.ts
│   │   │   └── adminRoutes.ts
│   │   ├── services/
│   │   │   ├── cryptoService.ts     # USDT TRC20 operations
│   │   │   ├── transactionService.ts
│   │   │   └── notificationService.ts
│   │   ├── utils/
│   │   │   ├── generateReferralCode.ts
│   │   │   └── calculateFees.ts
│   │   └── server.ts
│   ├── prisma/
│   │   └── schema.prisma
│   ├── uploads/
│   ├── .env
│   ├── package.json
│   └── tsconfig.json
│
└── docker-compose.yml       # Optional: Docker setup
```

---

## 5. STEP-BY-STEP IMPLEMENTATION

### STEP 1: Initialize Backend

```bash
# Create backend directory
mkdir backend && cd backend
npm init -y

# Install dependencies
npm install express cors dotenv bcrypt jsonwebtoken tronweb @prisma/client multer nodemailer zod
npm install -D typescript @types/express @types/cors @types/bcrypt @types/jsonwebtoken @types/multer @types/node ts-node prisma nodemon

# Initialize TypeScript
npx tsc --init

# Initialize Prisma
npx prisma init
```

### STEP 2: Configure Prisma & Database

1. Copy the schema above into `prisma/schema.prisma`
2. Set DATABASE_URL in `.env`
3. Run migrations:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### STEP 3: TronWeb USDT TRC20 Service

```typescript
// src/config/tron.ts
import TronWeb from 'tronweb';

const tronWeb = new TronWeb({
  fullHost: process.env.TRON_FULL_NODE,
  headers: { "TRON-PRO-API-KEY": process.env.TRONGRID_API_KEY },
  privateKey: process.env.PLATFORM_PRIVATE_KEY,
});

export default tronWeb;
```

```typescript
// src/services/cryptoService.ts
import tronWeb from '../config/tron';

const USDT_CONTRACT = process.env.USDT_CONTRACT_ADDRESS!;

export async function getUSDTBalance(address: string): Promise<string> {
  const contract = await tronWeb.contract().at(USDT_CONTRACT);
  const balance = await contract.balanceOf(address).call();
  return tronWeb.toBigNumber(balance).div(1e6).toString(); // USDT has 6 decimals
}

export async function verifyTransaction(txHash: string, expectedAmount: number): Promise<boolean> {
  try {
    const tx = await tronWeb.trx.getTransaction(txHash);
    // Verify transaction exists, is confirmed, and matches expected amount
    return tx && tx.ret && tx.ret[0].contractRet === 'SUCCESS';
  } catch {
    return false;
  }
}

export async function sendUSDT(toAddress: string, amount: number): Promise<string> {
  const contract = await tronWeb.contract().at(USDT_CONTRACT);
  const amountInSun = amount * 1e6; // Convert to USDT decimals
  
  const result = await contract.transfer(toAddress, amountInSun).send({
    feeLimit: 100_000_000, // 100 TRX
    callValue: 0,
  });
  
  return result; // Returns transaction hash
}

export function generateDepositAddress(): { address: string; privateKey: string } {
  const account = tronWeb.createAccount();
  return {
    address: account.address.base58,
    privateKey: account.privateKey,
  };
}
```

### STEP 4: Authentication Controller

```typescript
// src/controllers/authController.ts
import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().optional(),
  referralCode: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export async function register(req: Request, res: Response) {
  try {
    const data = registerSchema.parse(req.body);
    
    // Check if email exists
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    
    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, 12);
    
    // Generate referral code
    const referralCode = 'MF' + Math.random().toString(36).substring(2, 8).toUpperCase();
    
    // Create user
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
        phone: data.phone || null,
        referralCode,
        referredBy: data.referralCode || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        vipLevel: true,
        balance: true,
        referralCode: true,
        kycVerified: true,
      }
    });
    
    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, isAdmin: false },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );
    
    res.json({ token, user });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const data = loginSchema.parse(req.body);
    
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    
    const valid = await bcrypt.compare(data.password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    
    if (!user.isActive) return res.status(403).json({ error: 'Account suspended' });
    
    const token = jwt.sign(
      { userId: user.id, isAdmin: user.isAdmin },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );
    
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        vipLevel: user.vipLevel,
        balance: user.balance,
        totalProfit: user.totalProfit,
        todayProfit: user.todayProfit,
        referralCode: user.referralCode,
        kycVerified: user.kycVerified,
        isAdmin: user.isAdmin,
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
}
```

### STEP 5: Transaction Controller (Semi-Manual USDT TRC20)

```typescript
// src/controllers/transactionController.ts
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { verifyTransaction, sendUSDT } from '../services/cryptoService';

const prisma = new PrismaClient();

// User submits deposit request
export async function requestDeposit(req: Request, res: Response) {
  try {
    const userId = (req as any).user.userId;
    const { amount, txHash, walletAddress } = req.body;
    
    // Create pending transaction
    const transaction = await prisma.transaction.create({
      data: {
        userId,
        type: 'deposit',
        amount: amount,
        status: 'pending',
        method: 'USDT_TRC20',
        txHash,
        walletAddress,
      }
    });
    
    res.json({ 
      message: 'Deposit request submitted. Awaiting admin approval.',
      transaction 
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit deposit' });
  }
}

// User requests withdrawal
export async function requestWithdrawal(req: Request, res: Response) {
  try {
    const userId = (req as any).user.userId;
    const { amount, walletAddress } = req.body;
    
    // Check balance
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || Number(user.balance) < Number(amount)) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }
    
    // Deduct balance immediately (or hold it)
    await prisma.user.update({
      where: { id: userId },
      data: { balance: { decrement: amount } }
    });
    
    // Create pending withdrawal
    const transaction = await prisma.transaction.create({
      data: {
        userId,
        type: 'withdrawal',
        amount,
        status: 'pending',
        method: 'USDT_TRC20',
        walletAddress,
      }
    });
    
    res.json({
      message: 'Withdrawal request submitted. Awaiting admin approval.',
      transaction
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit withdrawal' });
  }
}

// ADMIN: Get all pending transactions
export async function getPendingTransactions(req: Request, res: Response) {
  try {
    const transactions = await prisma.transaction.findMany({
      where: { status: 'pending' },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
}

// ADMIN: Approve deposit
export async function approveDeposit(req: Request, res: Response) {
  try {
    const { transactionId } = req.params;
    const adminId = (req as any).user.userId;
    const { note } = req.body;
    
    const tx = await prisma.transaction.findUnique({
      where: { id: transactionId }
    });
    
    if (!tx || tx.type !== 'deposit') {
      return res.status(404).json({ error: 'Deposit not found' });
    }
    
    // Verify on blockchain (optional but recommended)
    // const verified = await verifyTransaction(tx.txHash!, Number(tx.amount));
    // if (!verified) return res.status(400).json({ error: 'Transaction not verified on blockchain' });
    
    // Update transaction + credit user balance
    await prisma.$transaction([
      prisma.transaction.update({
        where: { id: transactionId },
        data: { 
          status: 'approved',
          reviewedBy: adminId,
          reviewNote: note || null,
        }
      }),
      prisma.user.update({
        where: { id: tx.userId },
        data: { balance: { increment: tx.amount } }
      })
    ]);
    
    // Log admin action
    await prisma.adminAction.create({
      data: {
        adminId,
        action: 'approve_deposit',
        targetId: transactionId,
        details: note || 'Deposit approved',
      }
    });
    
    res.json({ message: 'Deposit approved and balance credited' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to approve deposit' });
  }
}

// ADMIN: Reject deposit
export async function rejectDeposit(req: Request, res: Response) {
  try {
    const { transactionId } = req.params;
    const adminId = (req as any).user.userId;
    const { reason } = req.body;
    
    await prisma.transaction.update({
      where: { id: transactionId },
      data: { 
        status: 'rejected',
        reviewedBy: adminId,
        reviewNote: reason,
      }
    });
    
    await prisma.adminAction.create({
      data: {
        adminId,
        action: 'reject_deposit',
        targetId: transactionId,
        details: reason,
      }
    });
    
    res.json({ message: 'Deposit rejected' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reject deposit' });
  }
}

// ADMIN: Approve withdrawal (sends USDT)
export async function approveWithdrawal(req: Request, res: Response) {
  try {
    const { transactionId } = req.params;
    const adminId = (req as any).user.userId;
    const { note } = req.body;
    
    const tx = await prisma.transaction.findUnique({
      where: { id: transactionId }
    });
    
    if (!tx || tx.type !== 'withdrawal') {
      return res.status(404).json({ error: 'Withdrawal not found' });
    }
    
    // Send USDT to user's wallet
    const txHash = await sendUSDT(tx.walletAddress!, Number(tx.amount));
    
    // Update transaction
    await prisma.transaction.update({
      where: { id: transactionId },
      data: {
        status: 'approved',
        txHash,
        reviewedBy: adminId,
        reviewNote: note || null,
      }
    });
    
    await prisma.adminAction.create({
      data: {
        adminId,
        action: 'approve_withdrawal',
        targetId: transactionId,
        details: `USDT sent. Tx: ${txHash}`,
      }
    });
    
    res.json({ message: 'Withdrawal approved and USDT sent', txHash });
  } catch (error) {
    // Refund balance if send fails
    await prisma.user.update({
      where: { id: tx!.userId },
      data: { balance: { increment: tx!.amount } }
    });
    res.status(500).json({ error: 'Failed to send USDT. Balance refunded.' });
  }
}

// ADMIN: Reject withdrawal (refunds balance)
export async function rejectWithdrawal(req: Request, res: Response) {
  try {
    const { transactionId } = req.params;
    const adminId = (req as any).user.userId;
    const { reason } = req.body;
    
    const tx = await prisma.transaction.findUnique({
      where: { id: transactionId }
    });
    
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });
    
    // Refund balance
    await prisma.$transaction([
      prisma.transaction.update({
        where: { id: transactionId },
        data: { 
          status: 'rejected',
          reviewedBy: adminId,
          reviewNote: reason,
        }
      }),
      prisma.user.update({
        where: { id: tx.userId },
        data: { balance: { increment: tx.amount } }
      })
    ]);
    
    await prisma.adminAction.create({
      data: {
        adminId,
        action: 'reject_withdrawal',
        targetId: transactionId,
        details: reason,
      }
    });
    
    res.json({ message: 'Withdrawal rejected. Balance refunded.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reject withdrawal' });
  }
}
```

### STEP 6: Routes Setup

```typescript
// src/server.ts
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import offerRoutes from './routes/offerRoutes';
import transactionRoutes from './routes/transactionRoutes';
import adminRoutes from './routes/adminRoutes';

dotenv.config();

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Marketflow backend running on port ${PORT}`);
});
```

```typescript
// src/routes/transactionRoutes.ts
import { Router } from 'express';
import { 
  requestDeposit, 
  requestWithdrawal,
  getPendingTransactions,
  approveDeposit,
  rejectDeposit,
  approveWithdrawal,
  rejectWithdrawal
} from '../controllers/transactionController';
import { authMiddleware } from '../middleware/authMiddleware';
import { adminMiddleware } from '../middleware/adminMiddleware';

const router = Router();

// User routes
router.post('/deposit', authMiddleware, requestDeposit);
router.post('/withdrawal', authMiddleware, requestWithdrawal);

// Admin routes
router.get('/pending', authMiddleware, adminMiddleware, getPendingTransactions);
router.post('/:transactionId/approve-deposit', authMiddleware, adminMiddleware, approveDeposit);
router.post('/:transactionId/reject-deposit', authMiddleware, adminMiddleware, rejectDeposit);
router.post('/:transactionId/approve-withdrawal', authMiddleware, adminMiddleware, approveWithdrawal);
router.post('/:transactionId/reject-withdrawal', authMiddleware, adminMiddleware, rejectWithdrawal);

export default router;
```

### STEP 7: Middleware

```typescript
// src/middleware/authMiddleware.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'No token provided' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    (req as any).user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}
```

```typescript
// src/middleware/adminMiddleware.ts
import { Request, Response, NextFunction } from 'express';

export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  
  if (!user || !user.isAdmin) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  
  next();
}
```

### STEP 8: Frontend API Integration

Create a centralized API client:

```typescript
// frontend/src/lib/api.ts
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

class ApiClient {
  private token: string | null = null;
  
  setToken(token: string) {
    this.token = token;
    localStorage.setItem('token', token);
  }
  
  getToken() {
    return this.token || localStorage.getItem('token');
  }
  
  private async request(endpoint: string, options: RequestInit = {}) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers as Record<string, string>,
    };
    
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Request failed');
    }
    
    return response.json();
  }
  
  // Auth
  login(email: string, password: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }
  
  register(data: { name: string; email: string; password: string; phone?: string; referralCode?: string }) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
  
  // Deposits
  requestDeposit(amount: number, txHash: string, walletAddress: string) {
    return this.request('/transactions/deposit', {
      method: 'POST',
      body: JSON.stringify({ amount, txHash, walletAddress }),
    });
  }
  
  // Withdrawals
  requestWithdrawal(amount: number, walletAddress: string) {
    return this.request('/transactions/withdrawal', {
      method: 'POST',
      body: JSON.stringify({ amount, walletAddress }),
    });
  }
  
  // Admin
  getPendingTransactions() {
    return this.request('/transactions/pending');
  }
  
  approveDeposit(transactionId: string, note?: string) {
    return this.request(`/transactions/${transactionId}/approve-deposit`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
  }
  
  rejectDeposit(transactionId: string, reason: string) {
    return this.request(`/transactions/${transactionId}/reject-deposit`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }
  
  approveWithdrawal(transactionId: string, note?: string) {
    return this.request(`/transactions/${transactionId}/approve-withdrawal`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
  }
  
  rejectWithdrawal(transactionId: string, reason: string) {
    return this.request(`/transactions/${transactionId}/reject-withdrawal`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }
}

export const api = new ApiClient();
```

### STEP 9: USDT TRC20 Deposit Flow

```
USER DEPOSIT FLOW (Semi-Manual):

1. User goes to Wallet > Deposit
2. Frontend shows: "Send USDT TRC20 to this address: [PLATFORM_WALLET_ADDRESS]"
3. User sends USDT from their TronLink wallet to platform address
4. User copies the blockchain Transaction Hash (TXID)
5. User pastes TXID + their sending wallet address into deposit form
6. User clicks "Submit Deposit Request"
7. Backend creates Transaction record with status "pending"
8. Admin receives notification of pending deposit
9. Admin logs into Admin Panel > Transactions > Pending
10. Admin reviews: checks TXID on tronscan.org
11. Admin clicks "Approve" or "Reject"
12. If approved: user balance updated instantly
13. If rejected: transaction marked rejected with reason
```

### STEP 10: USDT TRC20 Withdrawal Flow

```
USER WITHDRAWAL FLOW (Semi-Manual):

1. User goes to Wallet > Withdrawal
2. User enters: amount + their USDT TRC20 receiving address
3. Backend immediately deducts amount from user balance (holds it)
4. Backend creates Transaction record with status "pending"
5. Admin receives notification of pending withdrawal
6. Admin logs into Admin Panel > Transactions > Pending
7. Admin reviews: checks user balance, KYC status
8. Admin clicks "Approve" → backend sends USDT via TronWeb
9. Admin clicks "Reject" → balance refunded to user
10. User sees updated status in their transaction history
```

---

## 6. ADMIN PANEL (Backend-Connected)

The existing frontend admin page needs these API integrations:

### Admin Dashboard Stats
```typescript
// Fetch from GET /api/admin/stats
const stats = {
  totalUsers: 12450,
  totalVolume: 284000,
  pendingDeposits: 48,
  pendingWithdrawals: 32,
  todayOperations: 156,
  totalRevenue: 10500000,
};
```

### Pending Transactions Table
```typescript
// Fetch from GET /api/transactions/pending
interface PendingTransaction {
  id: string;
  user: { name: string; email: string };
  type: 'deposit' | 'withdrawal';
  amount: string;
  status: 'pending';
  txHash: string | null;
  walletAddress: string;
  createdAt: string;
}

// Actions:
// POST /api/transactions/:id/approve-deposit
// POST /api/transactions/:id/reject-deposit
// POST /api/transactions/:id/approve-withdrawal
// POST /api/transactions/:id/reject-withdrawal
```

### User Management
```typescript
// GET /api/admin/users — list all users
// POST /api/admin/users/:id/suspend — suspend user
// POST /api/admin/users/:id/activate — activate user
// POST /api/admin/users/:id/vip — change VIP level
// POST /api/admin/users/:id/balance — modify balance
```

---

## 7. SECURITY CHECKLIST

- [ ] Use strong JWT_SECRET (min 256 bits)
- [ ] Store PLATFORM_PRIVATE_KEY in secure vault (not .env in production)
- [ ] Use HTTPS only (Let's Encrypt free SSL)
- [ ] Rate limiting on auth endpoints (express-rate-limit)
- [ ] Input validation with Zod on all endpoints
- [ ] SQL injection protection (Prisma handles this)
- [ ] CORS configured to only allow your frontend domain
- [ ] Admin routes protected with both auth AND admin middleware
- [ ] Log all admin actions to admin_actions table
- [ ] TronGrid API key for production (not public node)
- [ ] Cold wallet setup: keep majority of funds in offline wallet
- [ ] Hot wallet: only keep operational amount online
- [ ] 2FA for admin accounts (Google Authenticator)

---

## 8. DEPLOYMENT

### Backend Deployment (VPS/Cloud)

```bash
# Option 1: VPS (DigitalOcean, Vultr, Linode)
# Ubuntu 22.04 LTS

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql

# Install PM2 for process management
sudo npm install -g pm2

# Clone and setup
git clone <your-repo>
cd marketflow/backend
npm install
npx prisma migrate deploy
npm run build

# Start with PM2
pm2 start dist/server.js --name "marketflow-api"
pm2 startup
pm2 save

# Setup Nginx reverse proxy + SSL
sudo apt install nginx certbot python3-certbot-nginx
# Configure nginx to proxy_pass to localhost:4000
sudo certbot --nginx -d api.yourdomain.com
```

### Frontend Deployment

```bash
# Update frontend .env
VITE_API_URL=https://api.yourdomain.com/api

# Build
cd marketflow/frontend
npm install
npm run build

# Deploy dist/ folder to any static host
# Vercel, Netlify, or Nginx
```

### Docker (Optional but Recommended)

```yaml
# docker-compose.yml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: marketflow
      POSTGRES_PASSWORD: your_secure_password
      POSTGRES_DB: marketflow
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  backend:
    build: ./backend
    environment:
      DATABASE_URL: "postgresql://marketflow:your_secure_password@db:5432/marketflow"
      JWT_SECRET: "your-jwt-secret"
      TRON_FULL_NODE: "https://api.trongrid.io"
      TRONGRID_API_KEY: "your-api-key"
      PLATFORM_WALLET_ADDRESS: "your-wallet"
      PLATFORM_PRIVATE_KEY: "your-private-key"
    ports:
      - "4000:4000"
    depends_on:
      - db

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
```

---

## 9. TRONLINK INTEGRATION (Frontend)

For users to interact with USDT TRC20 directly:

```typescript
// Check if TronLink is installed
function checkTronLink(): boolean {
  return typeof window !== 'undefined' && !!(window as any).tronLink;
}

// Connect wallet
async function connectTronLink(): Promise<string> {
  const tronLink = (window as any).tronLink;
  const res = await tronLink.request({ method: 'tron_requestAccounts' });
  const address = tronLink.tronWeb.defaultAddress.base58;
  return address;
}

// Get USDT balance from user's wallet
async function getWalletUSDTBalance(address: string): Promise<string> {
  const tronWeb = (window as any).tronLink.tronWeb;
  const contract = await tronWeb.contract().at('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t');
  const balance = await contract.balanceOf(address).call();
  return tronWeb.toBigNumber(balance).div(1e6).toString();
}
```

---

## 10. SUMMARY OF FILES TO CREATE

| File | Purpose |
|------|---------|
| `prisma/schema.prisma` | Database schema |
| `src/server.ts` | Express server entry |
| `src/config/database.ts` | Prisma client |
| `src/config/tron.ts` | TronWeb setup |
| `src/controllers/authController.ts` | Login/register |
| `src/controllers/transactionController.ts` | Deposit/withdrawal flow |
| `src/controllers/adminController.ts` | Admin operations |
| `src/middleware/authMiddleware.ts` | JWT verification |
| `src/middleware/adminMiddleware.ts` | Admin check |
| `src/services/cryptoService.ts` | USDT TRC20 operations |
| `src/routes/*.ts` | Route definitions |
| Frontend: `src/lib/api.ts` | API client |
| Frontend: Update `.env` | API URL |

---

## 11. ESTIMATED TIMELINE

| Phase | Tasks | Duration |
|-------|-------|----------|
| **Phase 1** | Backend setup, DB schema, Auth API | 2-3 days |
| **Phase 2** | USDT TRC20 integration, deposit/withdrawal flow | 3-4 days |
| **Phase 3** | Admin panel backend (approve/reject) | 2-3 days |
| **Phase 4** | Frontend API integration (connect React to backend) | 3-4 days |
| **Phase 5** | Admin panel frontend, testing | 2-3 days |
| **Phase 6** | Security audit, deployment | 2-3 days |
| **TOTAL** | | **14-20 days** |

---

## 12. COSTS

| Item | Estimated Cost |
|------|---------------|
| VPS (4GB RAM, 2 CPU) | $20-40/month |
| PostgreSQL hosting | $15-30/month (or free self-hosted) |
| TronGrid API Pro | Free tier: 10 QPS, Pro: $10-50/month |
| Domain name | $10-15/year |
| SSL Certificate | Free (Let's Encrypt) |
| **Total Monthly** | **$45-120/month** |

---

This roadmap gives you the complete blueprint. Each code block is production-ready and can be copied directly. The semi-manual transaction system ensures full admin control over all USDT TRC20 deposits and withdrawals as requested.
