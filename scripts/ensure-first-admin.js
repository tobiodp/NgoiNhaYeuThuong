import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { db, initDatabase } from '../src/config/database.config.js';
import { VALIDATION_LIMITS } from '../src/constants/index.js';
import { userRepository } from '../src/repositories/user.repository.js';
import { authService } from '../src/services/auth.service.js';

await initDatabase();

const existingStaff = await userRepository.listAllStaff();
if (existingStaff.length > 0) {
  console.log(`[OK] Đã có sẵn ${existingStaff.length} tài khoản Thầy/Cô (${existingStaff[0].username}). Bỏ qua bước tạo admin đầu tiên.`);
  await db.close();
  process.exit(0);
}

console.log('');
console.log('==============================================================');
console.log('  THIẾT LẬP TÀI KHOẢN QUẢN TRỊ VIÊN (ADMIN) ĐẦU TIÊN');
console.log('==============================================================');
console.log('Hệ thống chưa có tài khoản Thầy/Cô nào. Thầy/Cô hãy tạo 1 tài');
console.log('khoản để đăng nhập vào trang Quản trị (/admin).');
console.log('');

const rl = readline.createInterface({ input, output });
try {
  let username = (await rl.question('1. Nhập tên đăng nhập (nhấn Enter để dùng mặc định "admin"): ')).trim();
  if (!username) {
    username = 'admin';
  }

  let password = '';
  while (password.length < VALIDATION_LIMITS.STAFF_PASSWORD_MIN) {
    password = await rl.question(
      `2. Nhập mật khẩu (tối thiểu ${VALIDATION_LIMITS.STAFF_PASSWORD_MIN} ký tự, ví dụ NgoiNhaYeuThuong@2026): `
    );
    if (password.length < VALIDATION_LIMITS.STAFF_PASSWORD_MIN) {
      console.log(
        `   [!] Mật khẩu hiện mới có ${password.length} ký tự, cần ít nhất ${VALIDATION_LIMITS.STAFF_PASSWORD_MIN} ký tự. Vui lòng nhập lại.`
      );
    }
  }

  const created = await authService.createStaffUser({
    username,
    password,
    role: 'admin'
  });

  console.log('');
  console.log(`[OK] Đã tạo thành công tài khoản Quản trị: "${created.username}" (vai trò: ${created.role})`);
  console.log('     Thầy/Cô hãy ghi nhớ tên đăng nhập và mật khẩu này để đăng nhập vào mục /admin.');
  console.log('');
} catch (err) {
  console.error('[LỖI] Không thể tạo tài khoản Admin đầu tiên:', err.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await db.close();
}
