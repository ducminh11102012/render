# 📦 PROJECT CONTEXT — MaxClaude UI Clone (Tiếp tục từ session trước)

## 🎯 Mục tiêu
Clone UI Claude.ai 101% bằng cách **dùng asset thật** từ ZIP upload (`upload/claude_src/`), không phải tự dựng.

## 🛠 Tech Stack
- **Framework**: Next.js 16.1.3 (App Router, Turbopack) + TypeScript + Prisma + SQLite
- **Auth**: Session cookie (`cm_session`, HMAC) + Scrypt
- **Port**: 3000 (Caddy proxy `*.space-z.ai`)
- **Project root**: `/home/z/my-project/`

## 📂 Cấu trúc quan trọng
```
/home/z/my-project/
├── upload/claude_src/              ← ZIP đã giải nén, asset thật của Claude.ai
│   ├── claude.ai/new.html          ← HTML gốc (build-id f6ef4b92e, 2026-07)
│   └── assets-proxy.anthropic.com/claude-ai/v2/assets/v1/
│       ├── c6a992d55-YxAgqGyG.css  ← CSS chính (1.5MB, có tất cả --cds-* tokens)
│       ├── cc27851ad-DDVos-BJ.woff2 ← Anthropic Sans (118KB)
│       ├── c66fc489e-2VcCjn5t.woff2 ← Anthropic Serif (165KB)
│       ├── c0f671921-_JGacpB2.woff2 ← Anthropicons (90KB, icon font)
│       └── shared-*.css (12 files)  ← CSS phụ
├── public/fonts/                   ← ĐÃ COPY 7 fonts (Sans/Serif/Mono + italic variants + Anthropicons)
├── public/icons/                   ← ĐÃ COPY logo SVG + PNG 16/32/apple-touch
├── public/images/claude/           ← app_icon.png
├── src/
│   ├── app/
│   │   ├── globals.css             ← Đã inject @font-face + tokens từ claude.ai
│   │   ├── layout.tsx
│   │   ├── chat/ChatClient.tsx     ← Chat chính (sidebar + welcome + composer + SSE)
│   │   ├── signin/ + signup/       ← Auth pages
│   │   ├── dashboard/DashboardClient.tsx
│   │   └── admin/AdminClient.tsx
│   └── components/ClaudeLogo.tsx   ← Đã sửa dùng SVG path 11-spoke thật
└── scripts/start-and-test.sh
```

## 🎨 Design Tokens (đã extract 1:1 từ CSS gốc)
```css
/* Brand */
--cds-clay: #d97757;
--cds-clay-emphasized: #c6613f;

/* Grayscale (cds-gray-0..900, đậm dần) */
--cds-gray-20: #f9f9f7;  /* sidebar bg */
--cds-gray-100: #e1e0d9; /* borders */

/* Page bg */
--claude-bg-page: #f5f4ef;

/* Fonts (đã đăng ký @font-face trong globals.css) */
--font-anthropic-sans: "Anthropic Sans", system-ui, ...;
--font-anthropic-serif: "Anthropic Serif", Georgia, ...;
--claude-font-icons: "Anthropicons-Variable";
```

## 🖼 Logo 11-spoke thật (đã cài)
File `public/icons/claude-logo.svg` chứa SVG 248×248 với path 11-cạnh màu `#D97757`.
Component `ClaudeLogo.tsx` đã update:
- `container=true` (default): rounded square màu clay + star trắng bên trong (sidebar/auth)
- `container=false`: star clay trần (welcome screen)

## ✅ ĐÃ HOÀN THÀNH trong session này

1. **Extract asset thật** từ `upload/claude_src/`:
   - 7 file WOFF2 → `public/fonts/`
   - Logo SVG + PNG icons → `public/icons/`
   - Đăng ký `@font-face` trong `globals.css` cho Anthropic Sans/Serif/Mono/Anthropicons

