import {
  APP_MESSAGES,
  AUDIT_ACTIONS,
  AUDIT_SCOPES,
  HTTP_STATUS,
  PAGE_ROUTES,
  SESSION_CONSTANTS,
  STAFF_ROLES
} from '../constants/index.js';
import { envConfig } from '../config/env.config.js';
import { authService } from '../services/auth.service.js';
import { auditService } from '../services/audit.service.js';
import { ensureCsrfToken } from '../middlewares/csrf.middleware.js';
import { AppError } from '../middlewares/error.middleware.js';

function resolveHomeRoute(user) {
  return STAFF_ROLES.includes(user.role) ? PAGE_ROUTES.ADMIN : PAGE_ROUTES.STUDENT;
}

function establishSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) {
        return reject(new AppError(APP_MESSAGES.SESSION_CREATE_FAILED, HTTP_STATUS.INTERNAL_ERROR));
      }
      req.session.user = user;
      const csrfToken = ensureCsrfToken(req);
      return resolve({ user, csrfToken });
    });
  });
}

export const authController = {
  getCsrf(req, res) {
    const csrfToken = ensureCsrfToken(req);
    res.json({ csrfToken });
  },

  async registerStudent(req, res) {
    const { username, nickname, password } = req.body || {};
    const user = await authService.registerStudent({ username, nickname, password });
    const sessionData = await establishSession(req, user);
    res.status(HTTP_STATUS.CREATED).json({ ...sessionData, redirectTo: PAGE_ROUTES.STUDENT });
  },

  async login(req, res) {
    const { username, password, scope } = req.body || {};
    const allowedRoles = scope === AUDIT_SCOPES.ADMIN ? STAFF_ROLES : null;
    const user = await authService.authenticate({ username, password, allowedRoles });
    const sessionData = await establishSession(req, user);
    res.json({ ...sessionData, redirectTo: resolveHomeRoute(user) });
  },

  me(req, res) {
    res.json({ user: req.session.user });
  },

  async logout(req, res) {
    const userId = req.session.user.id;
    await auditService.log(userId, AUDIT_ACTIONS.LOGOUT, userId, AUDIT_SCOPES.AUTH);
    req.session.destroy(() => {
      res.clearCookie(SESSION_CONSTANTS.COOKIE_NAME, {
        httpOnly: true,
        sameSite: SESSION_CONSTANTS.SAME_SITE,
        secure: envConfig.isProd
      });
      res.json({ ok: true });
    });
  }
};
