import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const envPath = path.join(projectRoot, '.env');

function randomHexKey() {
  return crypto.randomBytes(32).toString('hex');
}

function isPlaceholder(value) {
  const lower = value.toLowerCase();
  return (
    !value ||
    lower.includes('replace_with_') ||
    lower.includes('dan_chuoi_') ||
    lower.includes('your_')
  );
}

function isValidSessionSecret(value) {
  return !isPlaceholder(value) && value.length >= 32;
}

function isValidDataKey(value) {
  return !isPlaceholder(value) && /^[a-f0-9]{64}$/i.test(value);
}

function buildDefaultEnv() {
  return [
    'NODE_ENV=development',
    'PORT=3000',
    'BASE_URL=http://localhost:3000',
    '',
    '# Khoa bao mat tu dong sinh khi khoi dong lan dau',
    `SESSION_SECRET=${randomHexKey()}`,
    `DATA_ENCRYPTION_KEY=${randomHexKey()}`,
    '',
    '# Supabase PostgreSQL (de trong neu muon chay bang SQLite cuc bo)',
    'DATABASE_URL=',
    'DATABASE_SSL=true',
    '',
    'DATABASE_FILE=./data/ngoi-nha-yeu-thuong.sqlite',
    'SESSION_DB_FILE=./data/sessions.sqlite',
    'TRUST_PROXY=false',
    '',
    '# Che do AI mac dinh (demo: khong can API Key; hoac doi thanh gemini / openai)',
    'AI_PROVIDER=demo',
    'AI_API_KEY=',
    'AI_MODEL=gemini-3.5-flash-lite',
    'AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta',
    ''
  ].join('\r\n');
}

function stripQuotes(raw) {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

if (!fs.existsSync(envPath)) {
  fs.writeFileSync(envPath, buildDefaultEnv(), 'utf8');
  console.log('[OK] Đã tự động tạo file .env và khóa bảo mật AES-256 mới.');
  process.exit(0);
}

const rawContent = fs.readFileSync(envPath, 'utf8');
const eol = rawContent.includes('\r\n') ? '\r\n' : '\n';
const lines = rawContent.split(/\r?\n/);

let hasSession = false;
let hasDataKey = false;
let changed = false;

const updatedLines = lines.map((line) => {
  const match = line.match(/^\s*(SESSION_SECRET|DATA_ENCRYPTION_KEY)\s*=(.*)$/);
  if (!match) {
    return line;
  }

  const keyName = match[1];
  const currentVal = stripQuotes(match[2] || '');

  if (keyName === 'SESSION_SECRET') {
    hasSession = true;
    if (!isValidSessionSecret(currentVal)) {
      changed = true;
      return `SESSION_SECRET=${randomHexKey()}`;
    }
    return line;
  }

  if (keyName === 'DATA_ENCRYPTION_KEY') {
    hasDataKey = true;
    if (!isValidDataKey(currentVal)) {
      changed = true;
      return `DATA_ENCRYPTION_KEY=${randomHexKey()}`;
    }
    return line;
  }

  return line;
});

if (!hasSession) {
  changed = true;
  updatedLines.push(`SESSION_SECRET=${randomHexKey()}`);
}

if (!hasDataKey) {
  changed = true;
  updatedLines.push(`DATA_ENCRYPTION_KEY=${randomHexKey()}`);
}

if (changed) {
  const finalContent = updatedLines.join(eol).replace(/(\r?\n)*$/, eol);
  fs.writeFileSync(envPath, finalContent, 'utf8');
  console.log('[OK] Đã bổ sung khóa bảo mật còn thiếu vào file .env.');
} else {
  console.log('[OK] File .env hiện tại đã hợp lệ, giữ nguyên cấu hình.');
}
