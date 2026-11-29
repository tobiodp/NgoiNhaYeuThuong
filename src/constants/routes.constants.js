export const PAGE_ROUTES = Object.freeze({
  HOME: '/',
  HANDBOOK: '/handbook',
  LOGIN: '/login',
  ASSESSMENT: '/assessment',
  DIARY: '/diary',
  AI_CHAT: '/ai-chat',
  LOOKUP: '/lookup',
  STUDENT: '/student',
  RELAX: '/relax',
  ADMIN: '/admin',
  LEGACY_ADMIN_HTML: '/admin.html'
});

export const API_ROUTES = Object.freeze({
  HEALTH: '/api/health',
  CSRF: '/api/csrf',

  PUBLIC_LETTERS: '/api/public/letters',
  PUBLIC_DEVICE_INBOX: '/api/public/letters/device-inbox',
  PUBLIC_LOOKUP: '/api/public/letters/lookup',
  PUBLIC_LOOKUP_MESSAGES: '/api/public/letters/lookup/messages',
  PUBLIC_LOOKUP_REPLY: '/api/public/letters/lookup/reply',
  PUBLIC_EVENTS: '/api/public/events',

  AUTH_REGISTER: '/api/auth/register',
  AUTH_LOGIN: '/api/auth/login',
  AUTH_ME: '/api/auth/me',
  AUTH_LOGOUT: '/api/auth/logout',

  STUDENT_LETTERS: '/api/student/letters',
  STUDENT_LETTER_DETAIL: '/api/student/letters/:id',
  STUDENT_LETTER_MESSAGES: '/api/student/letters/:id/messages',
  STUDENT_LETTER_REPLIES: '/api/student/letters/:id/replies',
  STUDENT_EVENTS: '/api/student/events',

  STUDENT_DIARY: '/api/student/diary',
  STUDENT_DIARY_DETAIL: '/api/student/diary/:id',
  STUDENT_DIARY_SHARE: '/api/student/diary/:id/share',

  ASSESSMENT_CATALOG: '/api/assessments/catalog',
  ASSESSMENT_SUBMIT: '/api/assessments/submit',
  ASSESSMENT_SHARE: '/api/assessments/share',
  STUDENT_ASSESSMENTS: '/api/student/assessments',

  ADMIN_LETTERS: '/api/admin/letters',
  ADMIN_LETTER_DETAIL: '/api/admin/letters/:id',
  ADMIN_LETTER_MESSAGES: '/api/admin/letters/:id/messages',
  ADMIN_LETTER_CLAIM: '/api/admin/letters/:id/claim',
  ADMIN_LETTER_UNREAD: '/api/admin/letters/:id/unread',
  ADMIN_INBOX_SUMMARY: '/api/admin/inbox-summary',
  ADMIN_STAFF: '/api/admin/staff',
  ADMIN_STATS: '/api/admin/stats',
  ADMIN_USERS: '/api/admin/users',
  ADMIN_USER_ACTIVE: '/api/admin/users/:id/active',
  ADMIN_EVENTS: '/api/admin/events',

  AI_CHAT: '/api/ai/chat',
  AI_STATUS: '/api/ai/status',
  AI_ESCALATE: '/api/ai/escalate'
});

export const LAYOUTS = Object.freeze({
  MAIN: 'layouts/main',
  ADMIN: 'layouts/admin'
});

export const VIEWS = Object.freeze({
  HOME: 'pages/home',
  HANDBOOK: 'pages/handbook',
  LOGIN: 'pages/login',
  ASSESSMENT: 'pages/assessment',
  DIARY: 'pages/diary',
  AI_CHAT: 'pages/ai-chat',
  STUDENT: 'pages/student',
  RELAX: 'pages/relax',
  ADMIN: 'pages/admin'
});

export const SITE_META = Object.freeze({
  BRAND_NAME: 'Ngôi nhà yêu thương',
  FOUNDERS: 'Thầy Thương và Cô Linh',
  QUICK_EXIT_URL: 'https://vi.wikipedia.org/wiki/Trang_Ch%C3%ADnh'
});
