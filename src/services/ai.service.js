import { envConfig } from '../config/env.config.js';
import {
  AI_DEFAULTS,
  AI_FEW_SHOT_EXAMPLES,
  AI_PROVIDERS,
  AI_SCENARIO_GUIDES,
  AI_SYSTEM_PROMPT,
  APP_MESSAGES,
  AUDIT_ACTIONS,
  DEFAULT_ESCALATION_CATEGORY,
  EMERGENCY_HOTLINES,
  HTTP_STATUS,
  LETTER_CATEGORIES,
  MOOD_LABELS,
  VALIDATION_LIMITS
} from '../constants/index.js';
import { safetyService } from './safety.service.js';
import { letterService } from './letter.service.js';
import { AppError } from '../middlewares/error.middleware.js';

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-VALIDATION_LIMITS.AI_HISTORY_MAX)
    .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, VALIDATION_LIMITS.AI_MESSAGE_MAX)
    }))
    .filter((item) => item.content.length > 0);
}

function detectScenario(message, mood, crisisDetected) {
  if (crisisDetected) return AI_SCENARIO_GUIDES.crisis_safety;
  const n = safetyService.normalizeText(message);

  if (n.includes('bat nat') || n.includes('co lap') || n.includes('noi xau') || n.includes('tay chay') || n.includes('beu reu') || n.includes('ban')) {
    return AI_SCENARIO_GUIDES.friends_bullying;
  }
  if (n.includes('bo me') || n.includes('cha me') || n.includes('gia dinh') || n.includes('so sanh') || n.includes('mang') || n.includes('cai nhau')) {
    return AI_SCENARIO_GUIDES.family_conflict;
  }
  if (n.includes('thi') || n.includes('diem') || n.includes('hoc') || n.includes('bai tap') || n.includes('on tap') || n.includes('de cuong')) {
    return AI_SCENARIO_GUIDES.study_pressure;
  }
  if (n.includes('mat ngu') || n.includes('kiệt') || n.includes('kiet suc') || n.includes('met') || n.includes('chan nan') || n.includes('vo dung')) {
    return AI_SCENARIO_GUIDES.burnout_sleep;
  }
  if (n.includes('tim dap') || n.includes('hoang') || n.includes('run') || n.includes('lo au') || n.includes('so hai') || mood === 'anxious' || mood === 'overwhelmed') {
    return AI_SCENARIO_GUIDES.anxious_panic;
  }
  if (n.includes('tu ti') || n.includes('ngoai hinh') || n.includes('yeu') || n.includes('thich') || n.includes('co don')) {
    return AI_SCENARIO_GUIDES.self_esteem_love;
  }
  return AI_SCENARIO_GUIDES.burnout_sleep;
}

function buildSystemInstruction({ message, history, mood, crisisDetected }) {
  const scenario = detectScenario(message, mood, crisisDetected);
  const recentAssistantOpenings = history
    .filter((item) => item.role === 'assistant')
    .slice(-3)
    .map((item) => item.content.split(/[.!?\n]/)[0].trim())
    .filter(Boolean);

  const fewShotText = AI_FEW_SHOT_EXAMPLES.map(
    (ex, idx) => `--- VÍ DỤ MẪU ${idx + 1} ---\nHọc sinh: ${ex.user}\nBạn Lắng Nghe:\n${ex.assistant}`
  ).join('\n\n');

  const dynamicLines = [
    '=== NGỮ CẢNH LƯỢT CHAT HIỆN TẠI ===',
    mood && MOOD_LABELS[mood] ? `- Trạng thái cảm xúc học sinh vừa chọn: ${MOOD_LABELS[mood]}` : '- Trạng thái cảm xúc: chưa chọn cụ thể.',
    `- Nhóm tình huống nhận diện được: ${scenario.label}.`,
    `- Trọng tâm giải pháp cần lồng ghép: ${scenario.guide}`,
    recentAssistantOpenings.length
      ? `- CÁC CÂU MỞ ĐẦU ĐÃ DÙNG GẦN ĐÂY (TUYỆT ĐỐI KHÔNG LẶP LẠI CÁCH MỞ ĐẦU NÀY): ${recentAssistantOpenings.map((o) => `"${o}"`).join(' | ')}`
      : '- Đây là lượt mở đầu: vào thẳng nội dung học sinh vừa chia sẻ một cách tự nhiên, không khuôn sáo.'
  ];

  return [
    AI_SYSTEM_PROMPT,
    '',
    '=== PHONG CÁCH TRẢ LỜI MẪU (HỌC THEO GIỌNG ĐIỆU & CẤU TRÚC NÀY) ===',
    fewShotText,
    '',
    dynamicLines.join('\n')
  ].join('\n');
}

