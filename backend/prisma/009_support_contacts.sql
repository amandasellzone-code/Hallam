create table if not exists public.support_contacts (
  id text primary key default 'default',
  email text not null default 'support@marketflow.com',
  "emailResponse" text not null default '1-24 hours',
  "liveChat" text not null default 'Open live chat',
  "liveChatResponse" text not null default 'Avg. 15 min',
  phone text not null default '',
  "phoneHours" text not null default '',
  "whatsappLabel" text not null default 'WhatsApp Support',
  "whatsappUrl" text not null default '',
  "telegramLabel" text not null default 'Telegram Support',
  "telegramUrl" text not null default '',
  "updatedAt" timestamptz not null default now()
);

insert into public.support_contacts (id)
values ('default')
on conflict (id) do nothing;
