import sqlite3
import unittest
from pathlib import Path


class CryptographicEnrollmentMigrationTests(unittest.TestCase):
    def test_migration_adds_columns_and_enrollment_table(self):
        db = sqlite3.connect(":memory:")
        db.executescript("""
            CREATE TABLE devices (
              id TEXT PRIMARY KEY, session_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
              state TEXT NOT NULL DEFAULT 'stopped', paired_at INTEGER NOT NULL,
              last_seen INTEGER NOT NULL, version TEXT, name TEXT, os TEXT
            );
            CREATE TABLE browser_sessions (id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
            CREATE TABLE oauth_clients (
              client_id TEXT PRIMARY KEY, redirect_uris TEXT NOT NULL, grant_types TEXT NOT NULL,
              response_types TEXT NOT NULL, token_endpoint_auth_method TEXT NOT NULL, created_at INTEGER NOT NULL
            );
        """)
        sql = Path("migrations/0009_cryptographic_enrollment.sql").read_text(encoding="utf-8")
        db.executescript(sql)
        device_cols = {row[1] for row in db.execute("PRAGMA table_info(devices)")}
        session_cols = {row[1] for row in db.execute("PRAGMA table_info(browser_sessions)")}
        client_cols = {row[1] for row in db.execute("PRAGMA table_info(oauth_clients)")}
        enrollment_cols = {row[1] for row in db.execute("PRAGMA table_info(device_enrollments)")}
        self.assertTrue({"public_key", "identity_json", "approved_at", "enrollment_status"} <= device_cols)
        self.assertIn("owner_authenticated_at", session_cols)
        self.assertIn("client_name", client_cols)
        self.assertTrue({"public_key", "challenge", "verified_at", "approved_at", "session_id"} <= enrollment_cols)
        db.close()


if __name__ == "__main__":
    unittest.main()
