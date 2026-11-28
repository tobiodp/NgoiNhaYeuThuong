-- Schema for Ngôi nhà yêu thương on Supabase (PostgreSQL)
-- You can also let the backend auto-create these tables on startup when DATABASE_URL is configured.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  nickname TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'coordinator', 'responder', 'student')),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS letters (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  body_cipher TEXT NOT NULL,
  body_iv TEXT NOT NULL,
  body_tag TEXT NOT NULL,
  contact_cipher TEXT,
  contact_iv TEXT,
  contact_tag TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'referred', 'closed')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'urgent')),
  mood TEXT,
  stress_level INTEGER,
  support_need TEXT,
  student_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  is_anonymous INTEGER NOT NULL DEFAULT 1,
  secret_code_hash TEXT,
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  staff_read_at TEXT,
  student_read_at TEXT,
  last_student_activity_at TEXT,
  last_staff_reply_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS letter_messages (
  id TEXT PRIMARY KEY,
  letter_id TEXT NOT NULL REFERENCES letters(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('student', 'staff')),
  sender_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  is_internal INTEGER NOT NULL DEFAULT 0,
  body_cipher TEXT NOT NULL,
  body_iv TEXT NOT NULL,
  body_tag TEXT NOT NULL,
  read_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT,
  action TEXT NOT NULL,
  target_id TEXT,
  detail TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS diary_entries (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_date TEXT NOT NULL,
  mood TEXT,
  paper_theme TEXT NOT NULL DEFAULT 'cream',
  stickers_json TEXT NOT NULL DEFAULT '[]',
  title_cipher TEXT NOT NULL,
  title_iv TEXT NOT NULL,
  title_tag TEXT NOT NULL,
  body_cipher TEXT NOT NULL,
  body_iv TEXT NOT NULL,
  body_tag TEXT NOT NULL,
  gratitude_cipher TEXT,
  gratitude_iv TEXT,
  gratitude_tag TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS assessment_results (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  test_id TEXT NOT NULL,
  total_score INTEGER NOT NULL,
  overall_level TEXT NOT NULL,
  crisis_flag INTEGER NOT NULL DEFAULT 0,
  summary_cipher TEXT NOT NULL,
  summary_iv TEXT NOT NULL,
  summary_tag TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_sessions (
  sid VARCHAR NOT NULL COLLATE "default",
  sess JSON NOT NULL,
  expire TIMESTAMPTZ NOT NULL,
  CONSTRAINT user_sessions_pkey PRIMARY KEY (sid)
);

CREATE INDEX IF NOT EXISTS idx_letters_created ON letters(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_letters_assigned ON letters(assigned_to, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_letters_student ON letters(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_letters_secret_hash ON letters(secret_code_hash);
CREATE INDEX IF NOT EXISTS idx_messages_letter ON letter_messages(letter_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_diary_student_date ON diary_entries(student_id, entry_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_assessment_student_created ON assessment_results(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expire ON user_sessions(expire);
