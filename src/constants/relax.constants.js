export const LOFI_TRACK_IDS = Object.freeze({
  LOFI_RAIN: 'lofi_rain',
  LOFI_CAFE: 'lofi_cafe',
  RAIN_WINDOW: 'rain_window',
  OCEAN_CALM: 'ocean_calm'
});

export const LOFI_TRACKS = Object.freeze([
  Object.freeze({
    id: LOFI_TRACK_IDS.LOFI_RAIN,
    icon: '🌧️',
    title: 'Đêm mưa Lo-fi',
    subtitle: 'Hợp âm piano ấm áp & nhịp chậm dễ chịu'
  }),
  Object.freeze({
    id: LOFI_TRACK_IDS.LOFI_CAFE,
    icon: '☕',
    title: 'Góc học bài yên tĩnh',
    subtitle: 'Giai điệu Rhodes nhẹ nhàng & tiếng đĩa than'
  }),
  Object.freeze({
    id: LOFI_TRACK_IDS.RAIN_WINDOW,
    icon: '🪟',
    title: 'Tiếng mưa bên cửa sổ',
    subtitle: 'Âm thanh mưa rơi đều giúp dịu đầu óc'
  }),
  Object.freeze({
    id: LOFI_TRACK_IDS.OCEAN_CALM,
    icon: '🌊',
    title: 'Sóng biển ban mai',
    subtitle: 'Nhịp sóng rì rào thư giãn sâu'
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
