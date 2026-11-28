import { db } from '../config/database.config.js';
import { VALIDATION_LIMITS } from '../constants/index.js';

export const messageRepository = {
  create(data) {
    return db.run(
      `
        INSERT INTO letter_messages (
          id, letter_id, sender_type, sender_id, is_internal,
          body_cipher, body_iv, body_tag, read_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        data.id,
        data.letter_id,
        data.sender_type,
        data.sender_id ?? null,
        data.is_internal ?? 0,
        data.body_cipher,
        data.body_iv,
        data.body_tag,
        data.read_at ?? null,
        data.created_at
      ]
    );
  },

  listByLetterId(letterId, { includeInternal = false } = {}) {
    const internalClause = includeInternal ? '' : 'AND m.is_internal = 0';
    return db.all(
      `
        SELECT m.id, m.letter_id, m.sender_type, m.sender_id, m.is_internal,
               m.body_cipher, m.body_iv, m.body_tag, m.read_at, m.created_at,
               u.username AS sender_username, u.role AS sender_role
        FROM letter_messages m
        LEFT JOIN users u ON u.id = m.sender_id
        WHERE m.letter_id = ? ${internalClause}
        ORDER BY m.created_at ASC, m.id ASC
      `,
      [letterId]
    );
  },

  async listPageByLetterId(letterId, { includeInternal = false, beforeId = null, limit = VALIDATION_LIMITS.MESSAGE_PAGE_DEFAULT } = {}) {
    const internalClause = includeInternal ? '' : 'AND m.is_internal = 0';
    const fetchLimit = limit + 1;
    let rawRows = [];

    if (beforeId) {
      const cursor = await db.get(
        'SELECT id, created_at FROM letter_messages WHERE id = ? AND letter_id = ?',
        [beforeId, letterId]
      );
      if (!cursor) {
        return { rows: [], hasMore: false };
      }

      rawRows = await db.all(
        `
          SELECT m.id, m.letter_id, m.sender_type, m.sender_id, m.is_internal,
                 m.body_cipher, m.body_iv, m.body_tag, m.read_at, m.created_at,
                 u.username AS sender_username, u.role AS sender_role
          FROM letter_messages m
          LEFT JOIN users u ON u.id = m.sender_id
          WHERE m.letter_id = ? ${internalClause}
            AND (m.created_at < ? OR (m.created_at = ? AND m.id < ?))
          ORDER BY m.created_at DESC, m.id DESC
          LIMIT ?
        `,
        [letterId, cursor.created_at, cursor.created_at, cursor.id, fetchLimit]
      );
    } else {
      rawRows = await db.all(
        `
          SELECT m.id, m.letter_id, m.sender_type, m.sender_id, m.is_internal,
                 m.body_cipher, m.body_iv, m.body_tag, m.read_at, m.created_at,
                 u.username AS sender_username, u.role AS sender_role
          FROM letter_messages m
          LEFT JOIN users u ON u.id = m.sender_id
          WHERE m.letter_id = ? ${internalClause}
          ORDER BY m.created_at DESC, m.id DESC
          LIMIT ?
        `,
        [letterId, fetchLimit]
      );
    }

    const hasMore = rawRows.length > limit;
    const rows = rawRows.slice(0, limit).reverse();
    return { rows, hasMore };
  },

  async countByLetterId(letterId, { includeInternal = false } = {}) {
    const internalClause = includeInternal ? '' : 'AND is_internal = 0';
    const row = await db.get(
      `SELECT COUNT(*) AS cnt FROM letter_messages WHERE letter_id = ? ${internalClause}`,
      [letterId]
    );
    return Number(row?.cnt || 0);
  },

  markReadBySenderType(letterId, senderType, readAt) {
    return db.run(
      `
        UPDATE letter_messages
        SET read_at = ?
        WHERE letter_id = ? AND sender_type = ? AND is_internal = 0 AND read_at IS NULL
      `,
      [readAt, letterId, senderType]
    );
  }
};
