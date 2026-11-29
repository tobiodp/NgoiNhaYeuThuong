import {
  ADMIN_FOLDERS,
  AI_DEMO_PROMPTS,
  ASSESSMENT_MEDICAL_DISCLAIMER,
  ASSESSMENT_SUMMARIES,
  ASSESSMENT_TOOLS,
  DIARY_LIMITS,
  DIARY_PAPER_THEMES,
  DIARY_PROMPTS,
  DIARY_STICKERS,
  EMERGENCY_HOTLINES,
  HANDBOOK_ARTICLES,
  HANDBOOK_MYTH_CARDS,
  LAYOUTS,
  LETTER_CATEGORIES,
  LETTER_PRIORITIES,
  LETTER_PRIORITY_LABELS,
  LETTER_STATUSES,
  LETTER_STATUS_LABELS,
  LOFI_TRACKS,
  MOOD_OPTIONS,
  PAGE_ROUTES,
  PODCAST_CHANNEL,
  PODCAST_EPISODES,
  ROLE_LABELS,
  ROLES,
  SITE_META,
  SLEEP_TIMER_OPTIONS,
  STAFF_QUICK_REPLIES,
  STAFF_ROLES,
  SUPPORT_NEEDS,
  VALIDATION_LIMITS,
  VIEWS
} from '../constants/index.js';
import { aiService } from '../services/ai.service.js';

function sharedViewModel(activeRoute, pageTitle, pageScript, extra = {}) {
  return {
    layout: LAYOUTS.MAIN,
    activeRoute,
    pageTitle,
    pageScript,
    siteMeta: SITE_META,
    pageRoutes: PAGE_ROUTES,
    roles: ROLES,
    staffRoles: STAFF_ROLES,
    hotlines: EMERGENCY_HOTLINES,
    moodOptions: MOOD_OPTIONS,
    currentUser: null,
    ...extra
  };
}

