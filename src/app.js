import express from 'express';
import expressLayouts from 'express-ejs-layouts';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { envConfig } from './config/env.config.js';
import { db, pgPool } from './config/database.config.js';
import {
  HEADERS,
  LAYOUTS,
  SESSION_CONSTANTS,
  VALIDATION_LIMITS
} from './constants/index.js';
import routes from './routes/index.routes.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const ASSET_VERSION = (process.env.RENDER_GIT_COMMIT || '').slice(0, 8) || Date.now().toString(36);

const SQLiteStoreFactory = (!db.isPostgres && envConfig.sessionDbFile !== ':memory:')
  ? (await import('connect-sqlite3')).default
  : null;

function createSessionStore() {
  if (db.isPostgres && pgPool) {
    const PgStore = connectPgSimple(session);
    return new PgStore({
      pool: pgPool,
      tableName: 'user_sessions',
      createTableIfMissing: true
    });
  }
  if (envConfig.sessionDbFile === ':memory:' || !SQLiteStoreFactory) {
    return undefined;
  }
  const SQLiteStore = SQLiteStoreFactory(session);
  const resolved = path.resolve(envConfig.sessionDbFile);
  const dir = path.dirname(resolved);
  fs.mkdirSync(dir, { recursive: true });
  return new SQLiteStore({
    db: path.basename(resolved),
    dir
  });
}

export function createApp() {
  const app = express();

  if (envConfig.isProd && !envConfig.trustProxy) {
    app.set('trust proxy', false);
  } else if (envConfig.trustProxy) {
    app.set('trust proxy', 1);
  }

  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.join(ROOT_DIR, 'views'));
  app.set('layout', LAYOUTS.MAIN);
  app.use(expressLayouts);

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https://images.pexels.com'],
        mediaSrc: ["'self'", 'blob:', 'data:'],
        frameSrc: ["'self'", 'https://www.youtube-nocookie.com', 'https://www.youtube.com'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"]
      }
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
  }));

  app.use(express.static(path.join(ROOT_DIR, 'public'), {
    etag: false,
    maxAge: 0,
    setHeaders(res) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
    }
  }));

  app.use(express.json({ limit: VALIDATION_LIMITS.JSON_BODY_LIMIT, type: 'application/json' }));
  app.use(express.urlencoded({ extended: false, limit: VALIDATION_LIMITS.JSON_BODY_LIMIT }));

  app.use(session({
    name: SESSION_CONSTANTS.COOKIE_NAME,
    store: createSessionStore(),
    secret: envConfig.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: envConfig.isProd,
      sameSite: SESSION_CONSTANTS.SAME_SITE,
      maxAge: SESSION_CONSTANTS.MAX_AGE_MS
    }
  }));

  app.use('/api', (_req, res, next) => {
    res.set(HEADERS.CACHE_CONTROL, HEADERS.NO_STORE);
    next();
  });

  app.use((_req, res, next) => {
    res.locals.assetVersion = ASSET_VERSION;
    next();
  });

  app.use(routes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
