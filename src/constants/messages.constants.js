import { VALIDATION_LIMITS } from './security.constants.js';

export const APP_MESSAGES = Object.freeze({
  CSRF_INVALID: 'Phiên bảo mật không hợp lệ. Hãy tải lại trang và thử lại.',
  AUTH_REQUIRED: 'Vui lòng đăng nhập.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  INVALID_LOGIN_INPUT: 'Thông tin đăng nhập không hợp lệ.',
  INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  SESSION_CREATE_FAILED: 'Không thể tạo phiên đăng nhập.',
  USERNAME_INVALID: `Tên đăng nhập phải dài ${VALIDATION_LIMITS.USERNAME_MIN}-${VALIDATION_LIMITS.USERNAME_MAX} ký tự, chỉ gồm chữ, số, ., _, -.`,
  STAFF_PASSWORD_SHORT: `Mật khẩu nhân sự cần ít nhất ${VALIDATION_LIMITS.STAFF_PASSWORD_MIN} ký tự.`,
  STUDENT_PASSWORD_SHORT: `Mật khẩu học sinh cần ít nhất ${VALIDATION_LIMITS.STUDENT_PASSWORD_MIN} ký tự.`,
  PASSWORD_TOO_LONG: `Mật khẩu không được vượt quá ${VALIDATION_LIMITS.PASSWORD_MAX} ký tự.`,
  NICKNAME_INVALID: `Biệt danh không hợp lệ (tối đa ${VALIDATION_LIMITS.NICKNAME_MAX} ký tự).`,
  USERNAME_EXISTS: 'Tên đăng nhập đã tồn tại. Vui lòng chọn tên khác.',
  ROLE_INVALID: 'Vai trò không hợp lệ.',

  RATE_LIMIT_PUBLIC: 'Bạn đã gửi nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau.',
  RATE_LIMIT_LOGIN: 'Đăng nhập tạm thời bị giới hạn. Vui lòng thử lại sau.',
  RATE_LIMIT_LOOKUP: 'Bạn đã tra cứu quá nhiều lần trong thời gian ngắn. Vui lòng thử lại sau.',
  RATE_LIMIT_AI: 'Bạn đang trò chuyện khá nhanh. Hãy hít thở một nhịp rồi thử lại sau ít phút nhé.',

  CATEGORY_INVALID: 'Vui lòng chọn chủ đề phù hợp.',
  LETTER_LENGTH_INVALID: `Nội dung cần từ ${VALIDATION_LIMITS.LETTER_MIN} đến ${VALIDATION_LIMITS.LETTER_MAX.toLocaleString('vi-VN')} ký tự.`,
  REPLY_LENGTH_INVALID: `Nội dung phản hồi cần từ ${VALIDATION_LIMITS.REPLY_MIN} đến ${VALIDATION_LIMITS.REPLY_MAX.toLocaleString('vi-VN')} ký tự.`,
  CONTACT_INVALID: `Thông tin liên hệ không hợp lệ (tối đa ${VALIDATION_LIMITS.CONTACT_MAX} ký tự).`,
  MOOD_INVALID: 'Trạng thái cảm xúc không hợp lệ.',
  SUPPORT_NEED_INVALID: 'Mong muốn hỗ trợ không hợp lệ.',
  STRESS_LEVEL_INVALID: `Mức độ căng thẳng phải từ ${VALIDATION_LIMITS.STRESS_MIN} đến ${VALIDATION_LIMITS.STRESS_MAX}.`,

  LETTER_CREATED_SUCCESS: 'Chia sẻ của em đã được gửi vào hộp thư. Website này không có nhân viên trực 24/7; nếu em đang gặp nguy hiểm, hãy tìm người lớn đáng tin cậy ngay.',
  LETTER_CREATED_CRISIS: 'Hệ thống nhận thấy em có thể đang ở trong tình huống rất khó khăn hoặc có nguy cơ mất an toàn. Tâm sự của em đã được đánh dấu KHẨN CẤP để thầy cô ưu tiên xem, nhưng hộp thư không trực 24/7 — hãy gọi ngay 111, 113, 115 hoặc tìm người lớn đáng tin cậy ở gần em lúc này.',

  SECRET_CODE_INVALID: 'Mã hộp thư bí mật không đúng định dạng.',
  LETTER_NOT_FOUND: 'Không tìm thấy yêu cầu phù hợp.',
  LETTER_NOT_ASSIGNED: 'Yêu cầu này chưa được phân công cho tài khoản của bạn.',
  STATUS_INVALID: 'Trạng thái không hợp lệ.',
  PRIORITY_INVALID: 'Mức độ ưu tiên không hợp lệ.',
  ASSIGN_FORBIDDEN: 'Chỉ điều phối viên hoặc quản trị viên mới được phân công.',
  ASSIGNEE_INVALID: 'Tài khoản nhận phân công không hợp lệ.',
  LETTER_ALREADY_CLAIMED: 'Yêu cầu này vừa được thầy/cô khác tiếp nhận hỗ trợ.',
  CANNOT_DISABLE_SELF: 'Bạn không thể tự khóa tài khoản đang đăng nhập.',
  STAFF_NOT_FOUND: 'Không tìm thấy tài khoản nhân sự.',
  STAFF_CREATED_SUCCESS: 'Đã tạo tài khoản nhân sự mới.',

  AI_MESSAGE_INVALID: `Tin nhắn cần từ ${VALIDATION_LIMITS.AI_MESSAGE_MIN} đến ${VALIDATION_LIMITS.AI_MESSAGE_MAX} ký tự.`,
  AI_HISTORY_EMPTY: 'Chưa có nội dung cuộc trò chuyện để chuyển cho thầy cô.',
  AI_PROVIDER_UNAVAILABLE: 'Trợ lý AI đang bận kết nối. Em vẫn có thể gửi tâm sự trực tiếp qua hộp thư cho thầy cô nhé.',
  AI_CRISIS_APPENDIX: 'Nếu em đang cảm thấy muốn làm đau bản thân hoặc không an toàn ngay lúc này, em đừng giữ một mình nhé. Hãy tìm người lớn đáng tin cậy bên cạnh hoặc gọi miễn phí 111 (Bảo vệ Trẻ em), 113 (Công an) hoặc 115 (Cấp cứu) ngay bây giờ.',

  DIARY_TITLE_INVALID: 'Tiêu đề nhật ký cần từ 1 đến 120 ký tự.',
  DIARY_BODY_INVALID: 'Nội dung nhật ký cần từ 5 đến 5.000 ký tự.',
  DIARY_DATE_INVALID: 'Ngày nhật ký không đúng định dạng YYYY-MM-DD.',
  DIARY_PAPER_INVALID: 'Mẫu giấy sổ tay không hợp lệ.',
  DIARY_NOT_FOUND: 'Không tìm thấy trang nhật ký phù hợp.',

  ASSESSMENT_INVALID_TEST: 'Bài tự đánh giá không hợp lệ.',
  ASSESSMENT_ANSWERS_INVALID: 'Vui lòng hoàn thành đầy đủ tất cả các câu hỏi trước khi xem kết quả.',
  ASSESSMENT_RESULT_NOT_FOUND: 'Không tìm thấy kết quả đánh giá cần chia sẻ.',

  NOT_FOUND: 'Không tìm thấy tài nguyên yêu cầu.',
  GENERIC_SERVER_ERROR: 'Đã có lỗi hệ thống. Vui lòng thử lại hoặc liên hệ người phụ trách.'
});
