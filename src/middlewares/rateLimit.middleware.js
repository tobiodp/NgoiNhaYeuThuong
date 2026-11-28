import rateLimit from 'express-rate-limit';
import { APP_MESSAGES, RATE_LIMITS } from '../constants/index.js';

function buildLimiter(limit, errorMessage) {
  return rateLimit({
    windowMs: RATE_LIMITS.WINDOW_MS,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: errorMessage }
  });
}

export const publicLetterLimiter = buildLimiter(RATE_LIMITS.PUBLIC_LETTERS_MAX, APP_MESSAGES.RATE_LIMIT_PUBLIC);
export const authLimiter = buildLimiter(RATE_LIMITS.AUTH_MAX, APP_MESSAGES.RATE_LIMIT_LOGIN);
export const lookupLimiter = buildLimiter(RATE_LIMITS.LOOKUP_MAX, APP_MESSAGES.RATE_LIMIT_LOOKUP);
export const aiChatLimiter = buildLimiter(RATE_LIMITS.AI_CHAT_MAX, APP_MESSAGES.RATE_LIMIT_AI);
