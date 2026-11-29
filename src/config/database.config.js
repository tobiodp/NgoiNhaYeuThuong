import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { envConfig } from './env.config.js';
import {
  ALL_ROLES,
  LETTER_PRIORITIES,
  LETTER_PRIORITY_VALUES,
  LETTER_STATUSES,
  LETTER_STATUS_VALUES,
  MESSAGE_SENDER_VALUES
} from '../constants/index.js';

const { Pool } = pg;

const quoteList = (items) => items.map((item) => `'${item}'`).join(',');

/**
 * Convert positional `?` SQLite-style placeholders into PostgreSQL `$1, $2, ...`
 * while skipping any `?` inside single-quoted SQL string literals.
 */
export function convertPlaceholders(sql) {
  let out = '';
  let paramIndex = 0;
  let inString = false;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (ch === "'") {
      out += ch;
      if (inString && sql[i + 1] === "'") {
        out += "'";
        i += 1;
      } else {
        inString = !inString;
      }
      continue;
    }

    if (ch === '?' && !inString) {
      paramIndex += 1;
      out += `$${paramIndex}`;
      continue;
    }

    out += ch;
  }

  return out;
}

function buildCommonTablesSql(auditIdColumnDef) {
  return `
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      nickname TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN (${quoteList(ALL_ROLES)})),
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
      status TEXT NOT NULL DEFAULT '${LETTER_STATUSES.NEW}' CHECK(status IN (${quoteList(LETTER_STATUS_VALUES)})),
      priority TEXT NOT NULL DEFAULT '${LETTER_PRIORITIES.NORMAL}' CHECK(priority IN (${quoteList(LETTER_PRIORITY_VALUES)})),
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
      sender_type TEXT NOT NULL CHECK(sender_type IN (${quoteList(MESSAGE_SENDER_VALUES)})),
      sender_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      is_internal INTEGER NOT NULL DEFAULT 0,
      body_cipher TEXT NOT NULL,
      body_iv TEXT NOT NULL,
      body_tag TEXT NOT NULL,
      read_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      ${auditIdColumnDef},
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

    CREATE INDEX IF NOT EXISTS idx_letters_created ON letters(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_letters_assigned ON letters(assigned_to, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_letters_student ON letters(student_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_letters_secret_hash ON letters(secret_code_hash);
    CREATE INDEX IF NOT EXISTS idx_messages_letter ON letter_messages(letter_id, created_at ASC);
    CREATE INDEX IF NOT EXISTS idx_diary_student_date ON diary_entries(student_id, entry_date DESC, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_assessment_student_created ON assessment_results(student_id, created_at DESC);
  `;
}

function ensureSqliteUsernameIndex(rawDb) {
  try {
    rawDb.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users(LOWER(username));');
  } catch (err) {
    console.warn('[DB] Could not create case-insensitive username index:', err.message);
  }
}

function initSqliteMigrations(rawDb) {
  const existingUsers = rawDb.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  if (!existingUsers) {
    rawDb.exec(buildCommonTablesSql('id INTEGER PRIMARY KEY AUTOINCREMENT'));
    ensureSqliteUsernameIndex(rawDb);
    return;
  }

  const userCols = rawDb.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  const needsRoleMigration = !existingUsers.sql.includes("'student'");
  const needsNickname = !userCols.includes('nickname');

  if (needsRoleMigration) {
    rawDb.pragma('foreign_keys = OFF');
    rawDb.transaction(() => {
      rawDb.exec(`
        CREATE TABLE users_new (
          id TEXT PRIMARY KEY,
          username TEXT NOT NULL UNIQUE,
          nickname TEXT,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK(role IN (${quoteList(ALL_ROLES)})),
          active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL
        );
        INSERT INTO users_new (id, username, nickname, password_hash, role, active, created_at)
        SELECT id, username, ${needsNickname ? 'NULL' : 'nickname'}, password_hash, role, active, created_at FROM users;
        DROP TABLE users;
        ALTER TABLE users_new RENAME TO users;
      `);
    })();
    rawDb.pragma('foreign_keys = ON');
  } else if (needsNickname) {
    rawDb.exec('ALTER TABLE users ADD COLUMN nickname TEXT;');
  }

  rawDb.exec(buildCommonTablesSql('id INTEGER PRIMARY KEY AUTOINCREMENT'));

  const letterCols = rawDb.prepare('PRAGMA table_info(letters)').all().map((c) => c.name);
  const letterMigrations = [
    ['priority', `TEXT NOT NULL DEFAULT '${LETTER_PRIORITIES.NORMAL}'`],
    ['mood', 'TEXT'],
    ['stress_level', 'INTEGER'],
    ['support_need', 'TEXT'],
    ['student_id', 'TEXT REFERENCES users(id)'],
    ['is_anonymous', 'INTEGER NOT NULL DEFAULT 1'],
    ['secret_code_hash', 'TEXT'],
    ['staff_read_at', 'TEXT'],
    ['student_read_at', 'TEXT'],
    ['last_student_activity_at', 'TEXT'],
    ['last_staff_reply_at', 'TEXT']
  ];
  for (const [colName, colDef] of letterMigrations) {
    if (!letterCols.includes(colName)) {
      rawDb.exec(`ALTER TABLE letters ADD COLUMN ${colName} ${colDef};`);
    }
  }
  rawDb.exec('UPDATE letters SET last_student_activity_at = created_at WHERE last_student_activity_at IS NULL;');

  const msgCols = rawDb.prepare('PRAGMA table_info(letter_messages)').all().map((c) => c.name);
  if (!msgCols.includes('read_at')) {
    rawDb.exec('ALTER TABLE letter_messages ADD COLUMN read_at TEXT;');
  }
  ensureSqliteUsernameIndex(rawDb);
}

