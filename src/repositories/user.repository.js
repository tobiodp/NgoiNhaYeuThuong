import { db } from '../config/database.config.js';
import { ASSIGNABLE_ROLES, STAFF_ROLES } from '../constants/index.js';

export const userRepository = {
  findByUsername(username) {
    return db.get(
      'SELECT id, username, nickname, password_hash, role, active, created_at FROM users WHERE LOWER(username) = LOWER(?)',
      [username]
    );
  },

  findById(id) {
    return db.get(
      'SELECT id, username, nickname, role, active, created_at FROM users WHERE id = ?',
      [id]
    );
  },

  async create({ id, username, nickname, passwordHash, role, createdAt }) {
    await db.run(
      'INSERT INTO users(id, username, nickname, password_hash, role, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
      [id, username, nickname || null, passwordHash, role, createdAt]
    );
    return this.findById(id);
  },

  listAssignableStaff() {
    const placeholders = ASSIGNABLE_ROLES.map(() => '?').join(', ');
    return db.all(
      `SELECT id, username, nickname, role, active FROM users WHERE role IN (${placeholders}) AND active = 1 ORDER BY username`,
      [...ASSIGNABLE_ROLES]
    );
  },

  listAllStaff() {
    const placeholders = STAFF_ROLES.map(() => '?').join(', ');
    return db.all(
      `SELECT id, username, nickname, role, active, created_at FROM users WHERE role IN (${placeholders}) ORDER BY role, username`,
      [...STAFF_ROLES]
    );
  },

  setActive(id, active) {
    return db.run(
      'UPDATE users SET active = ? WHERE id = ?',
      [active ? 1 : 0, id]
    );
  }
};
