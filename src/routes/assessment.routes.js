import { Router } from 'express';
import { API_ROUTES, ROLES } from '../constants/index.js';
import { assessmentController } from '../controllers/assessment.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { verifyCsrf } from '../middlewares/csrf.middleware.js';
import { lookupLimiter } from '../middlewares/rateLimit.middleware.js';
import { asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

router.get(API_ROUTES.ASSESSMENT_CATALOG, assessmentController.getCatalog);
router.post(API_ROUTES.ASSESSMENT_SUBMIT, verifyCsrf, asyncHandler(assessmentController.submit));
router.post(API_ROUTES.ASSESSMENT_SHARE, lookupLimiter, verifyCsrf, asyncHandler(assessmentController.share));
router.get(API_ROUTES.STUDENT_ASSESSMENTS, requireAuth, requireRole(ROLES.STUDENT), asyncHandler(assessmentController.listHistory));

export default router;
