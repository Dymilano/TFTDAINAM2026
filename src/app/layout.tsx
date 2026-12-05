import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Cinzel } from 'next/font/google';
import './globals.css';

const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-cinzel',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'TFT Tournament Scorer — Hệ Thống Tính Điểm Giải Đấu ĐTCL',
  description:
    'Web tính điểm giải đấu TFT chuyên nghiệp: quản lý 37 VĐV, 5 bảng đấu, tự động tính Tie-breaker chuẩn Esports, Checkmate Chung Kết, xuất PNG & OBS Overlay.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnam.variable} ${cinzel.variable} dark`}>
      <body className="min-h-screen bg-hex-950 font-sans text-slate-100 antialiased selection:bg-hex-gold/30 selection:text-hex-gold-light">
        {children}
      </body>
    </html>
  );
}
