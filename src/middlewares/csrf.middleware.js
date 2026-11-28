import crypto from 'node:crypto';
import { APP_MESSAGES, HEADERS, HTTP_STATUS } from '../constants/index.js';

export function ensureCsrfToken(req) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  return req.session.csrfToken;
}

export function verifyCsrf(req, res, next) {
  const expected = req.session?.csrfToken;
  const supplied = req.get(HEADERS.CSRF);

  if (typeof expected !== 'string' || typeof supplied !== 'string') {
    return res.status(HTTP_STATUS.FORBIDDEN).json({ error: APP_MESSAGES.CSRF_INVALID });
  }

  const expectedBuf = Buffer.from(expected, 'utf8');
  const suppliedBuf = Buffer.from(supplied, 'utf8');

  if (
    expectedBuf.length === 0 ||
    expectedBuf.length !== suppliedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, suppliedBuf)
  ) {
    return res.status(HTTP_STATUS.FORBIDDEN).json({ error: APP_MESSAGES.CSRF_INVALID });
  }

  return next();
}
