alter table public.users
  add column if not exists "pendingPasswordHash" text not null default '',
  add column if not exists "passwordChangeTokenHash" text not null default '',
  add column if not exists "passwordChangeTokenExpiresAt" timestamptz;
