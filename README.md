# GIẢI ESPORTS TFT MOBILE — DAINAM GAMES 2026

Ứng dụng web tính điểm giải đấu TFT (Đấu Trường Chân Lý) tích hợp sẵn danh sách chính thức **37 VĐV · 5 bảng đấu A–E** của **DAINAM GAMES 2026 (Đại học Đại Nam · DNU Esports Club)**, tối ưu deploy 1-click trên **Vercel** và đồng bộ trực tiếp qua **Supabase**.

## Thể thức mặc định (tùy chỉnh linh hoạt)
- **Thang điểm trận:** Top 1 → 8 tương ứng `8 - 7 - 6 - 5 - 4 - 3 - 2 - 1` điểm *(bảng 7 người nhận `8 → 2` điểm)*.
- **Vòng 1 (37 VĐV · 5 bảng `A < B < C < D < E`):** Bảng A, B (8 VĐV) · Bảng C, D, E (7 VĐV). Đấu 4 trận, lấy **Top 32 tổng điểm** vào Vòng 2.
- **Vòng 2 (32 VĐV · 4 bảng × 8):** Đấu 4 trận, lấy **Top 4 mỗi bảng** (16 VĐV) vào Vòng 3.
- **Vòng 3 (16 VĐV · 2 bảng × 8):** Đấu 4 trận, lấy **Top 4 mỗi bảng** (8 VĐV) vào Chung Kết.
- **Chung Kết (8 VĐV · 1 bảng):** Hỗ trợ cả **Checkmate** (mặc định 20 điểm + 1 Top 1) và **Tổng điểm N trận**.

## Tính năng nổi bật
- **Nhập điểm trận siêu tốc:** Click nhanh từng VĐV theo thứ tự Top 1 → Top 8 (hoặc chọn dropdown), chống trùng hạng/trùng người.
- **Chỉ số phụ chuẩn TFT Esports (Tie-breaker):** Tổng điểm → Số Top 1 → Số Top 4 → Số lần hạng #2..#7 → Hạng trận gần nhất.
- **Quản lý linh hoạt:** Thêm VĐV lẻ, **Import hàng loạt từ Excel/Text**, **Bổ sung / Thay thế VĐV (Sub)**, **Thêm bảng / Thêm trận**, **Bổ sung/trừ điểm (+/-)** kèm lý do.
- **Chốt vòng & Chia bảng tự động:** Snake Seeding chuẩn Esports hoặc bốc thăm ngẫu nhiên.
- **Xuất ảnh PNG & Excel (CSV):** Tải ảnh bảng xếp hạng sắc nét đăng Discord/Facebook và xuất file CSV chuẩn UTF-8.
- **OBS / Livestream Overlay (`/overlay`):** Nền trong suốt hoặc Hextech tối, tự chuyển trang và tự đồng bộ mỗi 5 giây.

---

## Hướng dẫn Deploy lên Vercel + Supabase (Miễn phí)

### Bước 1: Tạo bảng trên Supabase (2 phút)
1. Tạo project miễn phí tại [supabase.com](https://supabase.com).
2. Vào **SQL Editor** → dán toàn bộ nội dung file [`supabase/schema.sql`](./supabase/schema.sql) → bấm **Run**.
3. Vào **Project Settings → API** và lấy 3 giá trị:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public` key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`)

### Bước 2: Deploy lên Vercel
1. Đẩy thư mục dự án lên GitHub (hoặc import trực tiếp bằng Vercel CLI).
2. Trên [vercel.com](https://vercel.com), chọn **Add New → Project** → chọn repo này.
3. Trong mục **Environment Variables**, thêm:
   - `ADMIN_PIN` = Mã PIN quản trị BTC của bạn (VD: `2026`, mặc định là `1234`)
   - `NEXT_PUBLIC_SUPABASE_URL` = URL từ bước 1
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon key từ bước 1
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role key từ bước 1
4. Bấm **Deploy** — xong! Gửi link website cho khán giả/VĐV xem trực tiếp, còn BTC bấm **Đăng nhập BTC** để nhập điểm.

## Chạy thử trên máy cá nhân (Local)
```bash
npm install
npm run dev
```
Mở `http://localhost:3000` (mã PIN mặc định: `1234`). Khi chưa cấu hình Supabase, app tự lưu dữ liệu vào file `.data/tournament.json` cục bộ.
