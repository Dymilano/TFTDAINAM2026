-- Chạy file SQL này trong Supabase SQL Editor để khởi tạo bảng lưu dữ liệu giải đấu TFT
-- Sau khi chạy xong, dán NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY và SUPABASE_SERVICE_ROLE_KEY vào Vercel Environment Variables

create table if not exists public.tft_tournaments (
  id text primary key,
  name text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Bật Row Level Security (RLS)
alter table public.tft_tournaments enable row level security;

-- Cho phép mọi khán giả / VĐV đọc bảng điểm trực tiếp (chỉ đọc)
drop policy if exists "Allow public read tft_tournaments" on public.tft_tournaments;
create policy "Allow public read tft_tournaments"
  on public.tft_tournaments
  for select
  using (true);

-- Việc ghi dữ liệu được thực hiện an toàn thông qua Next.js API Route bằng SUPABASE_SERVICE_ROLE_KEY sau khi xác thực mã PIN BTC.

-- Bật Realtime cho bảng (tùy chọn — để khán giả thấy điểm nhảy ngay lập tức)
alter publication supabase_realtime add table public.tft_tournaments;
