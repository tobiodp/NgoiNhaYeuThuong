import { Router } from 'express';
import { API_ROUTES, ROLES } from '../constants/index.js';
import { letterController } from '../controllers/letter.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { verifyCsrf } from '../middlewares/csrf.middleware.js';
import { lookupLimiter, publicLetterLimiter } from '../middlewares/rateLimit.middleware.js';
import { asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

router.post(API_ROUTES.PUBLIC_LETTERS, publicLetterLimiter, verifyCsrf, asyncHandler(letterController.createPublicLetter));
router.post(API_ROUTES.PUBLIC_DEVICE_INBOX, lookupLimiter, verifyCsrf, asyncHandler(letterController.getDeviceInbox));
router.post(API_ROUTES.PUBLIC_LOOKUP, lookupLimiter, verifyCsrf, asyncHandler(letterController.lookupBySecretCode));
router.post(API_ROUTES.PUBLIC_LOOKUP_MESSAGES, lookupLimiter, verifyCsrf, asyncHandler(letterController.getAnonymousMessages));
router.post(API_ROUTES.PUBLIC_LOOKUP_REPLY, lookupLimiter, verifyCsrf, asyncHandler(letterController.replyBySecretCode));
router.get(API_ROUTES.PUBLIC_EVENTS, letterController.streamPublicEvents);

router.get(API_ROUTES.STUDENT_EVENTS, requireAuth, requireRole(ROLES.STUDENT), letterController.streamStudentEvents);
router.get(API_ROUTES.STUDENT_LETTERS, requireAuth, requireRole(ROLES.STUDENT), asyncHandler(letterController.listStudentLetters));
router.get(API_ROUTES.STUDENT_LETTER_DETAIL, requireAuth, requireRole(ROLES.STUDENT), asyncHandler(letterController.getStudentLetterDetail));
router.get(API_ROUTES.STUDENT_LETTER_MESSAGES, requireAuth, requireRole(ROLES.STUDENT), asyncHandler(letterController.getStudentMessages));
router.post(API_ROUTES.STUDENT_LETTER_REPLIES, requireAuth, requireRole(ROLES.STUDENT), verifyCsrf, asyncHandler(letterController.replyAsStudent));
router.delete(API_ROUTES.STUDENT_LETTER_DETAIL, requireAuth, requireRole(ROLES.STUDENT), verifyCsrf, asyncHandler(letterController.deleteStudentLetter));

export default router;
