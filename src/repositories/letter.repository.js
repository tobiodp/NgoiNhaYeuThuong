import { db } from '../config/database.config.js';
import {
  LETTER_PRIORITIES,
  LETTER_STATUSES,
  MANAGER_ROLES,
  MESSAGE_SENDER_TYPES
} from '../constants/index.js';

const LIST_COLUMNS = `
  l.id, l.category, l.status, l.priority, l.mood, l.stress_level, l.support_need,
  l.is_anonymous, l.assigned_to, l.staff_read_at, l.student_read_at,
  l.last_student_activity_at, l.last_staff_reply_at, l.created_at, l.updated_at,
  u.username AS assignee_username,
  (SELECT COUNT(*) FROM letter_messages m WHERE m.letter_id = l.id AND m.is_internal = 0) AS reply_count,
  (SELECT COUNT(*) FROM letter_messages m WHERE m.letter_id = l.id AND m.is_internal = 0 AND m.sender_type = '${MESSAGE_SENDER_TYPES.STUDENT}' AND m.read_at IS NULL) AS unread_student_msgs,
  (SELECT COUNT(*) FROM letter_messages m WHERE m.letter_id = l.id AND m.is_internal = 0 AND m.sender_type = '${MESSAGE_SENDER_TYPES.STAFF}' AND m.read_at IS NULL) AS unread_staff_msgs
`;

const UNREAD_FOR_STAFF_EXPR = `(l.staff_read_at IS NULL OR EXISTS (SELECT 1 FROM letter_messages m WHERE m.letter_id = l.id AND m.is_internal = 0 AND m.sender_type = '${MESSAGE_SENDER_TYPES.STUDENT}' AND m.read_at IS NULL))`;