const TRANSIENT_PG_CODES = new Set([
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
  'ECONNREFUSED',
  'ENOTFOUND',
  '57P01',
  '57P02',
  '57P03',
  '08006',
  '08003'
]);

/**
 * Check whether a PostgreSQL error is caused by a dropped idle socket or transient pooler reset.
 */
function isTransientPgError(err) {
  if (!err) return false;
  if (err.code && TRANSIENT_PG_CODES.has(String(err.code))) return true;
  const msg = String(err.message || '');
  return /ECONNRESET|Connection terminated|Client has encountered a connection error|socket hang up/i.test(msg);
}

let db;
let pgPool = null;
let initPromise = null;

if (envConfig.dbClient === 'postgres') {
  pgPool = new Pool({
    connectionString: envConfig.databaseUrl,
    ssl: envConfig.databaseSsl
      ? { rejectUnauthorized: envConfig.databaseSslRejectUnauthorized }
      : false,
    max: 10,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 10000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000
  });

  pgPool.on('error', (err) => {
    console.warn('[PG Pool] Idle client reset:', err.message);
  });

  const rawQuery = pgPool.query.bind(pgPool);
  pgPool.query = function resilientQuery(...args) {
    if (typeof args[args.length - 1] === 'function') {
      return rawQuery(...args);
    }
    return rawQuery(...args).catch(async (err) => {
      if (!isTransientPgError(err)) throw err;
      await new Promise((resolve) => setTimeout(resolve, 180));
      return rawQuery(...args);
    });
  };

  db = {
    client: 'postgres',
    isPostgres: true,
    async get(sql, params = []) {
      const res = await pgPool.query(convertPlaceholders(sql), params);
      return res.rows[0] || null;
    },
    async all(sql, params = []) {
      const res = await pgPool.query(convertPlaceholders(sql), params);
      return res.rows;
    },
    async run(sql, params = []) {
      const res = await pgPool.query(convertPlaceholders(sql), params);
      return { changes: res.rowCount ?? 0 };
    },
    async exec(sql) {
      await pgPool.query(sql);
    },
    async close() {
      await pgPool.end();
    }
  };
} else {
  const { default: Database } = await import('better-sqlite3');
  const dbFile = envConfig.databaseFile === ':memory:'
    ? ':memory:'
    : path.resolve(envConfig.databaseFile);

  if (dbFile !== ':memory:') {
    fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  }

  const rawDb = new Database(dbFile);
  rawDb.pragma('journal_mode = WAL');
  rawDb.pragma('foreign_keys = ON');
  rawDb.pragma('secure_delete = ON');
  initSqliteMigrations(rawDb);

  db = {
    client: 'sqlite',
    isPostgres: false,
    async get(sql, params = []) {
      return rawDb.prepare(sql).get(...params) || null;
    },
    async all(sql, params = []) {
      return rawDb.prepare(sql).all(...params);
    },
    async run(sql, params = []) {
      const info = rawDb.prepare(sql).run(...params);
      return { changes: info.changes ?? 0 };
    },
    async exec(sql) {
      rawDb.exec(sql);
    },
    async close() {
      rawDb.close();
    }
  };
}

export function initDatabase() {
  if (!initPromise) {
    initPromise = (async () => {
      if (db.isPostgres) {
        await db.exec(buildCommonTablesSql('id BIGSERIAL PRIMARY KEY'));
        await db.exec('UPDATE letters SET last_student_activity_at = created_at WHERE last_student_activity_at IS NULL;');
        try {
          await db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users(LOWER(username));');
        } catch (err) {
          console.warn('[DB] Could not create case-insensitive username index:', err.message);
        }
      }
    })();
  }
  return initPromise;
}

export { db, pgPool };
