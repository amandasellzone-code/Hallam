create table if not exists public.user_daily_scores (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null unique references public.users(id) on delete cascade,
  "scoreDate" date not null default current_date,
  score numeric(5,2) not null default 0,
  "completedSequences" integer not null default 0,
  metadata jsonb,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create index if not exists idx_user_daily_scores_user_date
  on public.user_daily_scores ("userId", "scoreDate");
