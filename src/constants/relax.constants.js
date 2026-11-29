export const LOFI_TRACK_IDS = Object.freeze({
  WARM_PIANO: 'warm_piano',
  MUSIC_BOX: 'music_box',
  KALIMBA: 'kalimba',
  ACOUSTIC_CAFE: 'acoustic_cafe'
});

export const LOFI_TRACKS = Object.freeze([
  Object.freeze({
    id: LOFI_TRACK_IDS.WARM_PIANO,
    icon: '🎹',
    title: 'Piano chiều muộn',
    subtitle: 'Hợp âm piano điện trầm ấm kết hợp giai điệu chậm nhẹ'
  }),
  Object.freeze({
    id: LOFI_TRACK_IDS.MUSIC_BOX,
    icon: '🎼',
    title: 'Hộp nhạc Ghibli',
    subtitle: 'Tiếng hộp nhạc trong trẻo, ngân nhẹ từng nốt dịu lòng'
  }),
  Object.freeze({
    id: LOFI_TRACK_IDS.KALIMBA,
    icon: '🪵',
    title: 'Đàn Kalimba mộc mạc',
    subtitle: 'Tiếng đàn ngón tay gỗ gảy rải đều, ấm áp gần gũi'
  }),
  Object.freeze({
    id: LOFI_TRACK_IDS.ACOUSTIC_CAFE,
    icon: '☕',
    title: 'Quán Café Acoustic',
    subtitle: 'Hợp âm Rhodes & Guitar nhẹ, nhịp mềm ngồi viết nhật ký'
  })
]);

export const SLEEP_TIMER_OPTIONS = Object.freeze([
  Object.freeze({ minutes: 0, label: 'Phát liên tục' }),
  Object.freeze({ minutes: 10, label: 'Tự tắt sau 10 phút' }),
  Object.freeze({ minutes: 20, label: 'Tự tắt sau 20 phút' }),
  Object.freeze({ minutes: 30, label: 'Tự tắt sau 30 phút' })
]);

export const PODCAST_CHANNEL = Object.freeze({
  name: 'Hêu Podcast',
  handle: '@heu.56mm',
  url: 'https://www.youtube.com/@heu.56mm'
});

export const PODCAST_EPISODES = Object.freeze([
  Object.freeze({
    videoId: 'zDQ4f3gKqyQ',
    title: 'Sống một cuộc đời bình thường',
    tag: 'Bình yên',
    subtitle: 'Học cách dịu dàng với những ngày giản dị không cần quá hoàn hảo'
  }),
  Object.freeze({
    videoId: 'Tf0pXifN-SY',
    title: 'Ai cũng muốn được thấu hiểu',
    tag: 'Cảm xúc',
    subtitle: 'Khi em thấy khó mở lòng và mong có một người thật sự lắng nghe'
  }),
  Object.freeze({
    videoId: '9YFPwprkTzw',
    title: 'Nỗ lực đáng giá bao nhiêu?',
    tag: 'Áp lực',
    subtitle: 'Lắng lại một nhịp khi thấy mệt vì cố gắng mãi mà chưa thấy kết quả'
  }),
  Object.freeze({
    videoId: '2P8_e0bnyiI',
    title: 'Những ước mơ còn dang dở',
    tag: 'Ước mơ',
    subtitle: 'Chậm lại để không tự trách bản thân vì những điều chưa kịp hoàn thành'
  }),
  Object.freeze({
    videoId: 'pczGiz9aQyM',
    title: 'Lớn lên và cô đơn',
    tag: 'Trưởng thành',
    subtitle: 'Trò chuyện nhẹ nhàng về cảm giác lạc lõng trên hành trình lớn lên'
  }),
  Object.freeze({
    videoId: 'Fe9mf1e88Uk',
    title: 'Ngày ta thôi tò mò về nỗi buồn của nhau',
    tag: 'Chữa lành',
    subtitle: 'Học cách tôn trọng khoảng lặng của người khác và của chính mình'
  }),
  Object.freeze({
    videoId: 'pDElRWeMPRM',
    title: 'Nỗ lực thầm lặng',
    tag: 'Kiên trì',
    subtitle: 'Dành cho những ngày em lặng lẽ bước tiếp dù chẳng ai nhìn thấy'
  }),
  Object.freeze({
    videoId: 'KdPzxtTuMRQ',
    title: 'Mạng xã hội và những ảo tưởng về tình yêu hoàn hảo',
    tag: 'Tình cảm',
    subtitle: 'Nhìn lại các mối quan hệ một cách tỉnh táo và lành mạnh hơn'
  })
]);
