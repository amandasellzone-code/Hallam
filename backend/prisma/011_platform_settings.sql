create table if not exists public.platform_settings (
  id text primary key default 'default'
);

alter table public.platform_settings
  alter column id drop default;

alter table public.platform_settings
  alter column id type text using id::text;

alter table public.platform_settings
  alter column id set default 'default';

alter table public.platform_settings
  add column if not exists settings jsonb not null default '{}'::jsonb,
  add column if not exists "updatedAt" timestamptz not null default now();

insert into public.platform_settings (id, settings)
values ('default', '{}'::jsonb)
on conflict (id) do nothing;

alter table public.support_tickets
  add column if not exists "userName" text not null default '',
  add column if not exists "userEmail" text not null default '',
  add column if not exists "adminReply" text not null default '',
  add column if not exists attachments text not null default '',
  add column if not exists "createdAt" timestamptz not null default now();

create table if not exists public.user_payment_methods (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references public.users(id) on delete cascade,
  type text not null,
  label text not null default '',
  details jsonb not null default '{}'::jsonb,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create index if not exists user_payment_methods_user_id_idx
  on public.user_payment_methods ("userId");
