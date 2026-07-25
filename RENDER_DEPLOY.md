# 🚀 Hướng Dẫn Deploy Lên Render.com — MaxClaude UI Clone

Deploy dự án MaxClaude UI Clone lên **Render** là một lựa chọn tuyệt vời vì Render hỗ trợ **Persistent Disk (Ổ đĩa lưu trữ vĩnh viễn)**. Điều này giúp bạn tiếp tục sử dụng database **SQLite** một cách an toàn và không lo bị mất dữ liệu (tin nhắn, tài khoản user) khi server khởi động lại hoặc deploy phiên bản mới!

Chúng tôi đã chuẩn bị sẵn file cấu hình tự động **`render.yaml` (Blueprint)** để bạn deploy chỉ trong vài giây.

---

## 💎 1. Điểm nổi bật khi deploy lên Render bằng Blueprint
* **Lưu trữ dữ liệu SQLite vĩnh viễn**: Nhờ cơ chế liên kết ổ cứng persistent disk gắn vào `/data`, file database `dev.db` sẽ được bảo toàn 100%.
* **Tự sinh Session Secret bảo mật**: Render sẽ tự động sinh mã ngẫu nhiên cho biến môi trường `SESSION_SECRET`.
* **Tự động khởi tạo database khi khởi động**: Lệnh chạy khởi động `npx prisma db push --accept-data-loss` sẽ tự động tạo bảng cấu trúc SQLite trên ổ đĩa vĩnh viễn trước khi khởi động máy chủ Next.js.
* **Khởi chạy chuẩn Node.js Standalone**: Tận dụng tính năng standalone của Next.js để giảm thiểu RAM tiêu thụ, tối ưu tốc độ phản hồi trên Render.

---

## 🛠 2. Hướng dẫn các bước Deploy cực nhanh

### Bước 1: Đưa mã nguồn lên GitHub/GitLab
1. Push toàn bộ mã nguồn dự án của bạn (đã giải nén từ ZIP hoặc clone từ Git) lên một repository riêng tư hoặc công khai của bạn trên GitHub.

### Bước 2: Deploy qua Render Blueprint (Khuyên dùng)
1. Đăng nhập vào trang quản trị [Render.com](https://render.com/).
2. Click chọn nút **New +** ở góc trên bên phải -> Chọn **Blueprint**.
3. Kết nối với tài khoản GitHub của bạn và chọn repository chứa dự án này.
4. Đặt tên cho Blueprint Instance của bạn (ví dụ: `maxclaude-portal`).
5. Render sẽ tự động đọc file `render.yaml` và thiết lập:
   * **Dịch vụ**: Web Service chạy Node.js.
   * **Cơ chế Build**: Tự động chạy `npm install --legacy-peer-deps && npx prisma generate && npm run build` để khởi tạo Prisma Client, sau đó build Next.js.
   * **Lệnh Khởi Động**: `npx prisma db push --accept-data-loss && node .next/standalone/server.js` để tự động tạo cấu trúc SQLite trên đĩa và chạy server.
   * **Persistent Disk**: Tạo ổ đĩa ảo dung lượng 1GB gắn vào `/data`.
   * **Biến môi trường**:
     * `DATABASE_URL` tự động trỏ đến `file:/data/dev.db` (trên ổ đĩa vĩnh viễn).
     * `SESSION_SECRET` tự động sinh mã bí mật siêu an toàn.
6. Click **Approve** (hoặc **Apply**) để Render tiến hành xây dựng và kích hoạt ứng dụng của bạn.

---

## ⚙️ 3. Cấu hình thủ công (Nếu không dùng Blueprint)

Nếu bạn muốn tạo thủ công một dịch vụ **Web Service** trên Render thay vì dùng Blueprint, hãy cấu hình theo các thông số sau:

1. **Environment**: `Node`
2. **Build Command**: `npm install --legacy-peer-deps && npx prisma generate && npm run build`
3. **Start Command**: `npx prisma db push --accept-data-loss && node .next/standalone/server.js`
4. **Environment Variables**:
   * `DATABASE_URL` = `file:/data/dev.db`
   * `SESSION_SECRET` = (Nhập một chuỗi ký tự bí mật bất kỳ)
5. **Advanced -> Persistent Disk**:
   * **Name**: `sqlite-data`
   * **Mount Path**: `/data`
   * **Size**: `1 GiB` (mức miễn phí hoặc thấp nhất là dư sức lưu trữ hàng triệu tin nhắn).

---

## 📈 4. Nâng cấp lên Database online lớn hơn
Nếu dự án của bạn phát triển lớn mạnh và cần phục vụ hàng ngàn người dùng cùng lúc, bạn có thể dễ dàng chuyển đổi sang PostgreSQL trực tuyến (ví dụ: Neon, Supabase, hoặc Render PostgreSQL):
1. Đổi `provider = "postgresql"` trong `prisma/schema.prisma`.
2. Thay đổi biến môi trường `DATABASE_URL` trên Render thành đường dẫn PostgreSQL của bạn (ví dụ: `postgres://...`).
3. Render sẽ tự động chuyển đổi và kết nối mượt mượt!
