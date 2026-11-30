-- Tradesflow notifications foundation

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid null references public.users(id) on delete cascade,
  type text not null default 'info',
  title text not null,
  message text not null,
  metadata text not null default '{}',
  "isBroadcast" boolean not null default false,
  read boolean not null default false,
  "readAt" timestamptz null,
  "createdAt" timestamptz not null default now()
);

create index if not exists notifications_user_id_idx on public.notifications ("userId");
create index if not exists notifications_broadcast_idx on public.notifications ("isBroadcast");
create index if not exists notifications_created_at_idx on public.notifications ("createdAt");
