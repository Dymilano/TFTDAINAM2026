'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Shuffle, Sparkles, X } from 'lucide-react';
import { getQualifiedPlayerIds } from '@/lib/scoring';
import { distributePlayersToLobbies, SeedingMethod } from '@/lib/seeding';
import { Round, TournamentData } from '@/lib/types';

interface AdvanceRoundModalProps {
  tournament: TournamentData;
  sourceRound: Round;
  targetRound: Round;
  onConfirm: (updatedTargetRound: Round, message: string) => void;
  onClose: () => void;
}

export function AdvanceRoundModal({
  tournament,
  sourceRound,
  targetRound,
  onConfirm,
  onClose,
}: AdvanceRoundModalProps) {
  const [method, setMethod] = useState<SeedingMethod>('snake');
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const playerMap = useMemo(
    () => new Map(tournament.players.map((p) => [p.id, p])),
    [tournament.players]
  );

  const qualifiedIds = useMemo(
    () =>
      getQualifiedPlayerIds(
        sourceRound,
        tournament.players,
        tournament.adjustments,
        tournament.settings
      ),
    [sourceRound, tournament.players, tournament.adjustments, tournament.settings]
  );

  const previewLobbies = useMemo(() => {
    void shuffleSeed;
    return distributePlayersToLobbies(qualifiedIds, targetRound.lobbies, method);
  }, [qualifiedIds, targetRound.lobbies, method, shuffleSeed]);

  const handleConfirm = () => {
    const nextTarget: Round = {
      ...targetRound,
      lobbies: previewLobbies.map((l) => ({
        ...l,
        matches: [],
      })),
    };
    onConfirm(
      nextTarget,
      `Đã chốt ${qualifiedIds.length} VĐV từ ${sourceRound.shortName} sang ${targetRound.shortName} (${
        method === 'snake' ? 'Snake Seeding' : method === 'random' ? 'Ngẫu nhiên' : 'Theo thứ tự'
      })`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="hex-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-hex-gold/25 bg-hex-900 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-hex-gold-light" />
            <div>
              <h2 className="text-lg font-bold text-white">
                Chốt vòng & Chia bảng tự động: {sourceRound.shortName}{' '}
                <ArrowRight className="inline h-4 w-4 text-hex-gold" /> {targetRound.shortName}
              </h2>
              <p className="text-xs text-slate-400">
                Lấy {qualifiedIds.length} VĐV đủ điều kiện đi tiếp từ {sourceRound.name} để xếp vào{' '}
                {targetRound.lobbies.length} bảng đấu của {targetRound.name}.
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

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Seeding method picker */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-hex-950/80 p-3.5">
            <div className="flex flex-wrap gap-2">
              {[
                {
                  id: 'snake',
                  title: 'Snake Seeding (Chuẩn Esports)',
                  desc: 'Hạt giống 1→A, 2→B, 3→C, 4→D, 5→D, 6→C... cân bằng nhất',
                },
                {
                  id: 'random',
                  title: 'Ngẫu nhiên (Random)',
                  desc: 'Bốc thăm chia đều vào các bảng',
                },
                {
                  id: 'sequential',
                  title: 'Theo thứ tự',
                  desc: 'Xếp lần lượt từ bảng đầu tới bảng cuối',
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMethod(opt.id as SeedingMethod)}
                  className={`rounded-lg border px-3 py-2 text-left transition ${
                    method === opt.id
                      ? 'border-hex-gold bg-hex-gold/15 text-hex-gold-light'
                      : 'border-slate-800 bg-hex-900 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.title}</div>
                  <div className="text-[10px] opacity-75">{opt.desc}</div>
                </button>
              ))}
            </div>

            {method === 'random' && (
              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hex-teal/40 bg-hex-teal/15 px-3 py-2 text-xs font-semibold text-hex-teal hover:bg-hex-teal/25"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Bốc lại ngẫu nhiên
              </button>
            )}
          </div>

          {/* Preview lobbies */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {previewLobbies.map((lb) => (
              <div
                key={lb.id}
                className="rounded-xl border border-slate-800 bg-hex-900/90 p-3.5"
              >
                <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-sm font-bold text-hex-gold-light">{lb.name}</span>
                  <span className="text-xs text-slate-400">
                    {lb.playerIds.length}/{lb.capacity} VĐV
                  </span>
                </div>
                <ol className="space-y-1 text-xs">
                  {lb.playerIds.map((pid, idx) => {
                    const p = playerMap.get(pid);
                    const seedRank = qualifiedIds.indexOf(pid) + 1;
                    return (
                      <li
                        key={pid}
                        className="flex items-center justify-between rounded bg-hex-950/60 px-2.5 py-1.5"
                      >
                        <span className="truncate text-slate-100">
                          <span className="mr-2 text-slate-500">{idx + 1}.</span>
                          {p?.name ?? pid}
                        </span>
                        <span className="ml-2 shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                          Seed #{seedRank}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 bg-hex-900 px-5 py-4">
          <span className="text-xs text-amber-300/90">
            Lưu ý: Thao tác này sẽ cập nhật danh sách VĐV cho {targetRound.name} (sau đó vẫn chỉnh
            tay từng bảng được).
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={qualifiedIds.length === 0}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-5 py-2 text-xs font-bold text-hex-950 shadow-gold hover:brightness-110 disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" />
              Xác nhận lên {targetRound.shortName}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