const DEMO_TOPIC_BANKS = Object.freeze({
  study: [
    [
      'Khi nhìn đống bài vở và áp lực điểm số chất cao trước mắt, rất tự nhiên là đầu óc em bị "đứng hình" và nản chí. Nhưng cảm giác học không vô không có nghĩa là em kém — thường đó là tín hiệu não đang quá tải.',
      '',
      'Tối nay mình thử gỡ rối bằng 3 bước rất gọn nhé:',
      '• Chọn đúng 1 phần nhỏ nhất: Đóng bớt sách vở khác lại, chỉ giữ đúng 1 chương hoặc 5 bài tập cơ bản để làm trong 25 phút.',
      '• Hẹn giờ 25–5: Học 25 phút rồi bắt buộc đứng dậy 5 phút (uống nước ấm, vươn vai hoặc nghe 1 bản Lo-fi ở Góc Thư giãn /relax).',
      '• Ngủ trước 23h nếu mệt: Thiếu ngủ làm trí nhớ giảm rất mạnh, thà học chắc 2 phần rồi ngủ đủ còn hơn thức trắng mà chữ trôi hết.',
      '',
      'Hiện tại môn nào hoặc phần kiến thức nào đang làm em thấy ngợp nhất để mình chia nhỏ cùng em?'
    ].join('\n'),
    [
      'Nghe kỹ thì nỗi lo lớn nhất lúc này của em là sợ công sức bỏ ra không kịp hoặc không đạt như kỳ vọng. Mình tạm tách riêng "kết quả ngày thi" ra khỏi "việc em làm được trong 1 tiếng tới" nhé.',
      '',
      'Em thử đổi chiến thuật ôn ngay bây giờ:',
      '• Phương pháp "3 gạch đầu dòng": Tự hỏi "Nếu tối nay chỉ nhớ đúng 3 ý cốt lõi của bài này, đó là gì?" rồi viết to ra giấy nháp.',
      '• Đổi từ đọc thầm sang tự giảng lại: Nhìn đề mục rồi thử nói thành tiếng (hoặc viết tóm tắt 4 dòng không nhìn vở) — cách này giúp nhớ lâu gấp đôi.',
      '• Tự thưởng 10 phút xả hơi: Sau 2 chặng học ngắn, cho phép mình nghỉ thật sự mà không tự trách.',
      '',
      'Nếu chia thời gian ôn từ giờ đến lúc ngủ thành 2 chặng ngắn, em muốn ưu tiên giải quyết phần nào trước?'
    ].join('\n'),
    [
      'Thật dễ thấy kiệt sức khi ngày nào cũng chạy đua với bài kiểm tra và nỗi sợ điểm thấp. Dù vậy, giá trị của em không nằm trọn vẹn trong một cột điểm đâu.',
      '',
      'Để bớt rối và lấy lại nhịp kiểm soát, em thử làm ngay:',
      '• Viết danh sách 3 việc theo thứ tự "Làm ngay – Làm sau – Bỏ bớt": Việc gì chưa nộp gấp ngày mai, mạnh dạn dời sang cuối tuần.',
      '• Hạ nhiệt bằng nhịp thở 4–7–8: Trước khi mở vở, hít sâu 4 giây – giữ 7 giây – thở ra 8 giây khoảng 3 lần để não chuyển từ trạng thái hoảng sang tập trung.',
      '• Nếu áp lực kéo dài trên 2 tuần kèm mất ngủ, em có thể làm nhanh bài DASS-21 ở mục Đánh giá hoặc nhắn Thầy/Cô để được điều chỉnh hỗ trợ.',
      '',
      'Em thấy điều gì đang gây áp lực nặng nhất lúc này: lượng bài quá nhiều, sợ làm gia đình thất vọng, hay tự mình đặt chuẩn quá cao?'
    ].join('\n')
  ],

  friends: [
    [
      'Những hiểu lầm hay sự xa cách từ bạn bè ở trường luôn khiến lòng mình nặng trĩu cả ngày, vì lớp học là nơi mình phải đối mặt mỗi sáng.',
      '',
      'Em thử áp dụng từng bước tùy theo tình huống của mình nhé:',
      '• Nếu là hiểu lầm giữa bạn thân: Đợi cả hai nguôi giận rồi nhắn ngắn gọn theo mẫu "Khi chuyện đó xảy ra, mình thấy buồn vì... Mình trân trọng tình bạn này nên muốn nghe suy nghĩ của cậu."',
      '• Nếu bị nhóm bạn nói xấu hoặc cô lập: Hãy lưu lại bằng chứng (ảnh chụp tin nhắn, thời gian), không tranh cãi tay đôi trong nhóm chat để tránh bị cắt ghép lời nói.',
      '• Tìm 1 điểm tựa an toàn: Ở gần bạn đáng tin hoặc thầy cô vào giờ ra chơi; nếu chuyện kéo dài, hãy bấm "Chuyển cho Thầy/Cô" để Thầy Thương/Cô Linh hỗ trợ kín đáo.',
      '',
      'Chuyện giữa em và các bạn hiện đang nghiêng về hiểu lầm có thể nói chuyện lại, hay có dấu hiệu cố ý bắt nạt/cô lập?'
    ].join('\n'),
    [
      'Phải giữ vẻ bình thường trên lớp trong khi bên trong đang rất tủi thân vì chuyện bạn bè thực sự tốn rất nhiều sức lực. Em hoàn toàn có quyền thấy buồn khi đối xử tử tế mà nhận lại sự lạnh nhạt.',
      '',
      'Lúc này em có thể bảo vệ cảm xúc của mình bằng 3 cách thực tế:',
      '• Tạm lùi 1 bước để quan sát: Không ép mình phải làm hài lòng tất cả mọi người hay xin lỗi cho những chuyện không phải lỗi của em.',
      '• Giữ kết nối ngoài vòng tròn đó: Dành thời gian nói chuyện với một người bạn khác lớp, anh chị em trong nhà, hoặc viết hết nỗi lòng vào trang Nhật ký.',
      '• Thiết lập ranh giới nếu bị trêu chọc quá mức: Nói thẳng ngắn gọn "Mình không thấy chuyện này vui, dừng lại nhé" và báo ngay cho giáo viên chủ nhiệm nếu họ tiếp tục.',
      '',
      'Khi chuyện đó xảy ra trên lớp hoặc trên mạng, điều gì làm em thấy khó xử nhất?'
    ].join('\n'),
    [
      'Cảm giác lạc lõng ngay giữa lớp học rất dễ khiến mình nghi ngờ chính bản thân ("hay tại mình kỳ quặc?"). Mình khẳng định với em: bị đối xử không công bằng KHÔNG phải lỗi của em.',
      '',
      'Em thử chọn ngay 1 trong 3 hướng sau cho nhẹ đầu hơn:',
      '• Hạn chế đọc đi đọc lại tin nhắn tiêu cực: Nếu nhóm chat làm em đau lòng, hãy tắt thông báo (mute) ít nhất đến sáng mai để ngủ yên.',
      '• Kiểm tra an toàn: Nếu có đe dọa thể chất, bêu rếu công khai hoặc ép buộc, tuyệt đối không giữ một mình — hãy nói ngay với cha mẹ hoặc gửi thư cho Thầy/Cô trên web này.',
      '• Ghé Góc Thư giãn /relax: Dành 3 phút xả hết câu chữ giận/buồn vào Hộp xả stress tự hủy cho nhẹ lòng trước khi nghĩ bước tiếp theo.',
      '',
      'Em có muốn kể rõ hơn chuyện gần nhất xảy ra với các bạn không, để mình cùng em chọn cách phản ứng an toàn nhất?'
    ].join('\n')
  ],

  family: [
    [
      'Không tìm được tiếng nói chung với bố mẹ hoặc luôn bị đặt lên bàn cân so sánh rất dễ làm em thấy cô đơn ngay trong chính ngôi nhà của mình.',
      '',
      'Để cuộc nói chuyện ở nhà bớt thành một cuộc tranh cãi, em thử đổi cách mở lời:',
      '• Tránh giải thích lúc cả nhà đang căng: Khi bố mẹ đang nóng, mọi lời giải thích đều dễ bị hiểu nhầm là "cãi". Hãy hít sâu, đợi đến lúc không khí dịu xuống.',
      '• Dùng mẫu câu bắt đầu bằng cảm xúc của em: "Bố mẹ ơi, con biết bố mẹ lo cho tương lai của con, nhưng lúc bị so sánh con thấy áp lực và tủi thân lắm. Bố mẹ nghe con chia sẻ 5 phút nha."',
      '• Viết ra thư ngắn nếu khó nói trực tiếp: Nhiều bạn học sinh viết 5–6 dòng chân thành vào mục Nhật ký rồi chép ra giấy đặt trên bàn giúp bố mẹ bình tĩnh đọc hết.',
      '',
      'Nếu chỉ được chọn 1 điều em mong bố mẹ hiểu nhất về áp lực em đang chịu, điều đó là gì?'
    ].join('\n'),
    [
      'Cảm giác nỗ lực của mình chưa được ghi nhận ở nhà thực sự rất mệt mỏi, nhất là khi em vốn đã cố gắng hết sức ở trường.',
      '',
      'Trong lúc chờ thay đổi cách giao tiếp với gia đình, em hãy tự chăm sóc vùng an toàn của mình trước:',
      '• Không ôm trọn mọi lời nặng nề vào lòng: Đôi khi người lớn mang sẵn áp lực công việc/lo toan nên cách nói bị gắt — điều đó không đồng nghĩa em kém cỏi.',
      '• Tìm 1 "người lớn trung gian" đáng tin: Nếu nói trực tiếp với bố mẹ quá khó, em có thể nhờ cô giáo chủ nhiệm, anh/chị lớn hoặc Thầy Thương / Cô Linh góp ý giúp gia đình.',
      '• Bảo vệ an toàn bản thân: Nếu mâu thuẫn dẫn tới bạo hành thể chất hoặc đe dọa tinh thần nghiêm trọng, hãy nhớ gọi ngay 111 hoặc báo người lớn tin cậy.',
      '',
      'Thường thì chuyện bất đồng ở nhà hay nổ ra quanh vấn đề điểm số, giờ giấc sinh hoạt, hay chuyện chọn bạn/chọn ngành của em?'
    ].join('\n'),
    [
      'Mỗi thế hệ có cách thể hiện sự quan tâm khác nhau, nhưng cách so sánh hay áp đặt vẫn để lại vết xước thật sự cho người nghe. Em rất dũng cảm khi vẫn muốn tìm cách hòa giải thay vì đóng sầm cửa lòng lại.',
      '',
      'Em thử 2 mẹo nhỏ nhưng rất hiệu quả với phụ huynh:',
      '• Đề xuất phương án cụ thể thay vì chỉ nói "con mệt": Ví dụ: "Tối nay con học từ 19h30 đến 21h30, sau đó con xin nghỉ 30 phút cho đỡ đau đầu rồi ngủ sớm nhé."',
      '• Chia sẻ một thành công nhỏ hoặc khó khăn thật ở lớp để bố mẹ thấy bức tranh thực tế thay vì chỉ nhìn tờ điểm.',
      '• Khi thấy ngộp quá, hãy bật nhạc Lo-fi nhẹ ở /relax và viết nhật ký riêng tư để giữ bình tĩnh cho bản thân.',
      '',
      'Lần gần nhất nói chuyện với bố mẹ, câu nói nào làm em buồn hoặc tổn thương nhất?'
    ].join('\n')
  ],

  panic: [
    [
      'Khi tim đập nhanh, tay run hoặc đầu quay cuồng lo âu, đó là lúc cơ thể em đang bật nhầm "chế độ báo động" dù không có nguy hiểm thật trước mắt. Mình làm dịu cơ thể trước nhé, đừng ép não suy nghĩ vội.',
      '',
      'Em làm cùng mình ngay trong 60 giây này:',
      '• Kỹ thuật 5–4–3–2–1 kéo tâm trí về hiện tại: Nhìn quanh và gọi tên thầm 5 vật em thấy → chạm vào 4 bề mặt (mặt bàn, áo...) → nghe 3 âm thanh → ngửi 2 mùi → hít sâu 1 hơi.',
      '• Thở 4–7–8 (hoặc mở trang /relax): Hít vào bằng mũi 4 giây, giữ nhẹ 7 giây, thở ra thật chậm bằng miệng 8 giây — lặp lại 4 vòng sẽ làm nhịp tim hạ xuống rõ rệt.',
      '• Khoanh vùng lo lắng: Viết ra 1 việc kiểm soát được ngay lúc này; mọi giả thiết "nhỡ đâu..." ngày mai hãy tạm đóng lại trong sổ Nhật ký.',
      '',
      'Ngay lúc đọc dòng này, nhịp thở của em đã dịu xuống được chút nào chưa? Điều gì đang kích hoạt cơn lo âu hôm nay?'
    ].join('\n'),
    [
      'Cảm giác bồn chồn không yên hoặc sợ hãi mơ hồ trước giờ kiểm tra, trước đám đông rất vắt kiệt sức lực — nhất là khi người xung quanh không nhìn thấy cuộc chiến bên trong của em.',
      '',
      'Em thử áp dụng 3 giải pháp thực tế sau cho chuỗi ngày sắp tới:',
      '• Cắt bớt chất kích thích & màn hình đêm: Giảm trà đặc, cà phê, nước tăng lực buổi chiều và đặt điện thoại xa giường ngủ 30 phút trước khi ngủ.',
      '• Dành 10 phút "giờ lo âu cố định": Bất cứ lúc nào suy nghĩ lo âu ập tới trong ngày, tự nhủ "19h tối nay mình sẽ giải quyết nó" rồi ghi nhanh vào Nhật ký để đầu óc rảnh làm việc khác.',
      '• Đo lại mức lo âu bằng thang GAD-7 (2 phút) ở trang Đánh giá để theo dõi xem mức độ lo lắng của em đang ở ngưỡng nào.',
      '',
      'Cơn lo âu này thường ập đến vào lúc nào nhất (trước khi ngủ, sáng đến trường, hay trước giờ kiểm tra)?'
    ].join('\n')
  ],

  burnout: [
    [
      'Trạng thái rã rời, mất ngủ hoặc thấy mọi thứ xung quanh nhạt nhòa là dấu hiệu "pin tinh thần" của em đã xuống rất thấp. Lúc này điều em cần KHÔNG phải là tự ép mình cố gắng hơn, mà là dừng lại nạp lại pin một cách tử tế.',
      '',
      'Hôm nay em chỉ cần ưu tiên 3 việc thật nhẹ sau:',
      '• Chăm lại cơ thể từ những điều nhỏ nhất: Uống một cốc nước ấm, ăn một bữa nhẹ đủ chất và cho phép bản thân ngủ sớm hơn thường lệ.',
      '• Giảm bớt tiếng ồn trong đầu: Dành 5 phút viết tự do vào trang Nhật ký (không cần hay, viết hết những gì làm em mệt) hoặc nghe tiếng mưa ở /relax.',
      '• Kiểm tra lại sức khỏe tinh thần: Nếu tình trạng chán nản, mất ngủ, mất hứng thú kéo dài trên 2 tuần, em hãy làm thử bài tự sàng lọc PHQ-9 hoặc DASS-21 ở mục Đánh giá.',
      '',
      'Tình trạng mệt mỏi, khó ngủ này của em đã kéo dài khoảng bao lâu rồi?'
    ].join('\n'),
    [
      'Rất nhiều học sinh khi mệt kéo dài hay tự trách mình "lười biếng", nhưng thực ra kiệt sức cảm xúc hoàn toàn khác với lười biếng. Em đã gồng mình quá lâu mà chưa được nghỉ đúng nghĩa.',
      '',
      'Thay vì đặt mục tiêu lớn, tuần này em thử làm 3 bước phục hồi nhỏ:',
      '• Chỉ giữ 1 thói quen neo trong ngày (ví dụ đi bộ 10 phút chiều hoặc hít thở 4–7–8 trước khi ngủ).',
      '• Chia sẻ gánh nặng: Đừng giữ hết một mình — chọn 1 người lớn tin cậy hoặc bấm "Chuyển cho Thầy/Cô" để Thầy Thương / Cô Linh lắng nghe và hỗ trợ giảm tải áp lực học tập nếu cần.',
      '• Ghi nhận 1 điều nhỏ em làm được hôm nay (kể cả chỉ là tắm nước ấm hay hoàn thành 1 bài tập ngắn).',
      '',
      'Trong các khía cạnh: giấc ngủ, ăn uống, việc học hay các mối quan hệ — chỗ nào đang làm em kiệt sức nhất?'
    ].join('\n'),
    [
      'Khi thấy lòng trống rỗng hoặc tự ti về bản thân, em rất dễ thu mình lại và nghĩ rằng chẳng ai hiểu được. Thực tế là cảm xúc tiêu cực thường làm mình nhìn mọi thứ tối hơn sự thật rất nhiều.',
      '',
      'Hãy thử làm mới lại không gian bên trong ngay bây giờ:',
      '• Đổi nhịp ngay lập tức: Tạm rời bàn học/giường, rửa mặt bằng nước mát và mở một bản nhạc Lo-fi dịu nhẹ ở Góc Thư giãn.',
      '• Tự hỏi một câu thực tế: "Nếu người bạn thân nhất của mình đang trải qua đúng chuyện này, mình sẽ khuyên bạn ấy điều gì?" — hãy dành đúng sự dịu dàng đó cho chính em.',
      '• Kết nối thật khi cần: Nếu thấy bản thân chìm xuống quá sâu, đừng ngần ngại nhắn Thầy/Cô ở Hộp thư hoặc tự kiểm tra nhanh ở trang Đánh giá để biết mình cần mức hỗ trợ nào.',
      '',
      'Hôm nay có khoảnh khắc nào dù nhỏ thôi khiến em cảm thấy đỡ nặng nề hơn một chút không?'
    ].join('\n')
  ]
});

