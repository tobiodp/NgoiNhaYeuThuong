import { db } from '../config/database.config.js';
import { DIARY_LIMITS } from '../constants/index.js';

export const diaryRepository = {
  insert(entry) {
    return db.run(
      `
        INSERT INTO diary_entries (
          id, student_id, entry_date, mood, paper_theme, stickers_json,
          title_cipher, title_iv, title_tag,
          body_cipher, body_iv, body_tag,
          gratitude_cipher, gratitude_iv, gratitude_tag,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        entry.id,
        entry.studentId,
        entry.entryDate,
        entry.mood,
        entry.paperTheme,
        entry.stickersJson,
        entry.titleCipher,
        entry.titleIv,
        entry.titleTag,
        entry.bodyCipher,
        entry.bodyIv,
        entry.bodyTag,
        entry.gratitudeCipher,
        entry.gratitudeIv,
        entry.gratitudeTag,
        entry.createdAt,
        entry.updatedAt
      ]
    );
  },

  listByStudent(studentId, limit = DIARY_LIMITS.LIST_LIMIT) {
    return db.all(
      `
        SELECT * FROM diary_entries
        WHERE student_id = ?
        ORDER BY entry_date DESC, created_at DESC
        LIMIT ?
      `,
      [studentId, limit]
    );
  },

  findByIdAndStudent(id, studentId) {
    return db.get(
      'SELECT * FROM diary_entries WHERE id = ? AND student_id = ?',
      [id, studentId]
    );
  },

  updateByIdAndStudent(id, studentId, fields) {
    return db.run(
      `
        UPDATE diary_entries SET
          entry_date = ?,
          mood = ?,
          paper_theme = ?,
          stickers_json = ?,
          title_cipher = ?,
          title_iv = ?,
          title_tag = ?,
          body_cipher = ?,
          body_iv = ?,
          body_tag = ?,
          gratitude_cipher = ?,
          gratitude_iv = ?,
          gratitude_tag = ?,
          updated_at = ?
        WHERE id = ? AND student_id = ?
      `,
      [
        fields.entryDate,
        fields.mood,
        fields.paperTheme,
        fields.stickersJson,
        fields.titleCipher,
        fields.titleIv,
        fields.titleTag,
        fields.bodyCipher,
        fields.bodyIv,
        fields.bodyTag,
        fields.gratitudeCipher,
        fields.gratitudeIv,
        fields.gratitudeTag,
        fields.updatedAt,
        id,
        studentId
      ]
    );
  },

  deleteByIdAndStudent(id, studentId) {
    return db.run(
      'DELETE FROM diary_entries WHERE id = ? AND student_id = ?',
      [id, studentId]
    );
  }
};
