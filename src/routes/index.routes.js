import { Router } from 'express';
import { API_ROUTES } from '../constants/index.js';
import pageRoutes from './page.routes.js';
import authRoutes from './auth.routes.js';
import letterRoutes from './letter.routes.js';
import adminRoutes from './admin.routes.js';
import aiRoutes from './ai.routes.js';
import diaryRoutes from './diary.routes.js';
import assessmentRoutes from './assessment.routes.js';

const router = Router();

router.get(API_ROUTES.HEALTH, (_req, res) => res.json({ ok: true }));

router.use(pageRoutes);
router.use(authRoutes);
router.use(letterRoutes);
router.use(adminRoutes);
router.use(aiRoutes);
router.use(diaryRoutes);
router.use(assessmentRoutes);

export default router;
