import crypto from 'node:crypto';
import {
  APP_MESSAGES,
  AUDIT_ACTIONS,
  DIARY_LIMITS,
  DIARY_PAPER_IDS,
  DIARY_STICKERS,
  HTTP_STATUS,
  LETTER_CATEGORIES,
  MOOD_VALUES,
  VALIDATION_LIMITS
} from '../constants/index.js';
import { diaryRepository } from '../repositories/diary.repository.js';
import { cryptoService } from './crypto.service.js';
import { auditService } from './audit.service.js';
import { letterService } from './letter.service.js';
import { AppError } from '../middlewares/error.middleware.js';

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function normalizeEntryDate(rawDate) {
  const clean = typeof rawDate === 'string' && rawDate.trim() ? rawDate.trim() : todayIsoDate();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    throw new AppError(APP_MESSAGES.DIARY_DATE_INVALID, HTTP_STATUS.BAD_REQUEST);
  }
  return clean;
}

function sanitizeStickers(rawStickers) {
  if (!Array.isArray(rawStickers)) return [];
  const unique = [];
  for (const s of rawStickers) {
    if (typeof s === 'string' && DIARY_STICKERS.includes(s) && !unique.includes(s)) {
      unique.push(s);
    }
    if (unique.length >= DIARY_LIMITS.MAX_STICKERS) break;
  }
  return unique;
}

function formatDefaultDiaryTitle(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `Nhật ký ngày ${day}/${month}/${year}`;
}

function validateDiaryInput({ title, body, gratitude, entryDate, mood, paperTheme, stickers }) {
  const cleanDate = normalizeEntryDate(entryDate);
  const rawTitle = typeof title === 'string' ? title.trim() : '';
  const cleanTitle = rawTitle || formatDefaultDiaryTitle(cleanDate);
  if (cleanTitle.length > DIARY_LIMITS.TITLE_MAX) {
    throw new AppError(APP_MESSAGES.DIARY_TITLE_INVALID, HTTP_STATUS.BAD_REQUEST);
  }

  const cleanBody = typeof body === 'string' ? body.trim() : '';
  if (cleanBody.length < DIARY_LIMITS.BODY_MIN || cleanBody.length > DIARY_LIMITS.BODY_MAX) {
    throw new AppError(APP_MESSAGES.DIARY_BODY_INVALID, HTTP_STATUS.BAD_REQUEST);
  }

  const cleanGratitude = typeof gratitude === 'string'
    ? gratitude.trim().slice(0, DIARY_LIMITS.GRATITUDE_MAX)
    : '';

  const cleanMood = mood && MOOD_VALUES.includes(mood) ? mood : 'calm';
  const cleanPaper = paperTheme || 'cream';
  if (!DIARY_PAPER_IDS.includes(cleanPaper)) {
    throw new AppError(APP_MESSAGES.DIARY_PAPER_INVALID, HTTP_STATUS.BAD_REQUEST);
  }

  return {
    title: cleanTitle,
    body: cleanBody,
    gratitude: cleanGratitude,
    entryDate: cleanDate,
    mood: cleanMood,
    paperTheme: cleanPaper,
    stickers: sanitizeStickers(stickers)
  };
}

function decryptEntryRow(row) {
  let stickers = [];
  try {
    const parsed = JSON.parse(row.stickers_json || '[]');
    if (Array.isArray(parsed)) stickers = parsed;
  } catch {
    stickers = [];
  }

  return {
    id: row.id,
    entryDate: row.entry_date,
    mood: row.mood || 'calm',
    paperTheme: row.paper_theme || 'cream',
    stickers,
    title: cryptoService.decryptText({
      cipher: row.title_cipher,
      iv: row.title_iv,
      tag: row.title_tag
    }),
    body: cryptoService.decryptText({
      cipher: row.body_cipher,
      iv: row.body_iv,
      tag: row.body_tag
    }),
    gratitude: row.gratitude_cipher
      ? cryptoService.decryptText({
          cipher: row.gratitude_cipher,
          iv: row.gratitude_iv,
          tag: row.gratitude_tag
        })
      : '',
    createdAt: row.created_at,
    updatedAt: row.updated_at || null
  };
}

