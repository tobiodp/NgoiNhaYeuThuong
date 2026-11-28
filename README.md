# 🏠 Ngôi Nhà Yêu Thương — Sổ Tay Hướng Dẫn Cài Đặt & Vận Hành

> **Cổng tâm sự học đường ẩn danh, an toàn và đồng hành cùng Thầy/Cô**
>
> Tài liệu này được viết chi tiết từng bước dành cho Thầy/Cô và người mới bắt đầu (kể cả khi máy tính chưa từng cài đặt lập trình hay Node.js).

---

> **⚡ Cách chạy siêu nhanh (Chỉ bấm chuột — Dành cho Thầy/Cô không biết lập trình):**
> 1. Cài đặt **Node.js LTS (`>= 20`)** từ <https://nodejs.org> *(chỉ làm 1 lần)*.
> 2. Bấm đúp chuột vào file **`CHAY_UNG_DUNG.bat`** ngay trong thư mục `ngoi_nha_yeu_thuong_backend`.
> 3. File sẽ tự cài thư viện lần đầu, tự tạo khóa bảo mật `.env`, hỏi tạo tài khoản Admin đầu tiên, rồi **tự động mở trình duyệt web**.
>
> *(Xem bản tóm tắt 1 trang tại [HUONG_DAN_NHANH_CHO_THAY.txt](./HUONG_DAN_NHANH_CHO_THAY.txt), hoặc làm theo các bước dòng lệnh chi tiết bên dưới.)*

---

## Mục lục

