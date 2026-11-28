const STANDARD_FREQUENCY_OPTIONS = Object.freeze([
  Object.freeze({ value: 0, label: 'Không lúc nào' }),
  Object.freeze({ value: 1, label: 'Vài ngày' }),
  Object.freeze({ value: 2, label: 'Hơn nửa số ngày' }),
  Object.freeze({ value: 3, label: 'Gần như mỗi ngày' })
]);

const DASS_FREQUENCY_OPTIONS = Object.freeze([
  Object.freeze({ value: 0, label: 'Không đúng với em chút nào' }),
  Object.freeze({ value: 1, label: 'Đúng với em phần nào / thỉnh thoảng' }),
  Object.freeze({ value: 2, label: 'Đúng với em phần nhiều / thường xuyên' }),
  Object.freeze({ value: 3, label: 'Hoàn toàn đúng / hầu như lúc nào cũng vậy' })
]);

export const ASSESSMENT_MEDICAL_DISCLAIMER =
  'Kết quả chỉ mang tính chất tham khảo và tự theo dõi sức khỏe tinh thần trong 1–2 tuần gần đây. Công cụ này KHÔNG dùng để chẩn đoán bệnh lý y khoa và không thay thế đánh giá của bác sĩ hoặc chuyên gia tâm lý.';

