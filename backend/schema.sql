CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL COLLATE NOCASE UNIQUE,
 phone TEXT NOT NULL, password_hash TEXT NOT NULL, password_salt TEXT NOT NULL,
 password_iterations INTEGER NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','student','tutor')),
 status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')),
 exam_type TEXT, stream TEXT, plan TEXT, boarding TEXT, subjects_json TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, approved_at TEXT, approved_by TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS activity_logs (
 id TEXT PRIMARY KEY, actor_user_id TEXT, action TEXT NOT NULL, details TEXT,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status, created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);