export const DIARY_LIMITS = Object.freeze({
  TITLE_MIN: 1,
  TITLE_MAX: 120,
  BODY_MIN: 5,
  BODY_MAX: 5000,
  GRATITUDE_MAX: 300,
  MAX_STICKERS: 5,
  LIST_LIMIT: 120
});

export const DIARY_PAPER_THEMES = Object.freeze([
  Object.freeze({ id: 'cream', name: 'Giấy kem ấm', icon: '📜' }),
  Object.freeze({ id: 'lined', name: 'Vở kẻ ngang', icon: '📓' }),
  Object.freeze({ id: 'dotgrid', name: 'Sổ chấm Dot-Grid', icon: '📐' }),
  Object.freeze({ id: 'botanical', name: 'Lá xanh dịu mắt', icon: '🌿' }),
  Object.freeze({ id: 'nightsky', name: 'Đêm sao bình yên', icon: '🌙' })
]);

export const DIARY_PAPER_IDS = Object.freeze(DIARY_PAPER_THEMES.map((t) => t.id));

export const DIARY_STICKERS = Object.freeze([
  '🌱', '☀️', '⛅', '🌧️', '🌙', '🌈', '🍵', '🎧', '📚', '🫂', '💌', '✨'
]);

export const DIARY_PROMPTS = Object.freeze([
  'Hôm nay có khoảnh khắc nào nhỏ xíu thôi nhưng làm em thấy dễ chịu hơn một chút không?',
  'Nếu được nói một câu dịu dàng với chính mình lúc 22 giờ tối nay, em sẽ viết gì?',
  'Điều gì làm em tốn nhiều năng lượng nhất hôm nay, và em có thể tạm gác lại phần nào không?',
  'Có ai (hoặc một việc gì) khiến em thầm cảm ơn trong ngày hôm nay?',
  'Nếu cảm xúc hôm nay là một bản nhạc hoặc một kiểu thời tiết, em sẽ đặt tên cho nó là gì?'
]);
