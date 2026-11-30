-- Tradesflow user identity and security fields
-- Run this once in Supabase SQL Editor if 001_typeorm_foundation.sql was already executed.

alter table public.users
  add column if not exists username text not null default '',
  add column if not exists "legalName" text not null default '',
  add column if not exists "twoFactorEnabled" boolean not null default false;

update public.users
set username = split_part(email, '@', 1)
where username = '';
