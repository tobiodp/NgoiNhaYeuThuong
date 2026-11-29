export const API_ENDPOINTS = Object.freeze({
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
  STUDENT_EVENTS: '/api/student/events',
  STUDENT_DIARY: '/api/student/diary',
  ASSESSMENT_CATALOG: '/api/assessments/catalog',
  ASSESSMENT_SUBMIT: '/api/assessments/submit',
  ASSESSMENT_SHARE: '/api/assessments/share',
  STUDENT_ASSESSMENTS: '/api/student/assessments',
  ADMIN_LETTERS: '/api/admin/letters',
  ADMIN_INBOX_SUMMARY: '/api/admin/inbox-summary',
  ADMIN_STAFF: '/api/admin/staff',
  ADMIN_STATS: '/api/admin/stats',
  ADMIN_USERS: '/api/admin/users',
  ADMIN_EVENTS: '/api/admin/events',
  AI_CHAT: '/api/ai/chat',
  AI_ESCALATE: '/api/ai/escalate'
});

export const STATUS_LABELS = Object.freeze({
  new: 'Mới',
  reviewing: 'Đang xem xét',
  referred: 'Đã chuyển hỗ trợ',
  closed: 'Đã đóng'
});

export const PRIORITY_LABELS = Object.freeze({
  normal: 'Bình thường',
  urgent: 'Khẩn cấp'
});

export const MOOD_LABELS = Object.freeze({
  calm: '☀️ Khá ổn',
  tired: '⛅ Hơi mệt',
  sad: '🌧️ Buồn',
  overwhelmed: '⛈️ Rất áp lực',
  anxious: '🌪️ Lo âu'
});

export const SUPPORT_NEED_LABELS = Object.freeze({
  listen: 'Chỉ cần lắng nghe',
  advice: 'Muốn nghe lời khuyên',
  direct_help: 'Cần hỗ trợ trực tiếp'
});

export const UI_LABELS = Object.freeze({
  LOADING: 'Đang tải...',
  SENDING: 'Đang gửi...',
  EMPTY_LETTERS: 'Chưa có yêu cầu phù hợp.',
  GENERIC_ERROR: 'Có lỗi xảy ra. Vui lòng thử lại.',
  SAVED: 'Đã lưu thay đổi'
});

export const LOFI_TRACK_IDS = Object.freeze({
  WARM_PIANO: 'warm_piano',
  MUSIC_BOX: 'music_box',
  KALIMBA: 'kalimba',
  ACOUSTIC_CAFE: 'acoustic_cafe'
});

export const BREATH_PHASES = Object.freeze([
  Object.freeze({ text: 'Hít vào (4s)', className: 'is-inhale', duration: 4000 }),
  Object.freeze({ text: 'Giữ hơi (7s)', className: 'is-hold', duration: 7000 }),
  Object.freeze({ text: 'Thở ra (8s)', className: 'is-exhale', duration: 8000 })
]);

export const MOOD_STORAGE_KEY = 'nyt.moodTheme';

export const MOOD_THEMES = Object.freeze({
  calm: Object.freeze({
    label: 'Khá ổn',
    icon: '☀️',
    defaultTrack: LOFI_TRACK_IDS.KALIMBA,
    mouthPath: 'M46 68 Q55 76 64 68',
    quotes: [
      'Chúc em giữ được sự bình yên nhẹ nhàng hôm nay nhé 🌱',
      'Bé Mầm rất vui khi thấy em đang khá ổn! Tự thưởng cho mình một nụ cười nha ☀️',
      'Mỗi ngày bình yên là một món quà nhỏ dịu dàng 💚'
    ]
  }),
  tired: Object.freeze({
    label: 'Hơi mệt',
    icon: '⛅',
    defaultTrack: LOFI_TRACK_IDS.ACOUSTIC_CAFE,
    mouthPath: 'M48 70 Q55 72 62 70',
    quotes: [
      'Mệt rồi thì mình nghỉ một chút nha, không cần vội đâu ☕',
      'Em đã cố gắng rất nhiều rồi. Uống một ngụm nước ấm và thả lỏng vai nào ⛅',
      'Không cần phải hoàn hảo mỗi ngày, chỉ cần em dịu dàng với chính mình 🌿'
    ]
  }),
  sad: Object.freeze({
    label: 'Buồn',
    icon: '🌧️',
    defaultTrack: LOFI_TRACK_IDS.MUSIC_BOX,
    mouthPath: 'M48 72 Q55 68 62 72',
    quotes: [
      'Mưa rồi trời sẽ tạnh, mình ngồi đây nghe em kể nhé 🌧️',
      'Buồn một chút cũng không sao cả, cảm xúc nào của em cũng đáng được tôn trọng 💙',
      'Nếu muốn khóc hay viết ra điều gì đó, Ngôi nhà yêu thương luôn ở đây với em 🫂'
    ]
  }),
  overwhelmed: Object.freeze({
    label: 'Rất áp lực',
    icon: '⛈️',
    defaultTrack: LOFI_TRACK_IDS.WARM_PIANO,
    mouthPath: 'M49 71 L61 71',
    quotes: [
      'Thở chậm một nhịp cùng Bé Mầm nhé, em không một mình đâu 🌙',
      'Màu nền tối dịu mắt này giúp em đỡ chói hơn. Mình làm từng việc nhỏ một thôi nha ✨',
      'Nếu nặng lòng quá, em thử ghé Bạn Lắng Nghe AI hoặc nhắn thầy cô nhé 💌'
    ]
  }),
  anxious: Object.freeze({
    label: 'Lo âu',
    icon: '🌪️',
    defaultTrack: LOFI_TRACK_IDS.WARM_PIANO,
    mouthPath: 'M48 70 Q55 69 62 70',
    quotes: [
      'Mọi chuyện rồi sẽ gỡ từng nút nhỏ một, mình ở đây với em 💜',
      'Thử hít vào 4 giây và thở ra 8 giây ở Góc thư giãn xem nhé 🌬️',
      'Em không cần giải quyết hết mọi thứ ngay trong hôm nay đâu 🌱'
    ]
  })
});

