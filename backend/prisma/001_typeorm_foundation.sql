-- Tradesflow backend foundation schema
-- Run this once in Supabase SQL Editor.
-- This resets only the backend-owned tables listed below.
-- It does not touch Supabase auth.users.

create extension if not exists "pgcrypto";

drop table if exists public.admin_wallets cascade;
drop table if exists public.platform_settings cascade;
drop table if exists public.user_payment_methods cascade;
drop table if exists public.vip_upgrades cascade;
drop table if exists public.support_tickets cascade;
drop table if exists public.support_contacts cascade;
drop table if exists public.kyc_docs cascade;
drop table if exists public.transactions cascade;
drop table if exists public.user_trades cascade;
drop table if exists public.users cascade;

create table public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  "emailVerified" boolean not null default false,
  "emailVerifyTokenHash" text not null default '',
  "emailVerifyTokenExpiresAt" timestamptz null,
  "pendingEmail" text not null default '',
  "passwordHash" text not null,
  "pendingPasswordHash" text not null default '',
  "passwordChangeTokenHash" text not null default '',
  "passwordChangeTokenExpiresAt" timestamptz null,
  name text not null default '',
  username text not null default '',
  "legalName" text not null default '',
  phone text not null default '',
  "vipLevel" integer not null default 0,
  balance numeric(18, 2) not null default 0,
  "totalProfit" numeric(18, 2) not null default 0,
  "todayProfit" numeric(18, 2) not null default 0,
  "referralCode" text not null default '',
  "referredById" uuid null,
  "referralCodeUsed" text not null default '',
  avatar text not null default '',
  "kycStatus" text not null default 'not_submitted',
  "kycVerified" boolean not null default false,
  "isAdmin" boolean not null default false,
  "isActive" boolean not null default true,
  "twoFactorEnabled" boolean not null default false,
  "twoFactorSecret" text not null default '',
  "refreshTokenHash" text not null default '',
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create unique index if not exists users_referral_code_unique
  on public.users ("referralCode")
  where "referralCode" <> '';

create index if not exists users_referred_by_id_idx
  on public.users ("referredById")
  where "referredById" is not null;

alter table public.users
  add constraint users_referred_by_id_fk
  foreign key ("referredById")
  references public.users(id)
  on delete set null;

create table public.user_trades (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references public.users(id) on delete cascade,
  "tradeId" text not null,
  title text not null,
  category text not null,
  "supplierName" text not null,
  "supplierCountry" text not null,
  lots integer not null,
  "lotSize" numeric(18, 2) not null,
  "buyPrice" numeric(18, 2) not null,
  "sellPrice" numeric(18, 2) not null,
  "grossProfit" numeric(18, 2) not null,
  "platformFee" numeric(18, 2) not null,
  "logisticsFee" numeric(18, 2) not null,
  "netProfit" numeric(18, 2) not null,
  "totalCost" numeric(18, 2) not null,
  status text not null default 'buying',
  image text not null default '',
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references public.users(id) on delete cascade,
  type text not null,
  amount numeric(18, 2) not null,
  status text not null default 'pending',
  method text not null default '',
  details text not null default '',
  "proofUrl" text not null default '',
  "txHash" text not null default '',
  "createdAt" timestamptz not null default now()
);

create table public.kyc_docs (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references public.users(id) on delete cascade,
  status text not null default 'pending',
  "docType" text not null default '',
  personal text not null default '',
  address text not null default '',
  "frontUrl" text not null default '',
  "backUrl" text not null default '',
  "selfieUrl" text not null default '',
  "adminNotes" text not null default '',
  "submittedAt" timestamptz not null default now(),
  "createdAt" timestamptz not null default now()
);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references public.users(id) on delete cascade,
  "userName" text not null,
  "userEmail" text not null,
  subject text not null,
  message text not null,
  "adminReply" text not null default '',
  status text not null default 'open',
  attachments text not null default '',
  "createdAt" timestamptz not null default now()
);

create table public.vip_upgrades (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null,
  "userEmail" text not null,
  "userName" text not null,
  "currentLevel" integer not null,
  "targetLevel" integer not null,
  cost numeric(18, 2) not null,
  status text not null default 'pending',
  "adminNotes" text not null default '',
  "createdAt" timestamptz not null default now()
);

create table public.admin_wallets (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  coin text not null default '',
  network text not null default '',
  address text not null,
  label text not null default '',
  "bankName" text not null default '',
  "accountName" text not null default '',
  "accountNumber" text not null default '',
  "routingNumber" text not null default '',
  "swiftCode" text not null default '',
  country text not null default '',
  "isActive" boolean not null default true,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table public.support_contacts (
  id text primary key default 'default',
  email text not null default 'support@marketflow.com',
  "emailResponse" text not null default '1-24 hours',
  "liveChat" text not null default 'Open live chat',
  "liveChatResponse" text not null default 'Avg. 15 min',
  phone text not null default '',
  "phoneHours" text not null default '',
  "whatsappLabel" text not null default 'WhatsApp Support',
  "whatsappUrl" text not null default '',
  "telegramLabel" text not null default 'Telegram Support',
  "telegramUrl" text not null default '',
  "updatedAt" timestamptz not null default now()
);

insert into public.support_contacts (id)
values ('default')
on conflict (id) do nothing;

create table public.platform_settings (
  id text primary key default 'default',
  settings jsonb not null default '{}'::jsonb,
  "updatedAt" timestamptz not null default now()
);

insert into public.platform_settings (id, settings)
values ('default', '{}'::jsonb)
on conflict (id) do nothing;

create table public.user_payment_methods (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references public.users(id) on delete cascade,
  type text not null,
  label text not null default '',
  details jsonb not null default '{}'::jsonb,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create index if not exists user_trades_user_id_idx on public.user_trades ("userId");
create index if not exists transactions_user_id_idx on public.transactions ("userId");
create index if not exists transactions_status_idx on public.transactions (status);
create index if not exists kyc_docs_user_id_idx on public.kyc_docs ("userId");
create index if not exists support_tickets_user_id_idx on public.support_tickets ("userId");
create index if not exists vip_upgrades_user_id_idx on public.vip_upgrades ("userId");
create index if not exists user_payment_methods_user_id_idx on public.user_payment_methods ("userId");