2. **Fix Logo**: bỏ asterisk `*` bằng SVG path 11-spoke thật của Claude

3. **Fix Sidebar items** theo thứ tự Claude thật:
   - New chat → Chats → Projects → (Products: Design) → Recents
   - Bỏ Artifacts / Code / Customize / Upgrade pill

4. **Fix Dual input**: bỏ inline composer ở WelcomeState, chỉ giữ composer ở bottom (như Claude thật)

5. **Fix Model selector**:
   - Thêm `MODEL_LABELS` map: `claude-sonnet-4-5` → "Claude Sonnet 4.5", v.v.
   - Function `modelLabel(p)` translate model ID → tên chuẩn
   - Bỏ text "Sonnet 5 High" sai

6. **Fix Signin/Signup heading**: chuyển serif → sans-serif (Claude thật dùng sans)

## ⚠️ VẤN ĐỀ ĐANG GẶP (cần xử lý tiếp)

**Dev server chạy OK** (curl `http://localhost:3000/chat` trả 200) nhưng **`agent-browser` không kết nối được** — báo `net::ERR_CONNECTION_REFUSED` dù server listen trên port 3000. Đã thử `127.0.0.1`, restart browser session, vẫn fail. Cần verify screenshots mới.

**Có 1 lỗi TypeScript tồn tại** (không liên quan UI):
```
src/app/dashboard/page.tsx(26,9): error TS2322: Type 'string' is not assignable to type '"user" | "admin"'.
```

## 🔜 TODO TIẾP THEO

1. **Fix agent-browser connection** để chụp lại screenshots verify
2. **Kiểm tra font rendering** — mở DevTools Network tab xem `/fonts/AnthropicSans.woff2` có load 200 không
3. **So sánh screenshot với Claude.ai thật** bằng VLM (z-ai vision) — chạy cùng prompt cho cả 2 ảnh
4. **Tinh chỉnh thêm** nếu VLM báo chênh:
   - Composer shadow/border có thể cần điều chỉnh
   - Suggestion cards spacing
   - Sidebar header (logo + "Claude" text + search + close buttons)
5. **Fix lỗi TypeScript** ở `dashboard/page.tsx` line 26

## 📋 Lệnh hữu ích

```bash
# Start dev server
cd /home/z/my-project && npm run dev

# TypeScript check (skip examples/skills)
cd /home/z/my-project && npx tsc --noEmit 2>&1 | grep -v "examples/\|skills/"

# Chụp màn hình
agent-browser set viewport 1440 900
agent-browser open http://localhost:3000/chat
agent-browser wait --load networkidle
agent-browser screenshot /home/z/my-project/download/screenshots/X.png

# Phân tích screenshot bằng VLM
z-ai vision -p "Describe layout, colors, fonts, logo, sidebar. Compare to real Claude.ai" \
  -i "/home/z/my-project/download/screenshots/X.png"

# Restart browser session nếu lỗi connection
agent-browser close && sleep 2 && agent-browser open http://127.0.0.1:3000/chat
```

## 🎯 Success Criteria
- VLM phân tích screenshot mới báo: "This looks like the real Claude.ai" (không phải "custom-built version")
- Tất cả 5 pages (chat / signin / signup / dashboard / admin) render đúng font Anthropic
- Logo 11-spoke hiển thị đúng ở sidebar header + welcome screen + auth pages
- Model selector hiện "Claude Sonnet 4.5" (không phải "Sonnet 5 High")
- Welcome page chỉ có 1 composer (ở bottom), không còn dual input

---

**Ngôn ngữ giao tiếp với user**: Tiếng Việt (phong cách thoải mái, ngắn gọn). User là người Việt.

**Lưu ý quan trọng**: User cực kỳ muốn "101% giống Claude thật" — phải đào sâu asset gốc, dùng SVG/icon/font thật, không tự chế. Nếu thấy asset nào trong `upload/claude_src/` chưa dùng thì extract thêm.
