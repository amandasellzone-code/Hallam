-- Marketflow referrals migration
-- Run once in Supabase SQL Editor before deploying the referral stats backend changes.

alter table public.users
  add column if not exists "referredById" uuid null,
  add column if not exists "referralCodeUsed" text not null default '';

create index if not exists users_referred_by_id_idx
  on public.users ("referredById")
  where "referredById" is not null;

alter table public.users
  drop constraint if exists users_referred_by_id_fk;

alter table public.users
  add constraint users_referred_by_id_fk
  foreign key ("referredById")
  references public.users(id)
  on delete set null;
