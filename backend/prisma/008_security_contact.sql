alter table if exists users
  add column if not exists "pendingEmail" text not null default '';
