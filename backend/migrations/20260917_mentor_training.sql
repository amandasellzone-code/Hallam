-- Apply before setting MENTOR_TRAINING_ENABLED=true.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
ALTER TABLE users ADD COLUMN IF NOT EXISTS "trainingEligible" boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS "mentorTrainingUsedAt" timestamptz NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS "mentorTrainingEndReason" varchar NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS training_mentors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar NOT NULL,
  experience varchar NOT NULL DEFAULT '', category varchar NOT NULL DEFAULT '',
  country varchar NOT NULL DEFAULT '', "accountLabel" varchar NOT NULL DEFAULT 'formation',
  active boolean NOT NULL DEFAULT true, "accountId" uuid NOT NULL UNIQUE REFERENCES users(id),
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE training_mentors ADD COLUMN IF NOT EXISTS rating numeric(2,1) NOT NULL DEFAULT 0;
ALTER TABLE training_mentors ADD COLUMN IF NOT EXISTS "experienceYears" numeric(4,1) NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS training_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "studentId" uuid NOT NULL REFERENCES users(id),
  "mentorId" uuid NOT NULL REFERENCES training_mentors(id), "accountId" uuid NOT NULL REFERENCES users(id),
  status varchar NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','active','rejected','closing','completed')),
  "approvedBy" uuid REFERENCES users(id), "closedBy" uuid REFERENCES users(id),
  "createdAt" timestamptz NOT NULL DEFAULT now(), "closedAt" timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS training_one_ongoing_per_student ON training_sessions ("studentId")
  WHERE status IN ('pending','approved','active','closing','completed');
CREATE UNIQUE INDEX IF NOT EXISTS training_one_occupant ON training_sessions ("mentorId")
  WHERE status IN ('approved','active','closing');
CREATE INDEX IF NOT EXISTS training_account_lookup ON training_sessions ("accountId");
CREATE TABLE IF NOT EXISTS training_access_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "sessionId" uuid NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
  "studentId" uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "mentorAccountId" uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "codeHash" text NOT NULL UNIQUE,
  "codePreview" varchar(8) NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "revokedAt" timestamptz NULL
);
CREATE INDEX IF NOT EXISTS training_access_code_session_idx ON training_access_codes ("sessionId");
-- Existing users who have never had a training session remain eligible.
-- Users with a completed/revoked session and mentor accounts stay ineligible.
UPDATE users u
SET "trainingEligible" = true
WHERE u."trainingEligible" = false
  AND u."mentorTrainingUsedAt" IS NULL
  AND NOT EXISTS (SELECT 1 FROM training_sessions s WHERE s."studentId" = u.id)
  AND NOT EXISTS (SELECT 1 FROM training_mentors m WHERE m."accountId" = u.id);
COMMIT;
