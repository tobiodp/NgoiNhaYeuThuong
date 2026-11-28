import { Router } from 'express';
import { API_ROUTES, MANAGER_ROLES, ROLES, STAFF_ROLES } from '../constants/index.js';
import { adminController } from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { verifyCsrf } from '../middlewares/csrf.middleware.js';
import { asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

router.use('/api/admin', requireAuth, requireRole(...STAFF_ROLES));

router.get(API_ROUTES.ADMIN_EVENTS, adminController.streamEvents);
router.get(API_ROUTES.ADMIN_INBOX_SUMMARY, asyncHandler(adminController.getInboxSummary));
router.get(API_ROUTES.ADMIN_LETTERS, asyncHandler(adminController.listLetters));
router.get(API_ROUTES.ADMIN_LETTER_DETAIL, asyncHandler(adminController.getLetterDetail));
router.get(API_ROUTES.ADMIN_LETTER_MESSAGES, asyncHandler(adminController.getMessages));
router.patch(API_ROUTES.ADMIN_LETTER_DETAIL, verifyCsrf, asyncHandler(adminController.updateLetter));
router.post(API_ROUTES.ADMIN_LETTER_CLAIM, verifyCsrf, asyncHandler(adminController.claimLetter));
router.post(API_ROUTES.ADMIN_LETTER_UNREAD, verifyCsrf, asyncHandler(adminController.markUnread));
router.post(API_ROUTES.ADMIN_LETTER_MESSAGES, verifyCsrf, asyncHandler(adminController.postMessage));

router.get(API_ROUTES.ADMIN_STAFF, requireRole(...MANAGER_ROLES), asyncHandler(adminController.listStaff));
router.get(API_ROUTES.ADMIN_STATS, requireRole(...MANAGER_ROLES), asyncHandler(adminController.getStats));

router.get(API_ROUTES.ADMIN_USERS, requireRole(ROLES.ADMIN), asyncHandler(adminController.listUsers));
router.post(API_ROUTES.ADMIN_USERS, requireRole(ROLES.ADMIN), verifyCsrf, asyncHandler(adminController.createUser));
router.patch(API_ROUTES.ADMIN_USER_ACTIVE, requireRole(ROLES.ADMIN), verifyCsrf, asyncHandler(adminController.toggleUserActive));

export default router;
