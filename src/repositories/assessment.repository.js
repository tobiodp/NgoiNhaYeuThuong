import { db } from '../config/database.config.js';

export const assessmentRepository = {
  insert(result) {
    return db.run(
      `
        INSERT INTO assessment_results (
          id, student_id, test_id, total_score, overall_level, crisis_flag,
          summary_cipher, summary_iv, summary_tag, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        result.id,
        result.studentId,
        result.testId,
        result.totalScore,
        result.overallLevel,
        result.crisisFlag,
        result.summaryCipher,
        result.summaryIv,
        result.summaryTag,
        result.createdAt
      ]
    );
  },

  listByStudent(studentId, limit = 30) {
    return db.all(
      `
        SELECT * FROM assessment_results
        WHERE student_id = ?
        ORDER BY created_at DESC
        LIMIT ?
      `,
      [studentId, limit]
    );
  },

  findByIdAndStudent(id, studentId) {
    return db.get(
      'SELECT * FROM assessment_results WHERE id = ? AND student_id = ?',
      [id, studentId]
    );
  }
};
