alter table if exists users
  alter column "avatar" type text using "avatar"::text;
