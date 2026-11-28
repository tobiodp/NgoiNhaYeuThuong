import { Router } from 'express';
import { API_ROUTES } from '../constants/index.js';
import { aiController } from '../controllers/ai.controller.js';
import { verifyCsrf } from '../middlewares/csrf.middleware.js';
import { aiChatLimiter, publicLetterLimiter } from '../middlewares/rateLimit.middleware.js';
import { asyncHandler } from '../middlewares/error.middleware.js';

const router = Router();

router.get(API_ROUTES.AI_STATUS, aiController.getStatus);
router.post(API_ROUTES.AI_CHAT, aiChatLimiter, verifyCsrf, asyncHandler(aiController.chat));
router.post(API_ROUTES.AI_ESCALATE, publicLetterLimiter, verifyCsrf, asyncHandler(aiController.escalate));

export default router;
