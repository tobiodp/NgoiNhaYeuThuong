import { db } from '../config/database.config.js';

export const auditRepository = {
  insert({ userId, action, targetId, detail, createdAt }) {
    return db.run(
      'INSERT INTO audit_logs(user_id, action, target_id, detail, created_at) VALUES (?, ?, ?, ?, ?)',
      [userId, action, targetId, detail, createdAt]
    );
  }
};