function computeStreak(entries) {
  if (!entries.length) return 0;
  const uniqueDates = new Set(entries.map((e) => e.entryDate));
  const cursor = new Date(`${todayIsoDate()}T00:00:00Z`);
  if (!uniqueDates.has(todayIsoDate())) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  while (uniqueDates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export const diaryService = {
  async listEntries(studentUser) {
    const rows = await diaryRepository.listByStudent(studentUser.id);
    const entries = rows.map(decryptEntryRow);
    const moodCounts = {};
    for (const entry of entries) {
      moodCounts[entry.mood] = (moodCounts[entry.mood] || 0) + 1;
    }

    return {
      entries,
      stats: {
        total: entries.length,
        streak: computeStreak(entries),
        moodCounts
      }
    };
  },

  async createEntry(studentUser, payload) {
    const data = validateDiaryInput(payload || {});
    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    const encTitle = cryptoService.encryptText(data.title);
    const encBody = cryptoService.encryptText(data.body);
    const encGratitude = data.gratitude ? cryptoService.encryptText(data.gratitude) : null;

    await diaryRepository.insert({
      id,
      studentId: studentUser.id,
      entryDate: data.entryDate,
      mood: data.mood,
      paperTheme: data.paperTheme,
      stickersJson: JSON.stringify(data.stickers),
      titleCipher: encTitle.cipher,
      titleIv: encTitle.iv,
      titleTag: encTitle.tag,
      bodyCipher: encBody.cipher,
      bodyIv: encBody.iv,
      bodyTag: encBody.tag,
      gratitudeCipher: encGratitude ? encGratitude.cipher : null,
      gratitudeIv: encGratitude ? encGratitude.iv : null,
      gratitudeTag: encGratitude ? encGratitude.tag : null,
      createdAt: now,
      updatedAt: now
    });

    await auditService.log(studentUser.id, AUDIT_ACTIONS.DIARY_CREATED, id, data.paperTheme);
    const createdRow = await diaryRepository.findByIdAndStudent(id, studentUser.id);
    return decryptEntryRow(createdRow);
  },

  async updateEntry(studentUser, entryId, payload) {
    const existing = await diaryRepository.findByIdAndStudent(entryId, studentUser.id);
    if (!existing) {
      throw new AppError(APP_MESSAGES.DIARY_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    const data = validateDiaryInput(payload || {});
    const now = new Date().toISOString();
    const encTitle = cryptoService.encryptText(data.title);
    const encBody = cryptoService.encryptText(data.body);
    const encGratitude = data.gratitude ? cryptoService.encryptText(data.gratitude) : null;

    await diaryRepository.updateByIdAndStudent(entryId, studentUser.id, {
      entryDate: data.entryDate,
      mood: data.mood,
      paperTheme: data.paperTheme,
      stickersJson: JSON.stringify(data.stickers),
      titleCipher: encTitle.cipher,
      titleIv: encTitle.iv,
      titleTag: encTitle.tag,
      bodyCipher: encBody.cipher,
      bodyIv: encBody.iv,
      bodyTag: encBody.tag,
      gratitudeCipher: encGratitude ? encGratitude.cipher : null,
      gratitudeIv: encGratitude ? encGratitude.iv : null,
      gratitudeTag: encGratitude ? encGratitude.tag : null,
      updatedAt: now
    });

    await auditService.log(studentUser.id, AUDIT_ACTIONS.DIARY_UPDATED, entryId, data.paperTheme);
    const updatedRow = await diaryRepository.findByIdAndStudent(entryId, studentUser.id);
    return decryptEntryRow(updatedRow);
  },

  async deleteEntry(studentUser, entryId) {
    const result = await diaryRepository.deleteByIdAndStudent(entryId, studentUser.id);
    if (!result.changes) {
      throw new AppError(APP_MESSAGES.DIARY_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    await auditService.log(studentUser.id, AUDIT_ACTIONS.DIARY_DELETED, entryId, 'student_self');
    return { ok: true };
  },

  async shareToMailbox(studentUser, entryId, { category, isAnonymous } = {}) {
    const row = await diaryRepository.findByIdAndStudent(entryId, studentUser.id);
    if (!row) {
      throw new AppError(APP_MESSAGES.DIARY_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    const entry = decryptEntryRow(row);
    const lines = [
      `[Chia sẻ từ Nhật ký ngày ${entry.entryDate}]`,
      `Tiêu đề: ${entry.title}`,
      '',
      entry.body
    ];
    if (entry.gratitude) {
      lines.push('', `Điều nhỏ làm em biết ơn: ${entry.gratitude}`);
    }

    const selectedCategory = LETTER_CATEGORIES.includes(category) ? category : 'Cảm xúc cá nhân';
    const message = lines.join('\n').slice(0, VALIDATION_LIMITS.LETTER_MAX);

    return letterService.createLetter({
      category: selectedCategory,
      message,
      preferredContact: '',
      mood: entry.mood,
      supportNeed: 'advice',
      isAnonymous: isAnonymous !== false,
      currentUser: studentUser,
      auditAction: AUDIT_ACTIONS.DIARY_SHARED
    });
  }
};