export const ASSESSMENT_TOOLS = Object.freeze({
  phq9: Object.freeze({
    id: 'phq9',
    code: 'PHQ-9',
    title: 'Sàng lọc dấu hiệu Trầm cảm (PHQ-9)',
    shortDesc: 'Đánh giá khí sắc buồn bã, mất hứng thú, giấc ngủ và năng lượng trong 2 tuần qua.',
    durationLabel: 'Khoảng 2 phút',
    questionCount: 9,
    timeframe: 'Trong 2 tuần vừa qua, em có thường xuyên gặp các vấn đề sau đây không?',
    badge: 'Phổ biến · Y khoa',
    maxScore: 27,
    selfHarmItemIndex: 8,
    options: STANDARD_FREQUENCY_OPTIONS,
    questions: Object.freeze([
      'Ít hứng thú hoặc ít thấy vui khi làm những việc thường ngày',
      'Cảm thấy buồn bã, chán nản hoặc mất hy vọng',
      'Khó đi vào giấc ngủ, ngủ không yên giấc hoặc ngủ quá nhiều',
      'Cảm thấy mệt mỏi hoặc thiếu năng lượng',
      'Chán ăn hoặc ăn quá nhiều hơn bình thường',
      'Cảm thấy tệ về bản thân, tự trách mình thất bại hoặc làm gia đình/bản thân thất vọng',
      'Khó tập trung vào việc học, đọc sách hoặc xem các hoạt động thường ngày',
      'Di chuyển, nói năng chậm chạp hẳn đi hoặc ngược lại bồn chồn, đứng ngồi không yên',
      'Có ý nghĩ rằng thà mình chết đi hoặc muốn tự làm đau bản thân theo cách nào đó'
    ]),
    bands: Object.freeze([
      Object.freeze({
        min: 0,
        max: 4,
        level: 'stable',
        label: 'Ổn định / Ít dấu hiệu đáng lo',
        color: 'green',
        summary: 'Trong 2 tuần qua, trạng thái tinh thần của em tương đối cân bằng.',
        advice: Object.freeze([
          'Duy trì giờ ngủ đều đặn và dành 10–15 phút thư giãn mỗi ngày.',
          'Ghi lại những điều nhỏ tích cực vào trang Nhật ký để giữ nhịp cảm xúc ổn định.',
          'Nếu thỉnh thoảng thấy căng thẳng trước kỳ kiểm tra, hãy ghé Góc thư giãn thở nhịp 4–7–8.'
        ])
      }),
      Object.freeze({
        min: 5,
        max: 9,
        level: 'mild',
        label: 'Có dấu hiệu căng thẳng / buồn nhẹ',
        color: 'yellow',
        summary: 'Em đang trải qua một số biểu hiện mệt mỏi hoặc giảm hứng thú ở mức nhẹ.',
        advice: Object.freeze([
          'Thử chia nhỏ việc học thành từng chặng 25 phút học – 5 phút nghỉ để đỡ bị ngợp.',
          'Tâm sự với một người bạn tin cậy, người thân hoặc trò chuyện cùng Bạn Lắng Nghe AI.',
          'Làm lại bài kiểm tra sau 2 tuần để xem cảm xúc có cải thiện hơn chưa.'
        ])
      }),
      Object.freeze({
        min: 10,
        max: 14,
        level: 'moderate',
        label: 'Có nhiều dấu hiệu ở mức độ vừa',
        color: 'orange',
        summary: 'Những cảm xúc nặng nề đang xuất hiện khá thường xuyên và có thể ảnh hưởng tới việc học, giấc ngủ của em.',
        advice: Object.freeze([
          'Em không cần tự gánh một mình — hãy chia sẻ với Thầy/Cô phụ trách hoặc người lớn đáng tin cậy.',
          'Giảm bớt các áp lực không cấp bách trong tuần này, ưu tiên ăn đủ bữa và ngủ sớm hơn 30 phút.',
          'Em có thể bấm nút bên dưới để gửi ẩn danh kết quả này cho Thầy/Cô đồng hành cùng em.'
        ])
      }),
      Object.freeze({
        min: 15,
        max: 19,
        level: 'moderately_severe',
        label: 'Dấu hiệu khá rõ — nên tìm người đồng hành sớm',
        color: 'red',
        summary: 'Mức điểm cho thấy em đang mang nhiều áp lực tinh thần kéo dài cần được lắng nghe và nâng đỡ kịp thời.',
        advice: Object.freeze([
          'Hãy chủ động nói chuyện với Thầy/Cô tư vấn học đường, bố mẹ hoặc bác sĩ tâm lý.',
          'Tránh thu mình hoàn toàn một mình; giữ liên lạc với ít nhất một người khiến em thấy an toàn.',
          'Nếu có lúc thấy quá ngột ngạt, hãy gọi ngay Tổng đài Bảo vệ Trẻ em 111 (miễn phí 24/7).'
        ])
      }),
      Object.freeze({
        min: 20,
        max: 27,
        level: 'high',
        label: 'Mức độ cao — cần được quan tâm & hỗ trợ ngay',
        color: 'red',
        summary: 'Em đang phải chịu đựng rất nhiều áp lực nặng nề. Em xứng đáng được giúp đỡ một cách tử tế và an toàn ngay lúc này.',
        advice: Object.freeze([
          'Hãy tìm người lớn đáng tin cậy bên cạnh (cha mẹ, thầy cô, người thân) hoặc chuyên gia y tế để được hỗ trợ sớm nhất.',
          'Dùng nút gửi ẩn danh ngay bên dưới để kết nối trực tiếp với Thầy/Cô trong Ngôi nhà yêu thương.',
          'Khi thấy mất an toàn, gọi ngay 111 (Bảo vệ Trẻ em), 113 hoặc 115.'
        ])
      })
    ])
  }),

  gad7: Object.freeze({
    id: 'gad7',
    code: 'GAD-7',
    title: 'Sàng lọc dấu hiệu Lo âu (GAD-7)',
    shortDesc: 'Đo mức độ hồi hộp, lo lắng khó kiểm soát, bồn chồn trước học tập và đời sống.',
    durationLabel: 'Khoảng 2 phút',
    questionCount: 7,
    timeframe: 'Trong 2 tuần vừa qua, em có thường xuyên bị làm phiền bởi các cảm giác sau không?',
    badge: 'Nhanh · 7 câu',
    maxScore: 21,
    selfHarmItemIndex: null,
    options: STANDARD_FREQUENCY_OPTIONS,
    questions: Object.freeze([
      'Cảm thấy bồn chồn, lo lắng hoặc đứng ngồi không yên',
      'Không thể ngừng lo lắng hoặc không kiểm soát được suy nghĩ lo âu',
      'Lo lắng quá nhiều về nhiều chuyện khác nhau (điểm số, bạn bè, tương lai...)',
      'Khó thả lỏng cơ thể hoặc khó thư giãn đầu óc',
      'Bứt rứt đến mức khó ngồi yên một chỗ',
      'Dễ cáu kỉnh, bực bội hoặc nhạy cảm quá mức',
      'Cảm thấy sợ hãi như sắp có điều gì đó không hay xảy ra'
    ]),
    bands: Object.freeze([
      Object.freeze({
        min: 0,
        max: 4,
        level: 'stable',
        label: 'Ổn định / Ít dấu hiệu lo âu',
        color: 'green',
        summary: 'Mức độ lo âu của em hiện ở ngưỡng rất nhẹ và dễ kiểm soát.',
        advice: Object.freeze([
          'Tiếp tục giữ thói quen chuẩn bị bài vở từng bước trước giờ kiểm tra.',
          'Duy trì vận động nhẹ và nghe nhạc thư giãn khi cần lấy lại tập trung.'
        ])
      }),
      Object.freeze({
        min: 5,
        max: 9,
        level: 'mild',
        label: 'Dấu hiệu lo âu nhẹ',
        color: 'yellow',
        summary: 'Em có vài lúc hồi hộp hoặc suy nghĩ nhiều về chuyện học tập, các mối quan hệ.',
        advice: Object.freeze([
          'Thực hành bài tập hít vào 4 giây – giữ 7 giây – thở ra 8 giây tại Góc Thư giãn khi tim đập nhanh.',
          'Viết ra giấy các việc khiến em lo và chia thành "việc làm được ngay" và "việc chưa cần lo hôm nay".'
        ])
      }),
      Object.freeze({
        min: 10,
        max: 14,
        level: 'moderate',
        label: 'Lo âu mức độ vừa',
        color: 'orange',
        summary: 'Sự lo lắng đang lặp lại khá nhiều, dễ gây mệt mỏi và mất tập trung khi học.',
        advice: Object.freeze([
          'Hạn chế thức khuya dùng điện thoại hoặc uống cà phê/trà đặc vào buổi tối.',
          'Chia sẻ điều em đang lo với Thầy/Cô hoặc Bạn Lắng Nghe AI để gỡ bớt nút thắt từng phần.',
          'Cân nhắc trao đổi trực tiếp với cán bộ tư vấn tâm lý trường học nếu tình trạng kéo dài hơn 2 tuần.'
        ])
      }),
      Object.freeze({
        min: 15,
        max: 21,
        level: 'high',
        label: 'Lo âu mức độ cao — cần được hỗ trợ',
        color: 'red',
        summary: 'Cảm giác lo âu thường trực đang chiếm nhiều năng lượng của em.',
        advice: Object.freeze([
          'Đừng ép bản thân phải tự chịu đựng một mình — hãy nói chuyện với cha mẹ, thầy cô hoặc chuyên gia tâm lý.',
          'Gửi kết quả ẩn danh qua Hộp thư ngay bên dưới để Thầy/Cô cùng em lên phương án giảm tải áp lực.'
        ])
      })
    ])
  }),

  dass21: Object.freeze({
    id: 'dass21',
    code: 'DASS-21',
    title: 'Thang đo Trầm cảm – Lo âu – Stress (DASS-21)',
    shortDesc: 'Đánh giá toàn diện cùng lúc 3 chiều cảm xúc phổ biến ở học sinh trong 1 tuần qua.',
    durationLabel: 'Khoảng 4–5 phút',
    questionCount: 21,
    timeframe: 'Hãy đọc từng câu và chọn mức độ mô tả đúng nhất với em trong 1 TUẦN VỪA QUA:',
    badge: 'Toàn diện · 3 chỉ số',
    maxScore: 42,
    selfHarmItemIndex: null,
    options: DASS_FREQUENCY_OPTIONS,
    questions: Object.freeze([
      'Tôi thấy khó mà thoải mái được',
      'Tôi bị khô miệng',
      'Tôi dường như chẳng có chút cảm xúc tích cực nào',
      'Tôi bị rối loạn nhịp thở (thở gấp, khó thở dù không gắng sức)',
      'Tôi thấy khó bắt tay vào làm việc hay học bài',
      'Tôi có xu hướng phản ứng thái quá với mọi tình huống',
      'Tôi bị run (ví dụ run ở tay hoặc cơ thể)',
      'Tôi thấy mình đang tiêu tốn quá nhiều năng lượng vì lo nghĩ',
      'Tôi lo lắng về những tình huống có thể khiến mình hoảng sợ hoặc mất mặt',
      'Tôi thấy mình chẳng có điều gì để mong đợi cả',
      'Tôi thấy bản thân dễ bị kích động, bứt rứt',
      'Tôi thấy rất khó để thư giãn',
      'Tôi cảm thấy chán nản và buồn bã',
      'Tôi không chấp nhận được bất kỳ điều gì cản trở việc mình đang làm',
      'Tôi thấy mình gần như hoảng loạn',
      'Tôi không thấy hào hứng với bất kỳ việc gì nữa',
      'Tôi cảm thấy mình không có nhiều giá trị',
      'Tôi thấy mình khá dễ phật ý, tự ái hoặc chạm lòng',
      'Tôi nghe rõ nhịp tim mình đập nhanh/hụt nhịp dù không vận động nặng',
      'Tôi cảm thấy sợ hãi một cách vô cớ',
      'Tôi thấy cuộc sống trở nên vô nghĩa'
    ]),
    subscales: Object.freeze({
      depression: Object.freeze({
        label: 'Chỉ số Khí sắc / Trầm cảm',
        indices: Object.freeze([2, 4, 9, 12, 15, 16, 20]),
        multiplier: 2,
        maxScore: 42,
        bands: Object.freeze([
          Object.freeze({ min: 0, max: 9, level: 'stable', label: 'Bình thường', color: 'green' }),
          Object.freeze({ min: 10, max: 13, level: 'mild', label: 'Nhẹ', color: 'yellow' }),
          Object.freeze({ min: 14, max: 20, level: 'moderate', label: 'Vừa', color: 'orange' }),
          Object.freeze({ min: 21, max: 27, level: 'moderately_severe', label: 'Nặng', color: 'red' }),
          Object.freeze({ min: 28, max: 42, level: 'high', label: 'Rất nặng', color: 'red' })
        ])
      }),
      anxiety: Object.freeze({
        label: 'Chỉ số Lo âu',
        indices: Object.freeze([1, 3, 6, 8, 14, 18, 19]),
        multiplier: 2,
        maxScore: 42,
        bands: Object.freeze([
          Object.freeze({ min: 0, max: 7, level: 'stable', label: 'Bình thường', color: 'green' }),
          Object.freeze({ min: 8, max: 9, level: 'mild', label: 'Nhẹ', color: 'yellow' }),
          Object.freeze({ min: 10, max: 14, level: 'moderate', label: 'Vừa', color: 'orange' }),
          Object.freeze({ min: 15, max: 19, level: 'moderately_severe', label: 'Nặng', color: 'red' }),
          Object.freeze({ min: 20, max: 42, level: 'high', label: 'Rất nặng', color: 'red' })
        ])
      }),
      stress: Object.freeze({
        label: 'Chỉ số Căng thẳng (Stress)',
        indices: Object.freeze([0, 5, 7, 10, 11, 13, 17]),
        multiplier: 2,
        maxScore: 42,
        bands: Object.freeze([
          Object.freeze({ min: 0, max: 14, level: 'stable', label: 'Bình thường', color: 'green' }),
          Object.freeze({ min: 15, max: 18, level: 'mild', label: 'Nhẹ', color: 'yellow' }),
          Object.freeze({ min: 19, max: 25, level: 'moderate', label: 'Vừa', color: 'orange' }),
          Object.freeze({ min: 26, max: 33, level: 'moderately_severe', label: 'Nặng', color: 'red' }),
          Object.freeze({ min: 34, max: 42, level: 'high', label: 'Rất nặng', color: 'red' })
        ])
      })
    })
  })
});

export const ASSESSMENT_IDS = Object.freeze(Object.keys(ASSESSMENT_TOOLS));

export const ASSESSMENT_SUMMARIES = Object.freeze(
  ASSESSMENT_IDS.map((id) => {
    const t = ASSESSMENT_TOOLS[id];
    return Object.freeze({
      id: t.id,
      code: t.code,
      title: t.title,
      shortDesc: t.shortDesc,
      durationLabel: t.durationLabel,
      questionCount: t.questionCount,
      badge: t.badge
    });
  })
);
