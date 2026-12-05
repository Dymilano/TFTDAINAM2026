'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MousePointerClick,
  RotateCcw,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { getPointsForRank } from '@/lib/scoring';
import { Lobby, Match, MatchPlacement, Player, TournamentSettings } from '@/lib/types';
import { getRankBadgeClasses } from './StandingsTable';

interface MatchEntryModalProps {
  lobby: Lobby;
  existingMatch?: Match | null;
  allPlayers: Player[];
  settings: TournamentSettings;
  onSave: (match: Match) => void;
  onClose: () => void;
}

export function MatchEntryModal({
  lobby,
  existingMatch,
  allPlayers,
  settings,
  onSave,
  onClose,
}: MatchEntryModalProps) {
  const lobbyPlayers = useMemo(() => {
    const map = new Map(allPlayers.map((p) => [p.id, p]));
    const list: Player[] = [];
    for (const pid of lobby.playerIds) {
      const p = map.get(pid);
      if (p) list.push(p);
    }
    // Also include anyone already in existingMatch
    if (existingMatch) {
      for (const pl of existingMatch.placements) {
        if (!list.some((x) => x.id === pl.playerId)) {
          const p = map.get(pl.playerId);
          if (p) list.push(p);
        }
      }
    }
    return list;
  }, [allPlayers, lobby.playerIds, existingMatch]);

  const slotCount = Math.max(
    lobbyPlayers.length || lobby.capacity,
    existingMatch?.placements.length ?? 0,
    1
  );
  const clampedSlotCount = Math.min(8, Math.max(2, slotCount));

  const defaultGameNumber = useMemo(() => {
    if (existingMatch) return existingMatch.gameNumber;
    const maxNum = lobby.matches.reduce((m, x) => Math.max(m, x.gameNumber), 0);
    return maxNum + 1;
  }, [existingMatch, lobby.matches]);

  const [gameNumber, setGameNumber] = useState<number>(defaultGameNumber);
  const [note, setNote] = useState<string>(existingMatch?.note ?? '');
  const [slots, setSlots] = useState<Array<string>>(() => {
    const arr = Array(clampedSlotCount).fill('');
    if (existingMatch) {
      for (const pl of existingMatch.placements) {
        if (pl.rank >= 1 && pl.rank <= clampedSlotCount) {
          arr[pl.rank - 1] = pl.playerId;
        }
      }
    }
    return arr;
  });
  const [showAllPlayers, setShowAllPlayers] = useState(false);

  const selectedSet = useMemo(() => new Set(slots.filter(Boolean)), [slots]);
  const availablePlayers = showAllPlayers ? allPlayers : lobbyPlayers;
  const unassignedLobbyPlayers = useMemo(
    () => availablePlayers.filter((p) => !selectedSet.has(p.id)),
    [availablePlayers, selectedSet]
  );

  const playerMap = useMemo(
    () => new Map(allPlayers.map((p) => [p.id, p])),
    [allPlayers]
  );

  // Speed Tap: click player chip to fill the first empty rank slot
  const handleSpeedTapPlayer = (playerId: string) => {
    const firstEmpty = slots.findIndex((s) => !s);
    if (firstEmpty === -1) return;
    const next = [...slots];
    next[firstEmpty] = playerId;
    setSlots(next);
  };

  const handleClearSlot = (rankIndex: number) => {
    const next = [...slots];
    next[rankIndex] = '';
    setSlots(next);
  };

  const handleSelectChange = (rankIndex: number, playerId: string) => {
    const next = [...slots];
    // Prevent duplicate by clearing old occurrence
    if (playerId) {
      const prevIdx = next.findIndex((id, i) => id === playerId && i !== rankIndex);
      if (prevIdx !== -1) next[prevIdx] = '';
    }
    next[rankIndex] = playerId;
    setSlots(next);
  };

  const handleClearAll = () => {
    setSlots(Array(clampedSlotCount).fill(''));
  };

  const filledCount = slots.filter(Boolean).length;
  const canSave = filledCount > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;

    const placements: MatchPlacement[] = [];
    slots.forEach((pid, idx) => {
      if (pid) {
        placements.push({ playerId: pid, rank: idx + 1 });
      }
    });

    const now = new Date().toISOString();
    const match: Match = {
      id: existingMatch?.id ?? `${lobby.id}-m-${Date.now()}`,
      lobbyId: lobby.id,
      gameNumber,
      placements,
      note: note.trim() || undefined,
      createdAt: existingMatch?.createdAt ?? now,
      updatedAt: now,
    };

    onSave(match);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="hex-panel flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-hex-gold/25 bg-hex-900 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              {existingMatch ? `Sửa kết quả Trận ${existingMatch.gameNumber}` : 'Nhập kết quả trận đấu'}{' '}
              — <span className="text-hex-gold-light">{lobby.name}</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Lobby {clampedSlotCount} người · Click nhanh từng VĐV theo thứ tự từ Top 1 → Top{' '}
              {clampedSlotCount} hoặc chọn trực tiếp ở danh sách bên dưới.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto p-5">
          {/* Top controls */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-300">
                Trận số:
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={gameNumber}
                  onChange={(e) => setGameNumber(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 rounded-lg border border-slate-700 bg-hex-950 px-2.5 py-1.5 text-center text-sm font-bold text-hex-gold-light focus:border-hex-gold focus:outline-none"
                />
              </label>

              <input
                type="text"
                placeholder="Ghi chú trận (tùy chọn)..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-48 rounded-lg border border-slate-700 bg-hex-950 px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-hex-gold focus:outline-none sm:w-64"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-400">
                <input
                  type="checkbox"
                  checked={showAllPlayers}
                  onChange={(e) => setShowAllPlayers(e.target.checked)}
                  className="rounded border-slate-600 bg-hex-950 accent-hex-gold"
                />
                Hiện tất cả VĐV (để sub)
              </label>
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Xóa chọn
              </button>
            </div>
          </div>

          {/* Speed Tap Chips */}
          <div className="mb-5 rounded-xl border border-hex-teal/25 bg-hex-teal/5 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-hex-teal">
                <MousePointerClick className="h-3.5 w-3.5" />
                Chọn nhanh theo thứ tự Top (Click vào VĐV để xếp vào hạng trống kế tiếp):
              </span>
              <span className="text-[11px] text-slate-400">
                Còn lại: {unassignedLobbyPlayers.length}
              </span>
            </div>
            {unassignedLobbyPlayers.length === 0 ? (
              <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Đã xếp đủ tất cả VĐV trong danh sách!
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {unassignedLobbyPlayers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSpeedTapPlayer(p.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-hex-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 transition hover:border-hex-gold hover:bg-hex-gold/15 hover:text-hex-gold-light"
                  >
                    <Sparkles className="h-3 w-3 text-hex-gold/70" />
                    {p.name}
                    {p.riotId && (
                      <span className="text-[10px] text-slate-400">({p.riotId})</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Rank Slots Grid */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {slots.map((pid, idx) => {
              const rank = idx + 1;
              const pts = getPointsForRank(rank, settings.pointsTable);
              const selectedPlayer = pid ? playerMap.get(pid) : undefined;

              return (
                <div
                  key={rank}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition ${
                    pid
                      ? 'border-hex-gold/35 bg-hex-900/90'
                      : 'border-slate-800 bg-hex-950/70'
                  }`}
                >
                  <div
                    className={`flex h-9 w-11 shrink-0 flex-col items-center justify-center rounded-lg text-xs ${getRankBadgeClasses(
                      rank
                    )}`}
                  >
                    <span className="leading-none">#{rank}</span>
                    <span className="mt-0.5 text-[10px] opacity-85">+{pts}đ</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <select
                      value={pid}
                      onChange={(e) => handleSelectChange(idx, e.target.value)}
                      className="w-full rounded-lg border border-slate-700/80 bg-hex-950 px-2.5 py-2 text-xs font-medium text-slate-100 focus:border-hex-gold focus:outline-none"
                    >
                      <option value="">-- Chọn VĐV Top {rank} --</option>
                      {availablePlayers.map((p) => {
                        const usedElsewhere = selectedSet.has(p.id) && p.id !== pid;
                        return (
                          <option key={p.id} value={p.id}>
                            {p.name}
                            {p.riotId ? ` (${p.riotId})` : ''}
                            {usedElsewhere ? ' [đã chọn]' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {selectedPlayer && (
                    <button
                      type="button"
                      onClick={() => handleClearSlot(idx)}
                      title="Bỏ chọn"
                      className="rounded p-1 text-slate-500 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
            <div className="text-xs text-slate-400">
              Đã nhập:{' '}
              <span className="font-bold text-hex-gold-light">
                {filledCount}/{clampedSlotCount}
              </span>{' '}
              vị trí
              {filledCount < clampedSlotCount && filledCount > 0 && (
                <span className="ml-2 text-amber-400">
                  (Vẫn có thể lưu nếu lobby thiếu người)
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={!canSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-5 py-2 text-xs font-bold text-hex-950 shadow-gold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Save className="h-4 w-4" />
                Lưu kết quả trận
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
