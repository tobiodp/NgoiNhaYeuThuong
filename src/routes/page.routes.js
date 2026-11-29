import { Router } from 'express';
import { PAGE_ROUTES } from '../constants/index.js';
import { pageController } from '../controllers/page.controller.js';

const router = Router();

router.get(PAGE_ROUTES.HOME, pageController.home);
router.get(PAGE_ROUTES.HANDBOOK, pageController.handbook);
router.get(PAGE_ROUTES.LOGIN, pageController.login);
router.get(PAGE_ROUTES.ASSESSMENT, pageController.assessment);
router.get(PAGE_ROUTES.DIARY, pageController.diary);
router.get(PAGE_ROUTES.AI_CHAT, pageController.aiChat);
router.get(PAGE_ROUTES.LOOKUP, (_req, res) => res.redirect(PAGE_ROUTES.HOME));
router.get(PAGE_ROUTES.STUDENT, pageController.student);
router.get(PAGE_ROUTES.RELAX, pageController.relax);
router.get(PAGE_ROUTES.ADMIN, pageController.admin);
router.get(PAGE_ROUTES.LEGACY_ADMIN_HTML, (_req, res) => res.redirect(PAGE_ROUTES.ADMIN));

export default router;
