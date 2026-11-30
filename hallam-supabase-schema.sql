-- ============================================================
-- HALLAM AGENCY & PLATFORM SUPABASE SCHEMA
-- Execute this in the Supabase SQL Editor
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES (Extends auth.users or standalone platform accounts)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  phone TEXT,
  vip_level INTEGER DEFAULT 1, -- 1: Bronze, 2: Silver, 3: Gold, 4: Diamond
  balance DECIMAL(14,2) DEFAULT 0.00,
  frozen_balance DECIMAL(14,2) DEFAULT 0.00,
  total_profit DECIMAL(14,2) DEFAULT 0.00,
  today_profit DECIMAL(14,2) DEFAULT 0.00,
  daily_score INTEGER DEFAULT 100, -- Credit / reputation score
  orders_completed_today INTEGER DEFAULT 0,
  current_set INTEGER DEFAULT 1,
  referral_code TEXT UNIQUE,
  referred_by TEXT,
  kyc_verified BOOLEAN DEFAULT FALSE,
  kyc_status TEXT DEFAULT 'not_submitted', -- not_submitted, pending, approved, rejected
  is_admin BOOLEAN DEFAULT FALSE,
  is_suspended BOOLEAN DEFAULT FALSE,
  avatar TEXT DEFAULT '',
  withdrawal_password TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. VIP LEVELS / TIERS
CREATE TABLE IF NOT EXISTS vip_tiers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  min_deposit DECIMAL(12,2) NOT NULL,
  commission_pct DECIMAL(5,2) NOT NULL,
  ref_commission_pct DECIMAL(5,2) NOT NULL,
  sets_per_day INTEGER DEFAULT 3,
  data_limit_per_set INTEGER DEFAULT 40,
  daily_withdrawal_limit INTEGER DEFAULT 2,
  withdrawal_fees DECIMAL(5,2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. PRODUCTS (725 Scraped Hallam Products)
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  external_id INTEGER UNIQUE,
  name TEXT NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  category TEXT DEFAULT 'GENERAL',
  description TEXT,
  image_url TEXT,
  vip_required INTEGER DEFAULT 1,
  status TEXT DEFAULT 'available',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. PRODUCT ORDERS / GRABS
CREATE TABLE IF NOT EXISTS product_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  order_number TEXT UNIQUE NOT NULL,
  product_name TEXT NOT NULL,
  product_price DECIMAL(12,2) NOT NULL,
  product_image TEXT,
  commission_earned DECIMAL(12,4) DEFAULT 0.00,
  sequence_position INTEGER DEFAULT 1,
  is_combo_assigned BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'completed', -- pending, completed, frozen, cancelled
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. ASSIGNED SPECIAL / COMBO ORDERS (For Admin manual intervention)
CREATE TABLE IF NOT EXISTS assigned_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  sequence_position INTEGER NOT NULL,
  override_price DECIMAL(12,2),
  status TEXT DEFAULT 'pending', -- pending, completed, cancelled
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. TRANSACTIONS (Deposits & Withdrawals)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  transaction_id TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- deposit, withdrawal, commission, bonus, penalty
  amount DECIMAL(14,2) NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, approved, rejected
  platform TEXT, -- USDT-TRC20, USDT-ERC20, BANK
  wallet_address TEXT,
  receipt_url TEXT,
  admin_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. USER WITHDRAWAL ACCOUNTS / WALLETS
CREATE TABLE IF NOT EXISTS user_withdrawal_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  real_name TEXT NOT NULL,
  crypto_platform TEXT NOT NULL DEFAULT 'USDT-TRC20',
  wallet_address TEXT NOT NULL,
  is_default BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. KYC DOCUMENTS
CREATE TABLE IF NOT EXISTS kyc_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  document_type TEXT NOT NULL, -- ID Card, Passport, Driver's License
  document_number TEXT,
  front_image TEXT,
  back_image TEXT,
  selfie_image TEXT,
  status TEXT DEFAULT 'pending', -- pending, approved, rejected
  admin_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. VIP UPGRADE REQUESTS
CREATE TABLE IF NOT EXISTS vip_upgrades (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  from_level INTEGER NOT NULL,
  requested_level INTEGER NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, approved, rejected
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. SUPPORT CONTACTS & TICKETS
CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'open', -- open, answered, closed
  admin_reply TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info', -- info, success, warning, transaction
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. PLATFORM SETTINGS
CREATE TABLE IF NOT EXISTS platform_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  platform_name TEXT DEFAULT 'Hallam Agency',
  logo_url TEXT,
  open_time INTEGER DEFAULT 10,
  close_time INTEGER DEFAULT 23,
  time_zone TEXT DEFAULT 'UTC-5',
  grab_time_enabled BOOLEAN DEFAULT FALSE,
  support_whatsapp TEXT DEFAULT 'https://wa.me/+16462515854',
  support_telegram TEXT DEFAULT 'https://t.me/Ethel03111',
  admin_email TEXT DEFAULT 'admin@hallam-agency.com',
  referral_bonus DECIMAL(10,2) DEFAULT 0.00,
  deposit_wallet_trc20 TEXT DEFAULT 'TYDzsYUbE2UkE44k9Z24Lms4Kk82k8S4k1',
  deposit_wallet_erc20 TEXT DEFAULT '0x71C...4982',
  terms_text TEXT,
  faq_text TEXT,
  announcement_text TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE vip_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles can be viewed" ON profiles FOR SELECT USING (true);
CREATE POLICY "Public products viewable" ON products FOR SELECT USING (true);
CREATE POLICY "Public vip tiers viewable" ON vip_tiers FOR SELECT USING (true);
CREATE POLICY "Public settings viewable" ON platform_settings FOR SELECT USING (true);

-- Insert Default Platform Settings
INSERT INTO platform_settings (id, platform_name, open_time, close_time, time_zone, grab_time_enabled, support_whatsapp, support_telegram, admin_email)
VALUES (1, 'Hallam Agency', 10, 23, 'UTC-5', false, 'https://wa.me/+16462515854', 'https://t.me/Ethel03111', 'admin@hallam-agency.com')
ON CONFLICT (id) DO UPDATE SET
  support_whatsapp = EXCLUDED.support_whatsapp,
  support_telegram = EXCLUDED.support_telegram;

