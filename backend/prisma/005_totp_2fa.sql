-- Tradesflow TOTP two-factor authentication

alter table public.users
  add column if not exists "twoFactorSecret" text not null default '';
