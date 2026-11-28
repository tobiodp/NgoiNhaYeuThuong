import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { db, initDatabase } from '../src/config/database.config.js';
import { STAFF_ROLES, VALIDATION_LIMITS } from '../src/constants/index.js';
import { authService } from '../src/services/auth.service.js';

await initDatabase();

const rl = readline.createInterface({ input, output });
try {
  const username = (await rl.question('Tên đăng nhập: ')).trim();
  const password = await rl.question(`Mật khẩu (ít nhất ${VALIDATION_LIMITS.STAFF_PASSWORD_MIN} ký tự): `);
  const role = (await rl.question(`Vai trò (${STAFF_ROLES.join('/')}): `)).trim();
  const created = await authService.createStaffUser({ username, password, role });
  console.log(`Đã tạo tài khoản ${created.username} với vai trò ${created.role}.`);
} catch (err) {
  console.error('Không thể tạo tài khoản:', err.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await db.close();
}