function pickDemoBank(message, mood) {
  const n = safetyService.normalizeText(message);
  if (n.includes('bat nat') || n.includes('co lap') || n.includes('noi xau') || n.includes('tay chay') || n.includes('ban')) {
    return DEMO_TOPIC_BANKS.friends;
  }
  if (n.includes('bo me') || n.includes('cha me') || n.includes('gia dinh') || n.includes('so sanh')) {
    return DEMO_TOPIC_BANKS.family;
  }
  if (n.includes('hoc') || n.includes('thi') || n.includes('diem') || n.includes('on tap') || n.includes('ap luc')) {
    return DEMO_TOPIC_BANKS.study;
  }
  if (n.includes('tim dap') || n.includes('hoang') || n.includes('lo au') || n.includes('so hai') || mood === 'anxious') {
    return DEMO_TOPIC_BANKS.panic;
  }
  return DEMO_TOPIC_BANKS.burnout;
}

function buildDemoReply(message, mood, crisisDetected, history = []) {
  if (crisisDetected) {
    return [
      'Mình nghe thấy em đang trải qua nỗi đau và sự ngột ngạt rất lớn lúc này. Điều quan trọng nhất ngay bây giờ là sự an toàn của em — em hoàn toàn không phải chịu đựng một mình.',
      APP_MESSAGES.AI_CRISIS_APPENDIX,
      '• Hãy đi ra gần phòng khách/người thân, gọi cho một người lớn em tin tưởng hoặc bấm nút "Chuyển cho Thầy/Cô" ngay phía trên để Thầy Thương & Cô Linh ưu tiên hỗ trợ em ngay.'
    ].join('\n\n');
  }

  const bank = pickDemoBank(message, mood);
  const assistantTurns = history.filter((item) => item.role === 'assistant').length;
  const previousReplies = new Set(
    history.filter((item) => item.role === 'assistant').map((item) => item.content.trim())
  );

  for (let offset = 0; offset < bank.length; offset += 1) {
    const candidate = bank[(assistantTurns + offset) % bank.length];
    if (!previousReplies.has(candidate)) {
      return candidate;
    }
  }
  return bank[assistantTurns % bank.length];
}

