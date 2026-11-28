export const LETTER_CATEGORIES = Object.freeze([
  'Áp lực học tập',
  'Tình bạn',
  'Bắt nạt học đường',
  'Gia đình',
  'Cảm xúc cá nhân',
  'Khác'
]);

export const DEFAULT_ESCALATION_CATEGORY = 'Cảm xúc cá nhân';

export const LETTER_STATUSES = Object.freeze({
  NEW: 'new',
  REVIEWING: 'reviewing',
  REFERRED: 'referred',
  CLOSED: 'closed'
});

export const LETTER_STATUS_VALUES = Object.freeze(Object.values(LETTER_STATUSES));

export const LETTER_STATUS_LABELS = Object.freeze({
  [LETTER_STATUSES.NEW]: 'Mới',
  [LETTER_STATUSES.REVIEWING]: 'Đang xem xét',
  [LETTER_STATUSES.REFERRED]: 'Đã chuyển hỗ trợ',
  [LETTER_STATUSES.CLOSED]: 'Đã đóng'
});

export const LETTER_PRIORITIES = Object.freeze({
  NORMAL: 'normal',
  URGENT: 'urgent'
});

export const LETTER_PRIORITY_VALUES = Object.freeze(Object.values(LETTER_PRIORITIES));

export const LETTER_PRIORITY_LABELS = Object.freeze({
  [LETTER_PRIORITIES.NORMAL]: 'Bình thường',
  [LETTER_PRIORITIES.URGENT]: 'Khẩn cấp'
});

export const MOOD_OPTIONS = Object.freeze([
  Object.freeze({ value: 'calm', icon: '☀️', label: 'Khá ổn', themeName: 'Nắng ấm dịu nhẹ', quote: 'Chúc em giữ được sự bình yên nhẹ nhàng hôm nay nhé 🌱' }),
  Object.freeze({ value: 'tired', icon: '⛅', label: 'Hơi mệt', themeName: 'Chiều ấm nghỉ ngơi', quote: 'Mệt rồi thì mình nghỉ một chút nha, không cần vội đâu ☕' }),
  Object.freeze({ value: 'sad', icon: '🌧️', label: 'Buồn', themeName: 'Mưa dịu êm', quote: 'Mưa rồi trời sẽ tạnh, mình ngồi đây nghe em kể nhé 🌧️' }),
  Object.freeze({ value: 'overwhelmed', icon: '⛈️', label: 'Rất áp lực', themeName: 'Đêm yên dịu mắt', quote: 'Thở chậm một nhịp cùng Bé Mầm nhé, em không một mình đâu 🌙' }),
  Object.freeze({ value: 'anxious', icon: '🌪️', label: 'Lo âu', themeName: 'Sương tím bình tâm', quote: 'Mọi chuyện rồi sẽ gỡ từng nút nhỏ một, mình ở đây với em 💜' })
]);

export const MOOD_VALUES = Object.freeze(MOOD_OPTIONS.map((m) => m.value));

export const MOOD_LABELS = Object.freeze(
  MOOD_OPTIONS.reduce((acc, item) => {
    acc[item.value] = `${item.icon} ${item.label}`;
    return acc;
  }, {})
);

export const SUPPORT_NEEDS = Object.freeze([
  Object.freeze({ value: 'listen', label: 'Chỉ cần có người lắng nghe, chưa cần khuyên' }),
  Object.freeze({ value: 'advice', label: 'Em muốn nghe lời khuyên / góc nhìn khác' }),
  Object.freeze({ value: 'direct_help', label: 'Em cần thầy cô hỗ trợ trực tiếp' })
]);

export const SUPPORT_NEED_VALUES = Object.freeze(SUPPORT_NEEDS.map((s) => s.value));

export const SUPPORT_NEED_LABELS = Object.freeze(
  SUPPORT_NEEDS.reduce((acc, item) => {
    acc[item.value] = item.label;
    return acc;
  }, {})
);

export const MESSAGE_SENDER_TYPES = Object.freeze({
  STUDENT: 'student',
  STAFF: 'staff'
});

export const MESSAGE_SENDER_VALUES = Object.freeze(Object.values(MESSAGE_SENDER_TYPES));

export const ADMIN_FOLDERS = Object.freeze([
  Object.freeze({ id: 'all', icon: '📥', label: 'Hộp thư đến' }),
  Object.freeze({ id: 'unread', icon: '🔵', label: 'Chưa đọc / Tin mới' }),
  Object.freeze({ id: 'urgent', icon: '🚨', label: 'Khẩn cấp' }),
  Object.freeze({ id: 'unassigned', icon: '✋', label: 'Chưa ai nhận' }),
  Object.freeze({ id: 'mine', icon: '👤', label: 'Của tôi' }),
  Object.freeze({ id: 'reviewing', icon: '⏳', label: 'Đang xử lý' }),
  Object.freeze({ id: 'closed', icon: '✅', label: 'Đã đóng' })
]);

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
