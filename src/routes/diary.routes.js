import { Router } from 'express';
import { API_ROUTES, ROLES } from '../constants/index.js';
import { diaryController } from '../controllers/diary.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { verifyCsrf } from '../middlewares/csrf.middleware.js';
import { asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

router.get(API_ROUTES.STUDENT_DIARY, requireAuth, requireRole(ROLES.STUDENT), asyncHandler(diaryController.listEntries));
router.post(API_ROUTES.STUDENT_DIARY, requireAuth, requireRole(ROLES.STUDENT), verifyCsrf, asyncHandler(diaryController.createEntry));
router.patch(API_ROUTES.STUDENT_DIARY_DETAIL, requireAuth, requireRole(ROLES.STUDENT), verifyCsrf, asyncHandler(diaryController.updateEntry));
router.delete(API_ROUTES.STUDENT_DIARY_DETAIL, requireAuth, requireRole(ROLES.STUDENT), verifyCsrf, asyncHandler(diaryController.deleteEntry));
router.post(API_ROUTES.STUDENT_DIARY_SHARE, requireAuth, requireRole(ROLES.STUDENT), verifyCsrf, asyncHandler(diaryController.shareEntry));

export default router;
