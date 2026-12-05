# GIẢI ESPORTS TFT MOBILE — DAINAM GAMES 2026

Ứng dụng web tính điểm giải đấu TFT (Đấu Trường Chân Lý) tích hợp sẵn danh sách chính thức **37 VĐV · 5 bảng đấu A–E** của **DAINAM GAMES 2026 (Đại học Đại Nam · DNU Esports Club)**, tối ưu deploy 1-click trên **Vercel** và đồng bộ trực tiếp qua **Supabase**.

## Thể thức mặc định (tùy chỉnh linh hoạt)
- **Thang điểm trận:** Top 1 → 8 tương ứng `8 - 7 - 6 - 5 - 4 - 3 - 2 - 1` điểm *(bảng 7 người nhận `8 → 2` điểm)*.
- **Vòng 1 (37 VĐV · 5 bảng `A < B < C < D < E`):** Bảng A, B (8 VĐV) · Bảng C, D, E (7 VĐV). Đấu 4 trận, lấy **Top 32 tổng điểm** vào Vòng 2.
- **Vòng 2 (32 VĐV · 4 bảng × 8):** Đấu 4 trận, lấy **Top 4 mỗi bảng** (16 VĐV) vào Vòng 3.
- **Vòng 3 (16 VĐV · 2 bảng × 8):** Đấu 4 trận, lấy **Top 4 mỗi bảng** (8 VĐV) vào Chung Kết.
- **Chung Kết (8 VĐV · 1 bảng):** Hỗ trợ cả **Checkmate** (mặc định 20 điểm + 1 Top 1) và **Tổng điểm N trận**.


