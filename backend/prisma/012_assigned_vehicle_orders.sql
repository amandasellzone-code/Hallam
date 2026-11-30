create table if not exists public.assigned_vehicle_orders (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references public.users(id) on delete cascade,
  "vehicleId" text not null default '',
  title text not null,
  category text not null default 'Vehicle',
  "vipLevel" integer not null,
  "sequencePosition" integer not null,
  "overridePrice" numeric(18,2) not null,
  "projectedBalance" numeric(18,2) not null default 0,
  "projectedNegativeBalance" numeric(18,2) not null default 0,
  status text not null default 'pending',
  "sourceUrl" text not null default '',
  image text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  "consumedAt" timestamptz null,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create index if not exists idx_assigned_vehicle_orders_user_status
  on public.assigned_vehicle_orders ("userId", status);

create index if not exists idx_assigned_vehicle_orders_user_sequence
  on public.assigned_vehicle_orders ("userId", "sequencePosition");

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'chk_assigned_vehicle_orders_status'
  ) then
    alter table public.assigned_vehicle_orders
      add constraint chk_assigned_vehicle_orders_status
      check (status in ('pending', 'active', 'consumed', 'cancelled'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'chk_assigned_vehicle_orders_sequence_position'
  ) then
    alter table public.assigned_vehicle_orders
      add constraint chk_assigned_vehicle_orders_sequence_position
      check ("sequencePosition" >= 1 and "sequencePosition" <= 30);
  end if;
end $$;