export const ANON_INBOX_STORAGE_KEY = 'nyt.anonLetters';
export const ANON_INBOX_MAX_ITEMS = 20;

export const GUEST_DIARY_STORAGE_KEY = 'nyt.guestDiary';
export const GUEST_ASSESSMENT_STORAGE_KEY = 'nyt.guestAssessments';

export const BG_EFFECTS_STORAGE_KEY = 'nyt.bgEffects';

export const AMBIENT_CANVAS_THEMES = Object.freeze({
  calm: Object.freeze({
    mode: 'leaves_bokeh',
    count: 34,
    colors: ['rgba(78, 178, 130, 0.45)', 'rgba(255, 206, 107, 0.42)', 'rgba(130, 212, 196, 0.40)']
  }),
  tired: Object.freeze({
    mode: 'fireflies',
    count: 32,
    colors: ['rgba(244, 173, 98, 0.58)', 'rgba(255, 214, 148, 0.52)', 'rgba(229, 146, 108, 0.45)']
  }),
  sad: Object.freeze({
    mode: 'rain_ripples',
    count: 68,
    colors: ['rgba(78, 134, 192, 0.36)', 'rgba(128, 176, 224, 0.32)']
  }),
  overwhelmed: Object.freeze({
    mode: 'night_sky',
    count: 58,
    colors: ['rgba(182, 238, 222, 0.72)', 'rgba(164, 198, 255, 0.65)', 'rgba(255, 240, 200, 0.65)']
  }),
  anxious: Object.freeze({
    mode: 'bubbles',
    count: 28,
    colors: ['rgba(148, 126, 214, 0.34)', 'rgba(194, 168, 236, 0.34)', 'rgba(142, 194, 236, 0.30)']
  })
});

export const STAFF_QUICK_REPLIES = Object.freeze([
  Object.freeze({
    title: 'Lắng nghe ấm áp',
    text: 'Thầy/Cô đã đọc những chia sẻ của em. Cảm ơn em đã tin tưởng nói ra điều này — em không đơn độc đâu nhé. Khi nào sẵn sàng, em kể thêm để thầy/cô hiểu em hơn nha.'
  }),
  Object.freeze({
    title: 'Hẹn trao đổi riêng',
    text: 'Thầy/Cô rất trân trọng sự chia sẻ của em. Nếu em thấy thoải mái, mình có thể hẹn trao đổi thêm vào giờ ra chơi hoặc qua kênh liên hệ an toàn mà em chọn nhé.'
  }),
  Object.freeze({
    title: 'Động viên bình tâm',
    text: 'Thầy/Cô hiểu lúc này em đang thấy khá áp lực. Mình không cần giải quyết mọi thứ trong một ngày đâu — em hãy nghỉ ngơi một chút rồi cùng thầy/cô gỡ từng bước nhỏ nhé.'
  })
]);

export const ROLE_LABELS = Object.freeze({
  admin: 'Quản trị viên',
  coordinator: 'Điều phối viên',
  responder: 'Giáo viên / Người hỗ trợ',
  student: 'Học sinh'
});
