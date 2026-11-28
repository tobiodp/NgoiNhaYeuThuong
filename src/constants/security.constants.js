export const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500
});

export const HEADERS = Object.freeze({
  CSRF: 'x-csrf-token',
  CACHE_CONTROL: 'Cache-Control',
  NO_STORE: 'no-store'
});

export const SESSION_CONSTANTS = Object.freeze({
  COOKIE_NAME: 'nyt.sid',
  MAX_AGE_MS: 30 * 60 * 1000,
  MIN_SECRET_LENGTH: 32,
  SAME_SITE: 'strict'
});

export const CRYPTO_CONSTANTS = Object.freeze({
  ALGORITHM: 'aes-256-gcm',
  HASH_ALGORITHM: 'sha256',
  KEY_BYTES: 32,
  KEY_HEX_LENGTH: 64,
  IV_BYTES: 12,
  BCRYPT_ROUNDS: 12,
  SECRET_CODE_PREFIX: 'NYT',
  SECRET_CODE_ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  SECRET_CODE_GROUPS: 3,
  SECRET_CODE_GROUP_LENGTH: 4,
  REFERENCE_LENGTH: 8
});

export const VALIDATION_LIMITS = Object.freeze({
  USERNAME_MIN: 4,
  USERNAME_MAX: 40,
  USERNAME_REGEX: /^[a-zA-Z0-9._-]{4,40}$/,
  STAFF_PASSWORD_MIN: 14,
  STUDENT_PASSWORD_MIN: 8,
  PASSWORD_MAX: 200,
  NICKNAME_MAX: 60,
  LETTER_MIN: 15,
  LETTER_MAX: 4000,
  REPLY_MIN: 2,
  REPLY_MAX: 3000,
  CONTACT_MAX: 120,
  AI_MESSAGE_MIN: 1,
  AI_MESSAGE_MAX: 1500,
  AI_HISTORY_MAX: 12,
  STRESS_MIN: 1,
  STRESS_MAX: 5,
  JSON_BODY_LIMIT: '24kb',
  LETTER_LIST_LIMIT: 200,
  AUDIT_DETAIL_MAX: 500,
  SECRET_CODE_MAX: 40,
  DEVICE_INBOX_MAX_CODES: 20,
  SEARCH_MAX: 60,
  MESSAGE_PAGE_DEFAULT: 25,
  MESSAGE_PAGE_MIN: 5,
  MESSAGE_PAGE_MAX: 60
});

export const RATE_LIMITS = Object.freeze({
  WINDOW_MS: 15 * 60 * 1000,
  PUBLIC_LETTERS_MAX: 8,
  AUTH_MAX: 12,
  LOOKUP_MAX: 60,
  AI_CHAT_MAX: 25
});

export const AUDIT_ACTIONS = Object.freeze({
  LETTER_CREATED: 'letter_created',
  LETTER_VIEWED: 'letter_viewed',
  LETTER_UPDATED: 'letter_updated',
  LETTER_REPLIED: 'letter_replied',
  LETTER_INTERNAL_NOTE: 'letter_internal_note',
  LETTER_DELETED: 'letter_deleted',
  LETTER_LOOKUP: 'letter_lookup',
  LETTER_CLAIMED: 'letter_claimed',
  LETTER_MARKED_UNREAD: 'letter_marked_unread',
  AI_ESCALATED: 'ai_escalated',
  DIARY_CREATED: 'diary_created',
  DIARY_UPDATED: 'diary_updated',
  DIARY_DELETED: 'diary_deleted',
  DIARY_SHARED: 'diary_shared',
  ASSESSMENT_COMPLETED: 'assessment_completed',
  ASSESSMENT_SHARED: 'assessment_shared',
  LOGIN_SUCCESS: 'login_success',
  LOGIN_FAILED: 'login_failed',
  LOGOUT: 'logout',
  STUDENT_REGISTERED: 'student_registered',
  STAFF_CREATED: 'staff_created',
  STAFF_STATUS_CHANGED: 'staff_status_changed'
});

export const AUDIT_SCOPES = Object.freeze({
  PUBLIC: 'public',
  STUDENT: 'student',
  ADMIN: 'admin',
  AUTH: 'auth',
  AI: 'ai'
});
