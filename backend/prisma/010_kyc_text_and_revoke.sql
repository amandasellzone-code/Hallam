alter table if exists public.kyc_docs
  alter column "frontUrl" type text using "frontUrl"::text,
  alter column "backUrl" type text using "backUrl"::text,
  alter column "selfieUrl" type text using "selfieUrl"::text,
  alter column "adminNotes" type text using "adminNotes"::text;
