-- MMD Remote Agent: cryptographic enrollment and owner authentication
ALTER TABLE devices ADD COLUMN public_key TEXT;
ALTER TABLE devices ADD COLUMN identity_json TEXT;
ALTER TABLE devices ADD COLUMN approved_at INTEGER;
ALTER TABLE devices ADD COLUMN enrollment_status TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE browser_sessions ADD COLUMN owner_authenticated_at INTEGER;
ALTER TABLE oauth_clients ADD COLUMN client_name TEXT;

CREATE TABLE IF NOT EXISTS device_enrollments (
  id TEXT PRIMARY KEY,
  public_key TEXT NOT NULL,
  identity_json TEXT NOT NULL,
  challenge TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  verified_at INTEGER,
  approved_at INTEGER,
  rejected_at INTEGER,
  device_id TEXT,
  claim_challenge TEXT,
  claim_expires_at INTEGER,
  claimed_at INTEGER,
  session_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_device_enrollments_pending
  ON device_enrollments(verified_at, approved_at, rejected_at, expires_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_device_enrollments_public_key
  ON device_enrollments(public_key);
