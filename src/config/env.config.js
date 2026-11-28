import 'dotenv/config';
import {
  AI_DEFAULTS,
  AI_PROVIDERS,
  CRYPTO_CONSTANTS,
  SESSION_CONSTANTS
} from '../constants/index.js';

const sessionSecret = process.env.SESSION_SECRET || '';
if (sessionSecret.length < SESSION_CONSTANTS.MIN_SECRET_LENGTH) {
  throw new Error(`SESSION_SECRET must be set to a random secret of at least ${SESSION_CONSTANTS.MIN_SECRET_LENGTH} characters.`);
}

const dataEncryptionKey = process.env.DATA_ENCRYPTION_KEY || '';
const keyPattern = new RegExp(`^[a-f0-9]{${CRYPTO_CONSTANTS.KEY_HEX_LENGTH}}$`, 'i');
if (!keyPattern.test(dataEncryptionKey)) {
  throw new Error(`DATA_ENCRYPTION_KEY must be exactly ${CRYPTO_CONSTANTS.KEY_HEX_LENGTH} hexadecimal characters.`);
}

const rawProvider = (process.env.AI_PROVIDER || AI_PROVIDERS.DEMO).trim().toLowerCase();
const aiProvider = Object.values(AI_PROVIDERS).includes(rawProvider) ? rawProvider : AI_PROVIDERS.DEMO;
const aiApiKey = (process.env.AI_API_KEY || '').trim();
const defaultModel = aiProvider === AI_PROVIDERS.OPENAI ? AI_DEFAULTS.OPENAI_MODEL : AI_DEFAULTS.GEMINI_MODEL;

const databaseUrl = (process.env.DATABASE_URL || '').trim();
const forcedClient = (process.env.DB_CLIENT || '').trim().toLowerCase();
const dbClient = forcedClient === 'sqlite' ? 'sqlite' : (databaseUrl ? 'postgres' : 'sqlite');
const databaseSsl = process.env.DATABASE_SSL !== 'false';
const databaseSslRejectUnauthorized = process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === 'true';

export const envConfig = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT || 3000),
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  trustProxy: process.env.TRUST_PROXY === 'true',
  sessionSecret,
  dataEncryptionKey,
  dbClient,
  databaseUrl,
  databaseSsl,
  databaseSslRejectUnauthorized,
  databaseFile: process.env.DATABASE_FILE || './data/ngoi-nha-yeu-thuong.sqlite',
  sessionDbFile: process.env.SESSION_DB_FILE || './data/sessions.sqlite',
  ai: Object.freeze({
    provider: aiProvider,
    apiKey: aiApiKey,
    model: (process.env.AI_MODEL || defaultModel).trim(),
    baseUrl: (process.env.AI_BASE_URL || '').trim()
  })
});
