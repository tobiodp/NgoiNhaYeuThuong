import { APP_MESSAGES, HTTP_STATUS } from '../constants/index.js';

export function requireAuth(req, res, next) {
  if (!req.session?.user) {
    return res.status(HTTP_STATUS.UNAUTHORIZED).json({ error: APP_MESSAGES.AUTH_REQUIRED });
  }
  return next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session?.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({ error: APP_MESSAGES.AUTH_REQUIRED });
    }
    if (!roles.includes(req.session.user.role)) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({ error: APP_MESSAGES.FORBIDDEN });
    }
    return next();
  };
}
