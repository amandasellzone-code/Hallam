BEGIN;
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
CREATE UNIQUE INDEX IF NOT EXISTS training_one_active_code
  ON training_access_codes ("sessionId") WHERE active;
COMMIT;