export const letterRepository = {
  create(data) {
    return db.run(
      `
        INSERT INTO letters (
          id, category, body_cipher, body_iv, body_tag,
          contact_cipher, contact_iv, contact_tag,
          status, priority, mood, stress_level, support_need,
          student_id, is_anonymous, secret_code_hash, assigned_to,
          staff_read_at, student_read_at, last_student_activity_at, last_staff_reply_at,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, NULL, ?, ?)
      `,
      [
        data.id,
        data.category,
        data.body_cipher,
        data.body_iv,
        data.body_tag,
        data.contact_cipher ?? null,
        data.contact_iv ?? null,
        data.contact_tag ?? null,
        data.status,
        data.priority,
        data.mood ?? null,
        data.stress_level ?? null,
        data.support_need ?? null,
        data.student_id ?? null,
        data.is_anonymous ?? 1,
        data.secret_code_hash ?? null,
        data.assigned_to ?? null,
        data.created_at,
        data.created_at,
        data.updated_at ?? data.created_at
      ]
    );
  },

  findById(id) {
    return db.get(
      `
        SELECT l.*, s.nickname AS student_nickname, s.username AS student_username,
               a.username AS assignee_username
        FROM letters l
        LEFT JOIN users s ON s.id = l.student_id
        LEFT JOIN users a ON a.id = l.assigned_to
        WHERE l.id = ?
      `,
      [id]
    );
  },

  findBySecretCodeHash(secretCodeHash) {
    return db.get(
      'SELECT * FROM letters WHERE secret_code_hash = ?',
      [secretCodeHash]
    );
  },

  async findSummariesBySecretHashes(hashes) {
    if (!Array.isArray(hashes) || !hashes.length) return [];
    const placeholders = hashes.map(() => '?').join(', ');
    return db.all(
      `
        SELECT l.id, l.category, l.status, l.priority, l.mood, l.secret_code_hash,
               l.staff_read_at, l.student_read_at, l.last_staff_reply_at, l.created_at, l.updated_at,
               (SELECT COUNT(*) FROM letter_messages m WHERE m.letter_id = l.id AND m.is_internal = 0) AS reply_count,
               (SELECT COUNT(*) FROM letter_messages m WHERE m.letter_id = l.id AND m.is_internal = 0 AND m.sender_type = '${MESSAGE_SENDER_TYPES.STAFF}') AS staff_reply_count,
               (SELECT COUNT(*) FROM letter_messages m WHERE m.letter_id = l.id AND m.is_internal = 0 AND m.sender_type = '${MESSAGE_SENDER_TYPES.STAFF}' AND m.read_at IS NULL) AS unread_staff_msgs
        FROM letters l
        WHERE l.secret_code_hash IN (${placeholders})
        ORDER BY COALESCE(l.updated_at, l.created_at) DESC
      `,
      [...hashes]
    );
  },

  listAll(limit) {
    return db.all(
      `
        SELECT ${LIST_COLUMNS}
        FROM letters l
        LEFT JOIN users u ON u.id = l.assigned_to
        ORDER BY CASE WHEN l.priority = '${LETTER_PRIORITIES.URGENT}' THEN 0 ELSE 1 END,
                 COALESCE(l.last_student_activity_at, l.created_at) DESC
        LIMIT ?
      `,
      [limit]
    );
  },

  listForResponder(userId, limit) {
    return db.all(
      `
        SELECT ${LIST_COLUMNS}
        FROM letters l
        LEFT JOIN users u ON u.id = l.assigned_to
        WHERE l.assigned_to = ? OR l.assigned_to IS NULL
        ORDER BY CASE WHEN l.priority = '${LETTER_PRIORITIES.URGENT}' THEN 0 ELSE 1 END,
                 COALESCE(l.last_student_activity_at, l.created_at) DESC
        LIMIT ?
      `,
      [userId, limit]
    );
  },

  listByStudent(studentId, limit) {
    return db.all(
      `
        SELECT l.id, l.category, l.status, l.priority, l.mood, l.stress_level,
               l.support_need, l.is_anonymous, l.staff_read_at, l.student_read_at,
               l.last_staff_reply_at, l.created_at, l.updated_at,
               (SELECT COUNT(*) FROM letter_messages m WHERE m.letter_id = l.id AND m.is_internal = 0) AS reply_count,
               (SELECT COUNT(*) FROM letter_messages m WHERE m.letter_id = l.id AND m.is_internal = 0 AND m.sender_type = '${MESSAGE_SENDER_TYPES.STAFF}' AND m.read_at IS NULL) AS unread_staff_msgs
        FROM letters l
        WHERE l.student_id = ?
        ORDER BY COALESCE(l.updated_at, l.created_at) DESC
        LIMIT ?
      `,
      [studentId, limit]
    );
  },

  async getInboxCounters(staffUser) {
    const isManager = MANAGER_ROLES.includes(staffUser.role);
    const scopeClause = isManager ? '1 = 1' : '(l.assigned_to = ? OR l.assigned_to IS NULL)';
    const params = isManager ? [staffUser.id] : [staffUser.id, staffUser.id];

    const row = await db.get(
      `
        SELECT
          COUNT(*) AS total_all,
          SUM(CASE WHEN ${UNREAD_FOR_STAFF_EXPR} THEN 1 ELSE 0 END) AS unread_count,
          SUM(CASE WHEN l.priority = '${LETTER_PRIORITIES.URGENT}' AND l.status != '${LETTER_STATUSES.CLOSED}' THEN 1 ELSE 0 END) AS urgent_count,
          SUM(CASE WHEN l.assigned_to IS NULL AND l.status != '${LETTER_STATUSES.CLOSED}' THEN 1 ELSE 0 END) AS unassigned_count,
          SUM(CASE WHEN l.assigned_to = ? THEN 1 ELSE 0 END) AS mine_count,
          SUM(CASE WHEN l.status IN ('${LETTER_STATUSES.REVIEWING}', '${LETTER_STATUSES.REFERRED}') THEN 1 ELSE 0 END) AS reviewing_count,
          SUM(CASE WHEN l.status = '${LETTER_STATUSES.CLOSED}' THEN 1 ELSE 0 END) AS closed_count
        FROM letters l
        WHERE ${scopeClause}
      `,
      params
    );

    return {
      all: Number(row?.total_all || 0),
      unread: Number(row?.unread_count || 0),
      urgent: Number(row?.urgent_count || 0),
      unassigned: Number(row?.unassigned_count || 0),
      mine: Number(row?.mine_count || 0),
      reviewing: Number(row?.reviewing_count || 0),
      closed: Number(row?.closed_count || 0)
    };
  },

  updateMeta(id, { status, assignedTo, priority, updatedAt }) {
    return db.run(
      'UPDATE letters SET status = ?, assigned_to = ?, priority = ?, updated_at = ? WHERE id = ?',
      [status, assignedTo, priority, updatedAt, id]
    );
  },

  claimUnassigned(id, staffId, updatedAt) {
    return db.run(
      `
        UPDATE letters
        SET assigned_to = ?,
            status = CASE WHEN status = '${LETTER_STATUSES.NEW}' THEN '${LETTER_STATUSES.REVIEWING}' ELSE status END,
            staff_read_at = COALESCE(staff_read_at, ?),
            updated_at = ?
        WHERE id = ? AND assigned_to IS NULL
      `,
      [staffId, updatedAt, updatedAt, id]
    );
  },

  markStaffRead(id, readAt) {
    return db.run(
      'UPDATE letters SET staff_read_at = COALESCE(staff_read_at, ?) WHERE id = ?',
      [readAt, id]
    );
  },

  forceStaffRead(id, readAt) {
    return db.run(
      'UPDATE letters SET staff_read_at = ? WHERE id = ?',
      [readAt, id]
    );
  },

  markStaffUnread(id) {
    return db.run(
      'UPDATE letters SET staff_read_at = NULL WHERE id = ?',
      [id]
    );
  },

  markStudentRead(id, readAt) {
    return db.run(
      'UPDATE letters SET student_read_at = ? WHERE id = ?',
      [readAt, id]
    );
  },

  touchUpdatedAt(id, updatedAt) {
    return db.run(
      'UPDATE letters SET updated_at = ? WHERE id = ?',
      [updatedAt, id]
    );
  },

  touchStudentActivity(id, at, { status, priority }) {
    return db.run(
      `
        UPDATE letters
        SET status = ?, priority = ?, last_student_activity_at = ?, updated_at = ?
        WHERE id = ?
      `,
      [status, priority, at, at, id]
    );
  },

  touchStaffReply(id, at, { status, assignedTo }) {
    return db.run(
      `
        UPDATE letters
        SET status = ?, assigned_to = ?, last_staff_reply_at = ?, staff_read_at = COALESCE(staff_read_at, ?), updated_at = ?
        WHERE id = ?
      `,
      [status, assignedTo, at, at, at, id]
    );
  },

  deleteById(id) {
    return db.run('DELETE FROM letters WHERE id = ?', [id]);
  },

  async getAnonymousStats() {
    const totals = await db.get(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = '${LETTER_STATUSES.NEW}' THEN 1 ELSE 0 END) AS new_count,
        SUM(CASE WHEN status = '${LETTER_STATUSES.REVIEWING}' THEN 1 ELSE 0 END) AS reviewing_count,
        SUM(CASE WHEN status = '${LETTER_STATUSES.REFERRED}' THEN 1 ELSE 0 END) AS referred_count,
        SUM(CASE WHEN status = '${LETTER_STATUSES.CLOSED}' THEN 1 ELSE 0 END) AS closed_count,
        SUM(CASE WHEN priority = '${LETTER_PRIORITIES.URGENT}' AND status != '${LETTER_STATUSES.CLOSED}' THEN 1 ELSE 0 END) AS open_urgent_count
      FROM letters
    `);

    const byCategoryRaw = await db.all(
      'SELECT category, COUNT(*) AS count FROM letters GROUP BY category ORDER BY count DESC'
    );
    const byMoodRaw = await db.all(
      'SELECT mood, COUNT(*) AS count FROM letters WHERE mood IS NOT NULL GROUP BY mood ORDER BY count DESC'
    );

    return {
      totals: {
        total: Number(totals?.total || 0),
        new: Number(totals?.new_count || 0),
        reviewing: Number(totals?.reviewing_count || 0),
        referred: Number(totals?.referred_count || 0),
        closed: Number(totals?.closed_count || 0),
        openUrgent: Number(totals?.open_urgent_count || 0)
      },
      byCategory: byCategoryRaw.map((r) => ({ category: r.category, count: Number(r.count || 0) })),
      byMood: byMoodRaw.map((r) => ({ mood: r.mood, count: Number(r.count || 0) }))
    };
  }
};
