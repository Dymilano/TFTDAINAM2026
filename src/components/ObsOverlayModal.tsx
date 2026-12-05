'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Tv, X } from 'lucide-react';
import { Round } from '@/lib/types';

interface ObsOverlayModalProps {
  rounds: Round[];
  activeRoundId: string;
  onClose: () => void;
}

export function ObsOverlayModal({
  rounds,
  activeRoundId,
  onClose,
}: ObsOverlayModalProps) {
  const [roundId, setRoundId] = useState(activeRoundId);
  const [lobbyId, setLobbyId] = useState('all');
  const [theme, setTheme] = useState<'dark' | 'transparent'>('transparent');
  const [pageSize, setPageSize] = useState(16);
  const [rotateSec, setRotateSec] = useState(10);
  const [copied, setCopied] = useState(false);

  const selectedRound = rounds.find((r) => r.id === roundId) ?? rounds[0];

  const overlayUrl = useMemo(() => {
    const params = new URLSearchParams({
      round: roundId,
      lobby: lobbyId,
      theme,
      pageSize: String(pageSize),
      rotate: String(rotateSec),
    });
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/overlay?${params.toString()}`;
    }
    return `/overlay?${params.toString()}`;
  }, [roundId, lobbyId, theme, pageSize, rotateSec]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(overlayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="hex-panel w-full max-w-xl overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-hex-gold/25 bg-hex-900 px-5 py-4">
          <div className="flex items-center gap-2">
            <Tv className="h-5 w-5 text-hex-teal" />
            <div>
              <h2 className="text-lg font-bold text-white">Cấu hình OBS / Livestream Overlay</h2>
              <p className="text-xs text-slate-400">
                Dán URL vào OBS Browser Source (1920×1080) — tự động đồng bộ điểm mỗi 5 giây
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Vòng đấu</label>
              <select
                value={roundId}
                onChange={(e) => {
                  setRoundId(e.target.value);
                  setLobbyId('all');
                }}
                className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-xs text-white focus:border-hex-gold focus:outline-none"
              >
                {rounds.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Bảng đấu hiển thị
              </label>
              <select
                value={lobbyId}
                onChange={(e) => setLobbyId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-xs text-white focus:border-hex-gold focus:outline-none"
              >
                <option value="all">Bảng xếp hạng tổng vòng</option>
                {[...(selectedRound?.lobbies ?? [])]
                  .sort((a, b) => a.order - b.order)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      Chỉ hiện {l.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Nền hiển thị</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'dark' | 'transparent')}
                className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-xs text-white"
              >
                <option value="transparent">Trong suốt (OBS)</option>
                <option value="dark">Nền tối Hextech</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Số VĐV / trang
              </label>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-xs text-white"
              >
                <option value={8}>8 VĐV / trang</option>
                <option value={12}>12 VĐV / trang</option>
                <option value={16}>16 VĐV / trang</option>
                <option value={37}>Hiện tất cả</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Tự chuyển trang (giây)
              </label>
              <input
                type="number"
                min={4}
                max={60}
                value={rotateSec}
                onChange={(e) => setRotateSec(Math.max(4, Number(e.target.value) || 10))}
                className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="rounded-xl border border-hex-teal/30 bg-hex-950 p-3">
            <div className="mb-1.5 text-[11px] font-semibold text-hex-teal">
              Đường dẫn OBS Browser Source:
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={overlayUrl}
                className="flex-1 rounded-lg border border-slate-800 bg-hex-900 px-2.5 py-2 font-mono text-[11px] text-slate-200 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg bg-hex-teal px-3 py-2 text-xs font-bold text-hex-950 hover:brightness-110"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Đã copy' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <a
              href={overlayUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-hex-gold/40 bg-hex-gold/10 px-4 py-2 text-xs font-semibold text-hex-gold-light hover:bg-hex-gold/20"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Mở xem trước Overlay
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