export function resolveGeminiEndpoint({ model = '', baseUrl = '' } = {}) {
  const trimmedBase = String(baseUrl).trim();
  const resolvedBase = trimmedBase || AI_DEFAULTS.GEMINI_BASE_URL;
  const resolvedModel = String(model).trim() || AI_DEFAULTS.GEMINI_MODEL;
  return `${resolvedBase.replace(/\/$/, '')}/models/${encodeURIComponent(resolvedModel)}:generateContent`;
}

async function callGemini({ message, history, mood, crisisDetected }) {
  const candidateModels = Array.from(new Set([
    envConfig.ai.model || AI_DEFAULTS.GEMINI_MODEL,
    ...AI_DEFAULTS.GEMINI_FALLBACK_MODELS
  ]));

  const systemInstructionText = buildSystemInstruction({ message, history, mood, crisisDetected });

  const contents = [
    ...history.map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  const requestBody = JSON.stringify({
    systemInstruction: { parts: [{ text: systemInstructionText }] },
    contents,
    generationConfig: {
      temperature: AI_DEFAULTS.TEMPERATURE,
      topP: AI_DEFAULTS.TOP_P,
      maxOutputTokens: AI_DEFAULTS.MAX_TOKENS
    }
  });

  let lastError = null;

  for (const modelName of candidateModels) {
    const endpoint = resolveGeminiEndpoint({
      model: modelName,
      baseUrl: envConfig.ai.baseUrl
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AI_DEFAULTS.TIMEOUT_MS);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': envConfig.ai.apiKey
        },
        body: requestBody,
        signal: controller.signal
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        const errDetail = errBody?.error?.message ? ` - ${errBody.error.message}` : '';
        const err = new Error(`Gemini API HTTP ${response.status}${errDetail}`);
        if (AI_DEFAULTS.GEMINI_RETRYABLE_STATUSES.includes(response.status)) {
          console.warn(`Gemini model ${modelName} returned HTTP ${response.status}, trying next fallback...`);
          lastError = err;
          continue;
        }
        throw err;
      }

      const payload = await response.json();
      const text = payload?.candidates?.[0]?.content?.parts
        ?.filter((part) => !part.thought && typeof part.text === 'string')
        .map((part) => part.text)
        .join('')
        .trim();

      if (!text) {
        lastError = new Error(`Empty Gemini response from ${modelName}`);
        continue;
      }
      return text;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error('All Gemini fallback models failed');
}

async function callOpenAI({ message, history, mood, crisisDetected }) {
  const baseUrl = envConfig.ai.baseUrl || AI_DEFAULTS.OPENAI_BASE_URL;
  const model = envConfig.ai.model || AI_DEFAULTS.OPENAI_MODEL;
  const endpoint = `${baseUrl.replace(/\/$/, '')}/chat/completions`;

  const systemInstructionText = buildSystemInstruction({ message, history, mood, crisisDetected });

  const messages = [
    { role: 'system', content: systemInstructionText },
    ...history.map((item) => ({ role: item.role, content: item.content })),
    { role: 'user', content: message }
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_DEFAULTS.TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${envConfig.ai.apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: AI_DEFAULTS.TEMPERATURE,
        top_p: AI_DEFAULTS.TOP_P,
        presence_penalty: AI_DEFAULTS.PRESENCE_PENALTY,
        frequency_penalty: AI_DEFAULTS.FREQUENCY_PENALTY,
        max_tokens: AI_DEFAULTS.MAX_TOKENS
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`OpenAI API HTTP ${response.status}`);
    }
    const payload = await response.json();
    const text = payload?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error('Empty OpenAI response');
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export const aiService = {
  resolveGeminiEndpoint,
  getStatus() {
    const hasKey = Boolean(envConfig.ai.apiKey);
    const activeMode = hasKey && envConfig.ai.provider !== AI_PROVIDERS.DEMO
      ? envConfig.ai.provider
      : AI_PROVIDERS.DEMO;

    return {
      provider: activeMode,
      isDemoMode: activeMode === AI_PROVIDERS.DEMO,
      model: activeMode === AI_PROVIDERS.DEMO ? 'listening-coach-v2' : envConfig.ai.model
    };
  },

  async chat({ message, history, mood }) {
    if (typeof message !== 'string') {
      throw new AppError(APP_MESSAGES.AI_MESSAGE_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    const cleanMessage = message.trim();
    if (cleanMessage.length < VALIDATION_LIMITS.AI_MESSAGE_MIN || cleanMessage.length > VALIDATION_LIMITS.AI_MESSAGE_MAX) {
      throw new AppError(APP_MESSAGES.AI_MESSAGE_INVALID, HTTP_STATUS.BAD_REQUEST);
    }

    const cleanHistory = sanitizeHistory(history);
    const fullTextToAnalyze = [...cleanHistory.map((h) => h.content), cleanMessage].join('\n');
    const crisisAnalysis = safetyService.analyzeCrisisRisk(fullTextToAnalyze);

    const status = this.getStatus();
    let reply = '';
    let usedFallback = false;

    if (status.provider === AI_PROVIDERS.GEMINI) {
      try {
        reply = await callGemini({
          message: cleanMessage,
          history: cleanHistory,
          mood,
          crisisDetected: crisisAnalysis.isCrisis
        });
      } catch (err) {
        console.error('Gemini call failed:', err.message);
        usedFallback = true;
      }
    } else if (status.provider === AI_PROVIDERS.OPENAI) {
      try {
        reply = await callOpenAI({
          message: cleanMessage,
          history: cleanHistory,
          mood,
          crisisDetected: crisisAnalysis.isCrisis
        });
      } catch (err) {
        console.error('OpenAI call failed:', err.message);
        usedFallback = true;
      }
    }

    if (!reply) {
      reply = buildDemoReply(cleanMessage, mood, crisisAnalysis.isCrisis, cleanHistory);
      if (usedFallback) {
        reply = `${reply}\n\n(Lưu ý: Kết nối AI trực tuyến tạm gián đoạn nên hệ thống dùng phản hồi dự phòng. ${APP_MESSAGES.AI_PROVIDER_UNAVAILABLE})`;
      }
    } else if (crisisAnalysis.isCrisis && !reply.includes('111')) {
      reply = `${reply}\n\n${APP_MESSAGES.AI_CRISIS_APPENDIX}`;
    }

    return {
      reply,
      provider: usedFallback ? AI_PROVIDERS.DEMO : status.provider,
      isDemoMode: status.isDemoMode || usedFallback,
      crisisDetected: crisisAnalysis.isCrisis,
      hotlines: crisisAnalysis.isCrisis ? EMERGENCY_HOTLINES : []
    };
  },

  async escalateChatToMailbox({ history, note, category, preferredContact, mood, isAnonymous, currentUser }) {
    const cleanHistory = sanitizeHistory(history);
    const cleanNote = typeof note === 'string' ? note.trim() : '';

    if (!cleanHistory.length && cleanNote.length < VALIDATION_LIMITS.LETTER_MIN) {
      throw new AppError(APP_MESSAGES.AI_HISTORY_EMPTY, HTTP_STATUS.BAD_REQUEST);
    }

    const lines = [];
    if (cleanNote) {
      lines.push(`[Lời nhắn gửi Thầy/Cô]: ${cleanNote}`);
    }
    if (cleanHistory.length) {
      lines.push('[Tóm tắt đoạn tâm sự với Bạn Lắng Nghe AI]:');
      for (const item of cleanHistory) {
        const speaker = item.role === 'user' ? 'Học sinh' : 'Bạn Lắng Nghe AI';
        lines.push(`- ${speaker}: ${item.content}`);
      }
    }

    const combinedMessage = lines.join('\n').slice(0, VALIDATION_LIMITS.LETTER_MAX);
    const selectedCategory = LETTER_CATEGORIES.includes(category) ? category : DEFAULT_ESCALATION_CATEGORY;

    return letterService.createLetter({
      category: selectedCategory,
      message: combinedMessage,
      preferredContact,
      mood,
      supportNeed: 'direct_help',
      isAnonymous,
      currentUser,
      auditAction: AUDIT_ACTIONS.AI_ESCALATED
    });
  }
};
