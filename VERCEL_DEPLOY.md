# 🚀 Hướng Dẫn Deploy Lên Vercel — MaxClaude UI Clone

Dự án MaxClaude UI Clone đã được tối ưu hóa toàn diện cho việc deploy lên **Vercel** bằng các câu lệnh build tự động tích hợp Prisma và cơ chế copy tài nguyên linh hoạt.

---

## 📌 1. Lưu ý quan trọng về SQLite trên Serverless

Mặc định dự án đang sử dụng **SQLite** (`file:./dev.db`) để lưu trữ dữ liệu cục bộ:
* Trên **Vercel**, hệ thống chạy dưới dạng **Serverless Functions** (không lưu trạng thái - ephemeral storage) và ổ đĩa là chỉ đọc (read-only) ngoại trừ thư mục `/tmp`.
* Do đó, nếu giữ nguyên SQLite: dữ liệu ghi mới (như tạo chat, đăng ký user mới) sẽ **bị xóa** mỗi khi Serverless Function khởi động lại hoặc chuyển vùng.

### 👉 Giải pháp tối ưu khi lên Producton (Khuyên dùng):
Để ứng dụng hoạt động 100% hoàn hảo và lưu trữ vĩnh viễn dữ liệu, bạn nên chuyển sang một Cloud Database thực tế (như **PostgreSQL** của Neon, Supabase, hoặc Vercel Postgres):

1. **Sửa file `prisma/schema.prisma`**:
   ```prisma
   datasource db {
     provider = "postgresql" // Đổi từ "sqlite" thành "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. **Cập nhật biến môi trường `DATABASE_URL`** trỏ tới PostgreSQL của bạn (ví dụ: `postgres://user:pass@ep-host.region.aws.neon.tech/dbname`).
3. Chạy `npx prisma db push` hoặc deploy trực tiếp để đồng bộ bảng dữ liệu.

---

## 🛠 2. Các biến môi trường cần cấu hình trên Vercel

Khi deploy dự án lên Vercel, hãy thêm các Environment Variables sau trong tab **Settings -> Environment Variables**:

| Tên biến | Mô tả | Giá trị ví dụ |
| :--- | :--- | :--- |
| `DATABASE_URL` | Đường dẫn kết nối database | `file:./dev.db` (nếu dùng SQLite) hoặc URL PostgreSQL |
| `SESSION_SECRET` | Khóa bảo mật mã hóa session cookie | `mot_chuoi_random_va_sieu_bao_mat_cua_rieng_ban_12345` |

---

## 🏗 3. Cách Deploy Lên Vercel

### Cách 1: Kết nối trực tiếp qua GitHub/GitLab (Khuyên dùng)
1. Push toàn bộ mã nguồn của bạn lên một repository riêng (GitHub, GitLab, hoặc Bitbucket).
2. Truy cập vào dashboard [Vercel](https://vercel.com/) -> Click **Add New** -> **Project**.
3. Import repo vừa push.
4. Ở phần cấu hình:
   * **Framework Preset**: Chọn `Next.js`.
   * **Build and Output Settings**: Giữ mặc định (hệ thống sẽ tự chạy câu lệnh `prisma generate && next build` đã cấu hình trong `package.json`).
5. Thêm các biến môi trường tại mục **Environment Variables**.
6. Click **Deploy**.

### Cách 2: Deploy qua Vercel CLI (Nhanh chóng)
Nếu bạn đã cài đặt Vercel CLI trên máy tính cá nhân:
```bash
# Cài đặt CLI nếu chưa có
npm install -g vercel

# Đăng nhập và deploy
vercel login
vercel
```

---

## 🔥 4. Những cải tiến đã tối ưu hóa cho Vercel trong bản build này
* **Tự động hóa sinh Prisma Client**: File `package.json` đã được cài đặt tự động gọi `prisma generate` trước khi Next.js build.
* **Cơ chế nén file tĩnh (Conditional Build Copy)**: Khắc phục triệt để lỗi crash build khi chạy trên môi trường Vercel (nơi thư mục `.next/standalone` không tồn tại do Vercel đóng gói riêng). Các lệnh sao chép được cấu hình để hoạt động mượt mà trên cả máy ảo cục bộ lẫn Vercel Cloud Serverless.
* **Mã hóa Auth & Fonts chuẩn 100%**: Đảm bảo toàn bộ 7 Font chữ thực tế của Claude (`Anthropic Sans/Serif`) và SVG 11-spoke Logo hiển thị sắc nét, load mượt mà với mã phản hồi 200 OK.