1. [Giới thiệu dự án & Tính năng chính](#1-giới-thiệu-dự-án--tính-năng-chính)
2. [Bước 1: Tải và cài đặt Node.js (Bắt buộc)](#2-bước-1-tải-và-cài-đặt-nodejs-bắt-buộc)
3. [Bước 2: Mở thư mục dự án trong Terminal / PowerShell](#3-bước-2-mở-thư-mục-dự-án-trong-terminal--powershell)
4. [Bước 3: Cài đặt thư viện của hệ thống](#4-bước-3-cài-đặt-thư-viện-của-hệ-thống)
5. [Bước 4: Tạo và cấu hình file `.env` (Khóa bảo mật & AI)](#5-bước-4-tạo-và-cấu-hình-file-env-khóa-bảo-mật--ai)
6. [Bước 5: Tạo tài khoản Quản trị viên (Admin) đầu tiên](#6-bước-5-tạo-tài-khoản-quản-trị-viên-admin-đầu-tiên)
7. [Bước 6: Khởi động hệ thống & Bảng các trang sử dụng](#7-bước-6-khởi-động-hệ-thống--bảng-các-trang-sử-dụng)
8. [Xử lý nhanh các lỗi thường gặp trên Windows](#8-xử-ly-nhanh-các-lỗi-thường-gặp-trên-windows)
9. [Cấu trúc thư mục & Cảnh báo an toàn trước khi triển khai thật](#9-cấu-trúc-thư-mục--cảnh-báo-an-toàn-trước-khi-triển-khai-thật)

---

## 1. Giới thiệu dự án & Tính năng chính

**Ngôi Nhà Yêu Thương** là hệ thống web hỗ trợ tâm lý học đường với trọng tâm bảo vệ quyền riêng tư của học sinh và giúp Thầy/Cô theo dõi, phản hồi kịp thời:

- **Hộp thư tâm sự ẩn danh 2 chiều (lưu tự động trên thiết bị):** Học sinh không cần đăng ký tài khoản vẫn có thể gửi chia sẻ ẩn danh và trò chuyện 2 chiều với Thầy/Cô ngay trên trình duyệt thiết bị của mình.
- **Tài khoản học sinh biệt danh (`/student`):** Hỗ trợ học sinh dùng chung máy tính (như phòng tin học hoặc máy tính gia đình) tạo biệt danh riêng để giữ kín lịch sử trò chuyện bằng mật khẩu cá nhân.
- **Chuông thông báo & Trạng thái thư minh bạch:** Học sinh nhìn thấy chuông thông báo 🔔 khi có phản hồi mới và theo dõi được trạng thái xử lý (**Đã gửi → Đã tiếp nhận → Đã xem**).
- **Bạn Lắng Nghe AI (`/ai-chat`) & An toàn khẩn cấp:** Trợ lý AI lắng nghe tâm sự ban đầu, tự động nhận diện dấu hiệu khủng hoảng/tự hại để kịp thời hiển thị đường dây nóng khẩn cấp (`111`, `113`, `115`) và đề xuất kết nối Thầy/Cô.
- **Góc thư giãn (`/relax`) & Hiệu ứng cảm xúc sống động:** Tích hợp trình phát nhạc Lo-fi nhẹ nhàng, bài tập hít thở `4–7–8`, hộp xả stress tự hủy, linh vật Bé Mầm cùng 5 chủ đề thời tiết cảm xúc chuyển động theo tâm trạng.
- **Không gian làm việc Thầy/Cô (`/admin`):** Giao diện 3 cột kiểu Mail + Messenger giúp lọc thư theo mức độ ưu tiên, nhận phụ trách ca, trao đổi 2 chiều với học sinh và quản lý danh sách nhân sự tư vấn.

---

## 2. Bước 1: Tải và cài đặt Node.js (Bắt buộc)

Hệ thống yêu cầu **Node.js phiên bản từ 20 trở lên (`>= 20`)**.

### Dành cho Windows:
1. Mở trình duyệt và truy cập trang chủ chính thức: **<https://nodejs.org>**
2. Nhấn nút tải phiên bản **LTS (Long Term Support)** — đây là bản ổn định nhất (ví dụ `20.x LTS` hoặc `22.x LTS`, file cài đặt có đuôi `.msi`).
3. Mở file `.msi` vừa tải về và bấm **Next → Next → Install → Finish** (giữ nguyên các tùy chọn mặc định, đảm bảo mục *Add to PATH* được chọn).
4. **Đóng tất cả cửa sổ Terminal / PowerShell đang mở** (nếu có) để Windows nhận diện phần mềm mới.

### Dành cho macOS:
1. Truy cập **<https://nodejs.org>** và tải bản **LTS** (đuôi `.pkg`).
2. Mở file `.pkg` và làm theo các bước cài đặt mặc định.

### Kiểm tra sau khi cài đặt:
Mở **PowerShell** (trên Windows: nhấn phím `Windows`, gõ `PowerShell` rồi Enter) hoặc **Terminal** (trên macOS) và gõ lần lượt 2 lệnh:

```powershell
node -v
npm -v
```

Nếu màn hình hiện số phiên bản (ví dụ `v20.x.x` hoặc `v22.x.x` và `10.x.x`) là **đã cài đặt thành công**.

---

## 3. Bước 2: Mở thư mục dự án trong Terminal / PowerShell

1. Nếu thầy/cô nhận dự án dạng file nén (`.zip`), hãy nhấn chuột phải → chọn **Extract All... (Giải nén)** vào một thư mục dễ nhớ (ví dụ `C:\Projects\` hoặc `Downloads\`).
2. Mở thư mục đã giải nén, đi vào bên trong thư mục **`ngoi_nha_yeu_thuong_backend`** (nơi có chứa file `package.json` và `server.js`).
3. **Cách mở nhanh PowerShell đúng thư mục (Windows 10/11):**
   - Nhấn chuột phải vào vùng trống bên trong thư mục `ngoi_nha_yeu_thuong_backend` → chọn **Open in Terminal** (hoặc nhấn vào thanh địa chỉ của File Explorer, gõ `powershell` rồi nhấn **Enter**).
4. Hoặc mở PowerShell bất kỳ rồi dùng lệnh `cd` để chuyển vào thư mục (thay đường dẫn bằng vị trí thực tế trên máy):

```powershell
cd "C:\duong_dan_toi_thu_muc\ngoi_nha_yeu_thuong_backend"
```

---

## 4. Bước 3: Cài đặt thư viện của hệ thống

Tại cửa sổ PowerShell/Terminal đang đứng ở thư mục `ngoi_nha_yeu_thuong_backend`, chạy lệnh:

```powershell
npm install
```

Chờ khoảng 10–30 giây để hệ thống tải và cài đặt đầy đủ các gói thư viện cần thiết.

---

## 5. Bước 4: Tạo và cấu hình file `.env` (Khóa bảo mật & AI)

File `.env` chứa khóa mã hóa dữ liệu tâm sự và cấu hình AI (không gửi kèm khi chia sẻ mã nguồn để bảo mật).

### 5.1. Tạo file `.env` từ file mẫu `.env.example`

Trên Windows PowerShell, chạy lệnh:

```powershell
Copy-Item .env.example .env
```

*(Hoặc trên macOS / Linux dùng lệnh: `cp .env.example .env`)*

### 5.2. Tạo 2 khóa bảo mật ngẫu nhiên (Bắt buộc)

Hệ thống mã hóa nội dung thư bằng AES-256-GCM nên yêu cầu 2 khóa bảo mật đủ độ dài. Thầy/Cô chạy lệnh dưới đây **2 lần** trong PowerShell để sinh 2 chuỗi ngẫu nhiên dài 64 ký tự hex:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> Mỗi lần chạy sẽ in ra một chuỗi gồm 64 ký tự chữ và số. Hãy sao chép chuỗi thứ nhất cho `SESSION_SECRET` và chuỗi thứ hai cho `DATA_ENCRYPTION_KEY`.

### 5.3. Mở file `.env` và điền thông tin

Mở file `.env` bằng **Notepad** (hoặc VS Code):

```powershell
notepad .env
```

Chỉnh sửa theo mẫu sau (thay các giá trị giữ chỗ bằng chuỗi vừa tạo):

```env
NODE_ENV=development
PORT=3000
BASE_URL=http://localhost:3000

# Dán 2 chuỗi 64 ký tự vừa tạo ở bước 5.2 vào đây (2 chuỗi khác nhau)
SESSION_SECRET=dan_chuoi_ngau_nhien_thu_nhat_vao_day
DATA_ENCRYPTION_KEY=dan_chuoi_ngau_nhien_64_ky_tu_hex_thu_hai_vao_day

DATABASE_FILE=./data/app.db
SESSION_DB_FILE=./data/sessions.db
TRUST_PROXY=0

# --- Cấu hình Bạn Lắng Nghe AI ---
# Cách 1 (Mặc định dễ thử nhất - Không cần API Key): đặt AI_PROVIDER=demo
# Cách 2 (Dùng Gemini API thật): đặt AI_PROVIDER=gemini và điền AI_API_KEY
AI_PROVIDER=demo
AI_API_KEY=
AI_MODEL=gemini-3.5-flash-lite
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
```

**Lưu ý khi chọn chế độ AI:**
- **Chạy thử nhanh không cần khóa API:** Đặt `AI_PROVIDER=demo` và để trống `AI_API_KEY`. Hệ thống vẫn hoạt động đầy đủ mọi tính năng, AI trả lời theo kịch bản đồng cảm mẫu và cảnh báo khẩn cấp.
- **Dùng Gemini AI thật:** Lấy khóa từ Google AI Studio, đặt `AI_PROVIDER=gemini`, dán khóa vào `AI_API_KEY=...`, giữ `AI_MODEL=gemini-3.5-flash-lite`.
- **Dùng OpenAI thật:** Đặt `AI_PROVIDER=openai`, dán khóa OpenAI vào `AI_API_KEY=...`, đổi `AI_MODEL=gpt-4o-mini` và đặt `AI_BASE_URL=https://api.openai.com/v1`.

Nhấn **Ctrl + S** để lưu file `.env` rồi đóng Notepad.

---

## 6. Bước 5: Tạo tài khoản Quản trị viên (Admin) đầu tiên

Để bảo mật, giao diện web không cho phép tự đăng ký tài khoản Thầy/Cô từ bên ngoài. Tài khoản đầu tiên được tạo qua dòng lệnh:

```powershell
npm run create-user
```

Hệ thống sẽ lần lượt hỏi 3 thông tin (nhập xong nhấn **Enter**):
1. **Tên đăng nhập:** Ví dụ `thaythuong` hoặc `admin`
2. **Mật khẩu (ít nhất 14 ký tự):** Hệ thống bắt buộc mật khẩu nhân sự dài **tối thiểu 14 ký tự** (ví dụ: `NgoiNhaYeuThuong@2026`).
3. **Vai trò (`admin` / `coordinator` / `responder`):** Gõ `admin` cho tài khoản đầu tiên.

> **Mẹo tiện lợi:** Sau khi đã tạo xong 1 tài khoản `admin` và đăng nhập vào trang `/admin`, thầy/cô có thể vào ngay mục **`👥 Nhân sự`** trên giao diện web để tạo thêm tài khoản cho các Thầy/Cô hoặc chuyên viên tư vấn khác mà không cần gõ lệnh nữa.

---

## 7. Bước 6: Khởi động hệ thống & Bảng các trang sử dụng

### 7.1. Chạy máy chủ (Server)

Trong PowerShell/Terminal (tại thư mục `ngoi_nha_yeu_thuong_backend`), chạy:

```powershell
npm start
```

Khi thấy thông báo máy chủ đang chạy ở cổng `3000` (không có báo lỗi màu đỏ), thầy/cô mở trình duyệt (Chrome, Edge, Safari...) và truy cập các địa chỉ sau:

| Trang | Đường dẫn | Đối tượng & Chức năng |
| :--- | :--- | :--- |
| **Trang chủ Hộp thư** | `http://localhost:3000` | Học sinh gửi tâm sự ẩn danh & theo dõi hộp thư 2 chiều trên thiết bị |
| **Bạn Lắng Nghe AI** | `http://localhost:3000/ai-chat` | Trò chuyện cùng AI, tự động nhận diện khủng hoảng & hiện hotline `111 / 113 / 115` |
| **Tài khoản Học sinh** | `http://localhost:3000/student` | Đăng ký/Đăng nhập bằng biệt danh (hữu ích khi dùng chung máy tính) |
| **Góc Thư giãn** | `http://localhost:3000/relax` | Nghe nhạc Lo-fi, luyện thở `4–7–8`, hộp xả stress tự hủy |
| **Khu vực Thầy/Cô** | `http://localhost:3000/admin` | Đăng nhập bằng tài khoản tạo ở Bước 5 để đọc thư, trả lời 2 chiều & quản lý nhân sự |

### 7.2. Một số lệnh hữu ích khác

- **Dừng server:** Nhấn tổ hợp phím **`Ctrl + C`** tại cửa sổ PowerShell đang chạy server.
- **Chạy chế độ phát triển (tự khởi động lại khi sửa code):**
  ```powershell
  npm run dev
  ```
- **Chạy kiểm tra tự động (Test suite):**
  ```powershell
  npm test
  ```

---

## 8. Xử lý nhanh các lỗi thường gặp trên Windows

1. **Lỗi `'node' is not recognized as an internal or external command`:**
   - Do chưa cài Node.js hoặc vừa cài xong nhưng chưa tắt cửa sổ PowerShell cũ. Hãy **tắt hẳn PowerShell rồi mở lại** (hoặc cài lại Node.js ở Bước 1).
2. **Lỗi `running scripts is disabled on this system` khi gõ `npm ...` trong PowerShell:**
   - Windows đang chặn chạy file script `.ps1`. Chạy lệnh dưới đây **1 lần duy nhất** để cấp quyền cho tài khoản hiện tại:
     ```powershell
     Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
     ```
   - Hoặc chuyển sang dùng **Command Prompt (`cmd`)** để chạy các lệnh `npm`.
3. **Lưu ý khi copy lệnh có dấu `&&` trên Windows PowerShell cũ (5.1):**
   - PowerShell 5.1 không hỗ trợ nối lệnh bằng `&&`. Hãy chạy từng lệnh trên từng dòng riêng, hoặc dùng dấu `;` thay cho `&&`.
4. **Lỗi `EADDRINUSE: address already in use :::3000`:**
   - Cổng `3000` đang bị một cửa sổ khác chạy Node.js chiếm giữ. Hãy tắt cửa sổ server cũ bằng `Ctrl + C`, hoặc đổi `PORT=3001` trong file `.env`.
5. **Lỗi báo thiếu hoặc sai độ dài `DATA_ENCRYPTION_KEY` / `SESSION_SECRET`:**
   - Kiểm tra lại file `.env`: `DATA_ENCRYPTION_KEY` phải là **đúng 64 ký tự hex** (chỉ gồm `0-9` và `a-f`), không có khoảng trắng thừa ở đầu hoặc cuối dòng; `SESSION_SECRET` tối thiểu 32 ký tự.

---

## 9. Cấu trúc thư mục & Cảnh báo an toàn trước khi triển khai thật

### Cấu trúc kiến trúc N-Layer

```text
ngoi_nha_yeu_thuong_backend/
├── server.js                    # Điểm khởi động máy chủ HTTP
├── package.json                 # Khai báo thư viện & các lệnh npm
├── .env.example                 # File cấu hình môi trường mẫu
├── scripts/
│   └── create-user.js           # Công cụ CLI tạo tài khoản nhân sự đầu tiên
├── tests/
│   └── app.test.js              # Bộ kiểm thử tự động
├── public/                      # Tài nguyên tĩnh phía trình duyệt
│   ├── css/                     # Giao diện chủ đạo, góc thư giãn, khu vực quản trị
│   └── js/                      # Hiệu ứng thời tiết, chuông thông báo, nhạc Lo-fi, AI & Admin UI
├── views/                       # Giao diện EJS tách lớp
│   ├── layouts/                 # main.ejs (học sinh), admin.ejs (giáo viên)
│   ├── partials/                # Header, hiệu ứng nền, modal, footer
│   └── pages/                   # index, ai-chat, student, relax, admin-login, admin-dashboard...
└── src/
    ├── app.js                   # Khởi tạo Express, session, bảo mật Helmet/CSRF & routes
    ├── constants/               # Hằng số vai trò, trạng thái thư, bảo mật, AI, đường dẫn
    ├── config/                  # Đọc cấu hình .env & khởi tạo SQLite
    ├── repositories/            # Truy vấn CSDL (users, letters, messages, audit logs)
    ├── services/                # Mã hóa AES-256, kiểm duyệt an toàn, auth, xử lý thư, AI, audit
    ├── middlewares/             # Kiểm tra đăng nhập, CSRF, giới hạn tốc độ (rate limit), xử lý lỗi
    ├── controllers/             # Tiếp nhận request & điều phối dữ liệu cho view/API
    └── routes/                  # Định tuyến trang web & API (/api/letters, /api/admin, /api/ai...)
```

### ⚠️ CẢNH BÁO — CHƯA ĐƯỢC MỞ CÔNG KHAI CHO HỌC SINH KHI CHƯA HOÀN TẤT THẨM ĐỊNH

- **Chỉ dùng bản này để chạy thử nội bộ (`localhost`) và minh họa.** Trước khi mở trên Internet cho học sinh thật sử dụng, nhà trường bắt buộc phải cấu hình chạy qua **HTTPS**, đổi `NODE_ENV=production` và `TRUST_PROXY=true` (nếu đứng sau reverse proxy), thiết lập quy trình sao lưu cơ sở dữ liệu (`./data/`), và có quy trình trực phản hồi khẩn cấp ngoài đời thực của Ban tư vấn tâm lý học đường.
- Không chia sẻ file `.env` hay thư mục `./data/` lên mạng công cộng (GitHub, Google Drive công khai...).
