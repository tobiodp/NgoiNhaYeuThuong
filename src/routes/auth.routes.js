import { Router } from 'express';
import { API_ROUTES } from '../constants/index.js';
import { authController } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { verifyCsrf } from '../middlewares/csrf.middleware.js';
import { authLimiter } from '../middlewares/rateLimit.middleware.js';
import { asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

router.get(API_ROUTES.CSRF, authController.getCsrf);
router.post(API_ROUTES.AUTH_REGISTER, authLimiter, verifyCsrf, asyncHandler(authController.registerStudent));
router.post(API_ROUTES.AUTH_LOGIN, authLimiter, verifyCsrf, asyncHandler(authController.login));
router.get(API_ROUTES.AUTH_ME, requireAuth, authController.me);
router.post(API_ROUTES.AUTH_LOGOUT, requireAuth, verifyCsrf, asyncHandler(authController.logout));

export default router;