export const pageController = {
  home(req, res) {
    res.render(
      VIEWS.HOME,
      sharedViewModel(PAGE_ROUTES.HOME, `${SITE_META.BRAND_NAME} — Hộp thư chia sẻ`, '/js/mailbox.js', {
        currentUser: req.session?.user || null,
        categories: LETTER_CATEGORIES,
        moodOptions: MOOD_OPTIONS,
        supportNeeds: SUPPORT_NEEDS,
        assessmentSummaries: ASSESSMENT_SUMMARIES,
        assessmentDisclaimer: ASSESSMENT_MEDICAL_DISCLAIMER,
        limits: VALIDATION_LIMITS
      })
    );
  },

  handbook(req, res) {
    res.render(
      VIEWS.HANDBOOK,
      sharedViewModel(PAGE_ROUTES.HANDBOOK, `Cẩm nang tâm lý | ${SITE_META.BRAND_NAME}`, '/js/handbook.js', {
        extraCss: '/css/handbook.css',
        currentUser: req.session?.user || null,
        handbookArticles: HANDBOOK_ARTICLES,
        mythCards: HANDBOOK_MYTH_CARDS
      })
    );
  },

  assessment(req, res) {
    const requestedTest = typeof req.query?.test === 'string' ? req.query.test.trim().toLowerCase() : 'phq9';
    const initialTestId = Object.hasOwn(ASSESSMENT_TOOLS, requestedTest) ? requestedTest : 'phq9';
    res.render(
      VIEWS.ASSESSMENT,
      sharedViewModel(PAGE_ROUTES.ASSESSMENT, `Tự đánh giá tinh thần | ${SITE_META.BRAND_NAME}`, '/js/assessment.js', {
        extraCss: '/css/assessment.css',
        currentUser: req.session?.user || null,
        initialTestId,
        categories: LETTER_CATEGORIES,
        assessmentSummaries: ASSESSMENT_SUMMARIES,
        assessmentDisclaimer: ASSESSMENT_MEDICAL_DISCLAIMER,
        limits: VALIDATION_LIMITS
      })
    );
  },

  diary(req, res) {
    res.render(
      VIEWS.DIARY,
      sharedViewModel(PAGE_ROUTES.DIARY, `Nhật ký riêng tư | ${SITE_META.BRAND_NAME}`, '/js/diary.js', {
        extraCss: '/css/diary.css',
        currentUser: req.session?.user || null,
        paperThemes: DIARY_PAPER_THEMES,
        diaryStickers: DIARY_STICKERS,
        diaryPrompts: DIARY_PROMPTS,
        diaryLimits: DIARY_LIMITS,
        categories: LETTER_CATEGORIES
      })
    );
  },

  aiChat(req, res) {
    res.render(
      VIEWS.AI_CHAT,
      sharedViewModel(PAGE_ROUTES.AI_CHAT, `Tâm sự cùng AI | ${SITE_META.BRAND_NAME}`, '/js/ai-chat.js', {
        currentUser: req.session?.user || null,
        categories: LETTER_CATEGORIES,
        moodOptions: MOOD_OPTIONS,
        demoPrompts: AI_DEMO_PROMPTS,
        aiStatus: aiService.getStatus(),
        limits: VALIDATION_LIMITS
      })
    );
  },

  login(req, res) {
    const user = req.session?.user;
    if (user) {
      const target = STAFF_ROLES.includes(user.role) ? PAGE_ROUTES.ADMIN : PAGE_ROUTES.STUDENT;
      return res.redirect(target);
    }
    return res.render(
      VIEWS.LOGIN,
      sharedViewModel(PAGE_ROUTES.LOGIN, `Đăng nhập | ${SITE_META.BRAND_NAME}`, '/js/login.js', {
        currentUser: null,
        limits: VALIDATION_LIMITS
      })
    );
  },

  student(req, res) {
    const user = req.session?.user;
    if (!user) {
      return res.redirect(PAGE_ROUTES.LOGIN);
    }
    if (user.role !== ROLES.STUDENT) {
      return res.redirect(PAGE_ROUTES.ADMIN);
    }
    return res.render(
      VIEWS.STUDENT,
      sharedViewModel(PAGE_ROUTES.STUDENT, `Góc học sinh | ${SITE_META.BRAND_NAME}`, '/js/student.js', {
        currentUser: user,
        limits: VALIDATION_LIMITS
      })
    );
  },

  relax(req, res) {
    res.render(
      VIEWS.RELAX,
      sharedViewModel(PAGE_ROUTES.RELAX, `Góc thư giãn | ${SITE_META.BRAND_NAME}`, '/js/relax.js', {
        currentUser: req.session?.user || null,
        lofiTracks: LOFI_TRACKS,
        sleepTimers: SLEEP_TIMER_OPTIONS,
        podcastChannel: PODCAST_CHANNEL,
        podcastEpisodes: PODCAST_EPISODES
      })
    );
  },

  admin(req, res) {
    const user = req.session?.user;
    if (!user) {
      return res.redirect(PAGE_ROUTES.LOGIN);
    }
    if (!STAFF_ROLES.includes(user.role)) {
      return res.redirect(PAGE_ROUTES.STUDENT);
    }
    return res.render(
      VIEWS.ADMIN,
      sharedViewModel(PAGE_ROUTES.ADMIN, `Quản trị | ${SITE_META.BRAND_NAME}`, '/js/admin.js', {
        layout: LAYOUTS.ADMIN,
        currentUser: user,
        categories: LETTER_CATEGORIES,
        folders: ADMIN_FOLDERS,
        quickReplies: STAFF_QUICK_REPLIES,
        staffRoles: STAFF_ROLES,
        roleLabels: ROLE_LABELS,
        statusValues: LETTER_STATUSES,
        statusLabels: LETTER_STATUS_LABELS,
        priorityValues: LETTER_PRIORITIES,
        priorityLabels: LETTER_PRIORITY_LABELS,
        limits: VALIDATION_LIMITS
      })
    );
  }
};
