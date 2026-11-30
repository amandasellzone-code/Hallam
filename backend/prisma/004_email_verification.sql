-- Tradesflow email verification foundation

alter table public.users
  add column if not exists "emailVerified" boolean not null default false,
  add column if not exists "emailVerifyTokenHash" text not null default '',
  add column if not exists "emailVerifyTokenExpiresAt" timestamptz null;

-- Existing local/dev users were created before email verification existed.
-- Keep them usable. New users created after this migration must verify email.
update public.users
set "emailVerified" = true
where "emailVerified" = false
  and "emailVerifyTokenHash" = '';
