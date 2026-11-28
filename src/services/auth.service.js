import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import {
  APP_MESSAGES,
  AUDIT_ACTIONS,
  AUDIT_SCOPES,
  CRYPTO_CONSTANTS,
  HTTP_STATUS,
  ROLES,
  STAFF_ROLES,
  VALIDATION_LIMITS
} from '../constants/index.js';
import { userRepository } from '../repositories/user.repository.js';
import { auditService } from './audit.service.js';
import { AppError } from '../middlewares/error.middleware.js';

function sanitizePublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname || user.username,
    role: user.role
  };
}

function isUniqueConstraintError(err) {
  if (!err) return false;
  if (err.code === '23505') return true;
  if (typeof err.code === 'string' && err.code.startsWith('SQLITE_CONSTRAINT')) return true;
  return typeof err.message === 'string' && err.message.includes('UNIQUE constraint failed');
}

export const authService = {
  async registerStudent({ username, nickname, password }) {
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanNickname = typeof nickname === 'string' ? nickname.trim() : '';

    if (!VALIDATION_LIMITS.USERNAME_REGEX.test(cleanUsername)) {
      throw new AppError(APP_MESSAGES.USERNAME_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    if (cleanNickname.length > VALIDATION_LIMITS.NICKNAME_MAX) {
      throw new AppError(APP_MESSAGES.NICKNAME_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    if (typeof password !== 'string' || password.length < VALIDATION_LIMITS.STUDENT_PASSWORD_MIN) {
      throw new AppError(APP_MESSAGES.STUDENT_PASSWORD_SHORT, HTTP_STATUS.BAD_REQUEST);
    }
    if (password.length > VALIDATION_LIMITS.PASSWORD_MAX) {
      throw new AppError(APP_MESSAGES.PASSWORD_TOO_LONG, HTTP_STATUS.BAD_REQUEST);
    }

    const existing = await userRepository.findByUsername(cleanUsername);
    if (existing) {
      throw new AppError(APP_MESSAGES.USERNAME_EXISTS, HTTP_STATUS.CONFLICT);
    }

    const passwordHash = await bcrypt.hash(password, CRYPTO_CONSTANTS.BCRYPT_ROUNDS);
    let created;
    try {
      created = await userRepository.create({
        id: crypto.randomUUID(),
        username: cleanUsername,
        nickname: cleanNickname || cleanUsername,
        passwordHash,
        role: ROLES.STUDENT,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw new AppError(APP_MESSAGES.USERNAME_EXISTS, HTTP_STATUS.CONFLICT);
      }
      throw err;
    }

    await auditService.log(created.id, AUDIT_ACTIONS.STUDENT_REGISTERED, created.id, AUDIT_SCOPES.AUTH);
    return sanitizePublicUser(created);
  },

  async createStaffUser({ username, password, role }) {
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanRole = typeof role === 'string' ? role.trim() : '';

    if (!VALIDATION_LIMITS.USERNAME_REGEX.test(cleanUsername)) {
      throw new AppError(APP_MESSAGES.USERNAME_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    if (typeof password !== 'string' || password.length < VALIDATION_LIMITS.STAFF_PASSWORD_MIN) {
      throw new AppError(APP_MESSAGES.STAFF_PASSWORD_SHORT, HTTP_STATUS.BAD_REQUEST);
    }
    if (password.length > VALIDATION_LIMITS.PASSWORD_MAX) {
      throw new AppError(APP_MESSAGES.PASSWORD_TOO_LONG, HTTP_STATUS.BAD_REQUEST);
    }
    if (!STAFF_ROLES.includes(cleanRole)) {
      throw new AppError(APP_MESSAGES.ROLE_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    if (await userRepository.findByUsername(cleanUsername)) {
      throw new AppError(APP_MESSAGES.USERNAME_EXISTS, HTTP_STATUS.CONFLICT);
    }

    const passwordHash = await bcrypt.hash(password, CRYPTO_CONSTANTS.BCRYPT_ROUNDS);
    let created;
    try {
      created = await userRepository.create({
        id: crypto.randomUUID(),
        username: cleanUsername,
        nickname: cleanUsername,
        passwordHash,
        role: cleanRole,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw new AppError(APP_MESSAGES.USERNAME_EXISTS, HTTP_STATUS.CONFLICT);
      }
      throw err;
    }

    return sanitizePublicUser(created);
  },

  async authenticate({ username, password, allowedRoles = null }) {
    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      username.trim().length === 0 ||
      username.length > VALIDATION_LIMITS.USERNAME_MAX * 2 ||
      password.length > VALIDATION_LIMITS.PASSWORD_MAX
    ) {
      throw new AppError(APP_MESSAGES.INVALID_LOGIN_INPUT, HTTP_STATUS.BAD_REQUEST);
    }

    const user = await userRepository.findByUsername(username.trim());
    const validPassword = Boolean(
      user &&
      user.active === 1 &&
      (await bcrypt.compare(password, user.password_hash))
    );

    if (!validPassword) {
      await auditService.log(null, AUDIT_ACTIONS.LOGIN_FAILED, null, AUDIT_SCOPES.AUTH);
      throw new AppError(APP_MESSAGES.INVALID_CREDENTIALS, HTTP_STATUS.UNAUTHORIZED);
    }

    if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
      await auditService.log(user.id, AUDIT_ACTIONS.LOGIN_FAILED, user.id, 'role_mismatch');
      throw new AppError(APP_MESSAGES.FORBIDDEN, HTTP_STATUS.FORBIDDEN);
    }

    await auditService.log(user.id, AUDIT_ACTIONS.LOGIN_SUCCESS, user.id, user.role);
    return sanitizePublicUser(user);
  },

  listAllStaff() {
    return userRepository.listAllStaff();
  },

  async toggleStaffActive(actorUser, targetId, active) {
    const nextActive = Boolean(active);
    if (actorUser.id === targetId && !nextActive) {
      throw new AppError(APP_MESSAGES.CANNOT_DISABLE_SELF, HTTP_STATUS.BAD_REQUEST);
    }

    const target = await userRepository.findById(targetId);
    if (!target || !STAFF_ROLES.includes(target.role)) {
      throw new AppError(APP_MESSAGES.STAFF_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    await userRepository.setActive(target.id, nextActive);
    await auditService.log(
      actorUser.id,
      AUDIT_ACTIONS.STAFF_STATUS_CHANGED,
      target.id,
      JSON.stringify({ active: nextActive })
    );

    return { ok: true, user: await userRepository.findById(target.id) };
  }
};
