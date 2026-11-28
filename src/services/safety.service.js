import { CRISIS_KEYWORDS } from '../constants/index.js';

export const safetyService = {
  normalizeText(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase();
  },

  analyzeCrisisRisk(text) {
    const normalized = this.normalizeText(text);
    let matchedCount = 0;

    for (const phrase of CRISIS_KEYWORDS) {
      if (normalized.includes(phrase)) {
        matchedCount += 1;
      }
    }

    return {
      isCrisis: matchedCount > 0,
      matchedCount
    };
  }
};
