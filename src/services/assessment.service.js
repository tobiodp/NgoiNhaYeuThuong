import crypto from 'node:crypto';
import {
  APP_MESSAGES,
  ASSESSMENT_IDS,
  ASSESSMENT_MEDICAL_DISCLAIMER,
  ASSESSMENT_SUMMARIES,
  ASSESSMENT_TOOLS,
  AUDIT_ACTIONS,
  EMERGENCY_HOTLINES,
  HTTP_STATUS,
  ROLES,
  VALIDATION_LIMITS
} from '../constants/index.js';
import { assessmentRepository } from '../repositories/assessment.repository.js';
import { cryptoService } from './crypto.service.js';
import { auditService } from './audit.service.js';
import { letterService } from './letter.service.js';
import { AppError } from '../middlewares/error.middleware.js';

const SEVERITY_ORDER = Object.freeze({
  stable: 0,
  mild: 1,
  moderate: 2,
  moderately_severe: 3,
  high: 4
});

function matchBand(score, bands) {
  return bands.find((b) => score >= b.min && score <= b.max) || bands[bands.length - 1];
}

function validateAnswers(tool, answers) {
  if (!Array.isArray(answers) || answers.length !== tool.questionCount) {
    throw new AppError(APP_MESSAGES.ASSESSMENT_ANSWERS_INVALID, HTTP_STATUS.BAD_REQUEST);
  }
  return answers.map((val) => {
    const num = Number(val);
    if (!Number.isInteger(num) || num < 0 || num > 3) {
      throw new AppError(APP_MESSAGES.ASSESSMENT_ANSWERS_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    return num;
  });
}

function buildDassAdvice(subscaleResults) {
  const rank = Math.max(...subscaleResults.map((s) => SEVERITY_ORDER[s.level] ?? 0));
  const elevatedNames = subscaleResults
    .filter((s) => (SEVERITY_ORDER[s.level] ?? 0) >= 2)
    .map((s) => s.label.toLowerCase());

  if (rank === 0) {
    return {
      overallLevel: 'stable',
      overallLabel: 'Các chỉ số ở ngưỡng ổn định',
      overallColor: 'green',
      summary: 'Cả 3 chỉ số Khí sắc, Lo âu và Căng thẳng trong tuần qua đều nằm trong ngưỡng bình thường.',
      advice: [
        'Tiếp tục duy trì nhịp ngủ đều đặn, vận động nhẹ và khoảng nghỉ giữa các buổi học.',
        'Dùng trang Nhật ký để lưu lại những thói quen giúp em giữ sự cân bằng.'
      ]
    };
  }

  if (rank === 1) {
    return {
      overallLevel: 'mild',
      overallLabel: 'Có dấu hiệu căng thẳng nhẹ ở một vài chiều',
      overallColor: 'yellow',
      summary: 'Em có một vài biểu hiện căng thẳng hoặc lo lắng nhẹ, có thể tự điều chỉnh bằng thói quen sinh hoạt.',
      advice: [
        'Chia nhỏ bài tập bằng nhịp Pomodoro 25 phút học – 5 phút nghỉ để tránh dồn việc vào đêm khuya.',
        'Tập hít thở 4–7–8 hoặc nghe nhạc Lo-fi tại Góc thư giãn mỗi khi thấy đầu óc căng.',
        'Trò chuyện với Bạn Lắng Nghe AI hoặc bạn bè tin cậy nếu muốn gỡ rối thêm.'
      ]
    };
  }

  if (rank === 2) {
    return {
      overallLevel: 'moderate',
      overallLabel: 'Có nhiều dấu hiệu ở mức độ vừa',
      overallColor: 'orange',
      summary: `Nổi bật hiện tại là ${elevatedNames.join(', ')}. Các biểu hiện này đã ảnh hưởng rõ tới năng lượng hằng ngày của em.`,
      advice: [
        'Hãy giảm bớt việc không gấp trong tuần này và ngủ sớm hơn ít nhất 30 phút.',
        'Đừng giữ một mình — em nên chia sẻ với Thầy/Cô tư vấn học đường hoặc cha mẹ để được đồng hành.',
        'Có thể bấm nút gửi ẩn danh bảng điểm này qua Hộp thư để Thầy/Cô hiểu đúng tình hình của em.'
      ]
    };
  }

  return {
    overallLevel: rank === 4 ? 'high' : 'moderately_severe',
    overallLabel: rank === 4 ? 'Mức độ rất cao — cần được hỗ trợ sớm' : 'Mức độ cao — nên tìm người đồng hành',
    overallColor: 'red',
    summary: `Kết quả ghi nhận mức áp lực cao ở ${elevatedNames.join(', ')}. Em xứng đáng nhận được sự lắng nghe và nâng đỡ kịp thời.`,
    advice: [
      'Hãy chủ động nói chuyện với Thầy/Cô phụ trách, cha mẹ hoặc chuyên gia tâm lý/y tế trong thời gian sớm nhất.',
      'Dùng nút "Gửi kết quả ẩn danh cho Thầy/Cô" bên dưới để kết nối hỗ trợ ưu tiên ngay.',
      'Nếu lúc nào thấy quá ngột ngạt hoặc mất an toàn, gọi ngay Tổng đài Bảo vệ Trẻ em 111 (miễn phí 24/7).'
    ]
  };
}

function evaluateAnswers(testId, rawAnswers) {
  const tool = ASSESSMENT_TOOLS[testId];
  if (!tool) {
    throw new AppError(APP_MESSAGES.ASSESSMENT_INVALID_TEST, HTTP_STATUS.BAD_REQUEST);
  }
  const answers = validateAnswers(tool, rawAnswers);

  if (testId === 'dass21') {
    const subscales = Object.entries(tool.subscales).map(([key, cfg]) => {
      const rawSum = cfg.indices.reduce((sum, idx) => sum + answers[idx], 0);
      const score = rawSum * cfg.multiplier;
      const band = matchBand(score, cfg.bands);
      return {
        key,
        label: cfg.label,
        score,
        maxScore: cfg.maxScore,
        level: band.level,
        levelLabel: band.label,
        color: band.color
      };
    });

    const overall = buildDassAdvice(subscales);
    const totalScore = subscales.reduce((sum, item) => sum + item.score, 0);
    const highestRank = Math.max(...subscales.map((s) => SEVERITY_ORDER[s.level] ?? 0));

    return {
      testId: tool.id,
      code: tool.code,
      title: tool.title,
      totalScore,
      maxScore: 126,
      overallLevel: overall.overallLevel,
      levelLabel: overall.overallLabel,
      color: overall.overallColor,
      summary: overall.summary,
      advice: overall.advice,
      subscales,
      crisisFlag: false,
      needsSupportBanner: highestRank >= 3,
      disclaimer: ASSESSMENT_MEDICAL_DISCLAIMER,
      hotlines: highestRank >= 3 ? EMERGENCY_HOTLINES : []
    };
  }

  const totalScore = answers.reduce((sum, v) => sum + v, 0);
  const band = matchBand(totalScore, tool.bands);
  const selfHarmValue = tool.selfHarmItemIndex !== null ? answers[tool.selfHarmItemIndex] : 0;
  const crisisFlag = Boolean(selfHarmValue > 0);
  const severityRank = SEVERITY_ORDER[band.level] ?? 0;

  return {
    testId: tool.id,
    code: tool.code,
    title: tool.title,
    totalScore,
    maxScore: tool.maxScore,
    overallLevel: band.level,
    levelLabel: band.label,
    color: crisisFlag ? 'red' : band.color,
    summary: crisisFlag
      ? `${band.summary} Lưu ý đặc biệt: Em có chọn dấu hiệu từng nghĩ tới việc làm đau bản thân ở câu 9 — xin đừng giữ cảm giác này một mình.`
      : band.summary,
    advice: crisisFlag
      ? [
          'Dù tổng điểm là bao nhiêu, chỉ cần từng có ý nghĩ tự làm đau bản thân là rất đáng được quan tâm ngay.',
          'Hãy nói ngay với người lớn em tin tưởng (bố mẹ, thầy cô) hoặc gọi Tổng đài 111 (miễn phí 24/7).',
          'Em có thể bấm nút bên dưới để chuyển tín hiệu ẩn danh cho Thầy/Cô ưu tiên hỗ trợ em sớm nhất.'
        ]
      : [...band.advice],
    subscales: null,
    crisisFlag,
    needsSupportBanner: crisisFlag || severityRank >= 3,
    disclaimer: ASSESSMENT_MEDICAL_DISCLAIMER,
    hotlines: crisisFlag || severityRank >= 3 ? EMERGENCY_HOTLINES : []
  };
}

function decryptHistoryRow(row) {
  const payload = JSON.parse(
    cryptoService.decryptText({
      cipher: row.summary_cipher,
      iv: row.summary_iv,
      tag: row.summary_tag
    })
  );
  return {
    id: row.id,
    createdAt: row.created_at,
    ...payload
  };
}

export const assessmentService = {
  getCatalog() {
    return {
      disclaimer: ASSESSMENT_MEDICAL_DISCLAIMER,
      summaries: ASSESSMENT_SUMMARIES,
      tools: ASSESSMENT_TOOLS
    };
  },

  async submitAssessment({ testId, answers, currentUser = null }) {
    const result = evaluateAnswers(testId, answers);
    let savedId = null;

    if (currentUser && currentUser.role === ROLES.STUDENT) {
      savedId = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      const summaryJson = JSON.stringify({
        testId: result.testId,
        code: result.code,
        title: result.title,
        totalScore: result.totalScore,
        maxScore: result.maxScore,
        overallLevel: result.overallLevel,
        levelLabel: result.levelLabel,
        color: result.color,
        subscales: result.subscales,
        crisisFlag: result.crisisFlag
      });
      const encrypted = cryptoService.encryptText(summaryJson);

      await assessmentRepository.insert({
        id: savedId,
        studentId: currentUser.id,
        testId: result.testId,
        totalScore: result.totalScore,
        overallLevel: result.overallLevel,
        crisisFlag: result.crisisFlag ? 1 : 0,
        summaryCipher: encrypted.cipher,
        summaryIv: encrypted.iv,
        summaryTag: encrypted.tag,
        createdAt
      });

      await auditService.log(currentUser.id, AUDIT_ACTIONS.ASSESSMENT_COMPLETED, savedId, `${result.code}:${result.overallLevel}`);
    }

    return {
      ...result,
      savedId,
      createdAt: new Date().toISOString()
    };
  },

  async listStudentHistory(studentUser) {
    const rows = await assessmentRepository.listByStudent(studentUser.id);
    return {
      results: rows.map(decryptHistoryRow)
    };
  },

  async shareToMailbox({ testId, answers, savedId, note, preferredContact, isAnonymous, currentUser = null }) {
    let evaluation = null;

    if (savedId && currentUser && currentUser.role === ROLES.STUDENT) {
      const row = await assessmentRepository.findByIdAndStudent(savedId, currentUser.id);
      if (!row) {
        throw new AppError(APP_MESSAGES.ASSESSMENT_RESULT_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
      }
      evaluation = decryptHistoryRow(row);
    } else {
      evaluation = evaluateAnswers(testId, answers);
    }

    const lines = [
      `[Kết quả tự sàng lọc ${evaluation.code} — chia sẻ tự nguyện từ học sinh]`,
      `- Bài đánh giá: ${evaluation.title}`,
      `- Tổng điểm: ${evaluation.totalScore}/${evaluation.maxScore} (${evaluation.levelLabel})`
    ];

    if (Array.isArray(evaluation.subscales)) {
      for (const s of evaluation.subscales) {
        lines.push(`  • ${s.label}: ${s.score}/${s.maxScore} (${s.levelLabel})`);
      }
    }

    if (evaluation.crisisFlag) {
      lines.push('- ⚠️ CẢNH BÁO AN TOÀN: Có dấu hiệu từng nghĩ tới việc tự làm đau bản thân ở câu 9 (PHQ-9).');
    }

    const cleanNote = typeof note === 'string' ? note.trim() : '';
    if (cleanNote) {
      lines.push('', `Lời nhắn thêm của học sinh: ${cleanNote}`);
    }

    const rank = SEVERITY_ORDER[evaluation.overallLevel] ?? 1;
    const mappedStress = evaluation.crisisFlag ? 5 : Math.min(5, Math.max(2, rank + 1));

    const result = await letterService.createLetter({
      category: 'Cảm xúc cá nhân',
      message: lines.join('\n').slice(0, VALIDATION_LIMITS.LETTER_MAX),
      preferredContact: preferredContact || '',
      mood: mappedStress >= 4 ? 'overwhelmed' : 'anxious',
      stressLevel: mappedStress,
      supportNeed: 'direct_help',
      isAnonymous: isAnonymous !== false,
      currentUser,
      auditAction: AUDIT_ACTIONS.ASSESSMENT_SHARED
    });

    if (evaluation.crisisFlag) {
      return {
        ...result,
        priority: 'urgent',
        crisisDetected: true
      };
    }
    return result;
  }
};
