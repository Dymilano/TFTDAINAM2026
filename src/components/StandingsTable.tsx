'use client';

import React from 'react';
import {
  Crown,
  Flame,
  Info,
  PlusCircle,
  Trophy,
  UserCheck,
  UserX,
} from 'lucide-react';
import { PlayerStanding, Round } from '@/lib/types';

interface StandingsTableProps {
  standings: PlayerStanding[];
  round: Round;
  showLobbyColumn?: boolean;
  cutoffRank?: number;
  cutoffLabel?: string;
  compact?: boolean;
  isAdmin?: boolean;
  onAdjustPoints?: (playerId: string) => void;
  searchQuery?: string;
}

export function getRankBadgeClasses(rank: number): string {
  if (rank === 1) {
    return 'bg-gradient-to-b from-amber-300 to-amber-500 text-hex-950 font-extrabold shadow-sm shadow-amber-500/40';
  }
  if (rank === 2) {
    return 'bg-hex-teal/25 text-teal-200 border border-hex-teal/50 font-bold';
  }
  if (rank === 3) {
    return 'bg-sky-500/20 text-sky-200 border border-sky-400/40 font-bold';
  }
  if (rank === 4) {
    return 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 font-semibold';
  }
  if (rank >= 7) {
    return 'bg-rose-950/60 text-rose-300/80 border border-rose-500/20 font-medium';
  }
  return 'bg-slate-800/80 text-slate-300 border border-slate-700/70 font-medium';
}

export function StandingsTable({
  standings,
  round,
  showLobbyColumn = true,
  cutoffRank = 0,
  cutoffLabel,
  compact = false,
  isAdmin = false,
  onAdjustPoints,
  searchQuery = '',
}: StandingsTableProps) {
  const maxGameInStandings = standings.reduce(
    (max, s) =>
      Math.max(
        max,
        s.matchRanks.reduce((m, r) => Math.max(m, r.gameNumber), 0)
      ),
    0
  );
  const displayGamesCount = Math.max(round.matchesPerLobby || 4, maxGameInStandings);
  const gameNumbers = Array.from({ length: displayGamesCount }, (_, i) => i + 1);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = normalizedQuery
    ? standings.filter(
        (s) =>
          s.player.name.toLowerCase().includes(normalizedQuery) ||
          (s.player.riotId ?? '').toLowerCase().includes(normalizedQuery) ||
          (s.lobbyName ?? '').toLowerCase().includes(normalizedQuery)
      )
    : standings;

  const isFinals = round.qualificationMode === 'finals';
  const isCheckmate = isFinals && round.finalsFormat === 'checkmate';
  const colSpan =
    (showLobbyColumn ? 1 : 0) +
    gameNumbers.length +
    (compact ? 4 : 7) +
    (isAdmin && onAdjustPoints ? 1 : 0);

  if (standings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
        <Trophy className="mb-3 h-10 w-10 text-hex-gold/40" />
        <p className="text-sm font-medium text-slate-300">Chưa có VĐV nào trong vòng này</p>
        <p className="mt-1 text-xs text-slate-500">
          Mở khóa quản trị (BTC) để thêm VĐV, import danh sách hoặc chuyển VĐV từ vòng trước.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-hex-gold/25 bg-hex-900/90 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th className="w-14 px-3 py-3 text-center">Hạng</th>
            <th className="min-w-[170px] px-3 py-3">Vận Động Viên</th>
            {showLobbyColumn && <th className="w-24 px-2 py-3 text-center">Bảng</th>}
            {gameNumbers.map((g) => (
              <th key={g} className="w-12 px-1.5 py-3 text-center">
                T{g}
              </th>
            ))}
            {!compact && (
              <>
                <th className="w-14 px-2 py-3 text-center" title="Số lần Top 1">
                  Top 1
                </th>
                <th className="w-14 px-2 py-3 text-center" title="Số lần Top 4">
                  Top 4
                </th>
                <th className="w-16 px-2 py-3 text-center" title="Thứ hạng trung bình">
                  TB
                </th>
              </>
            )}
            <th className="w-20 px-3 py-3 text-right text-hex-gold-light">Điểm</th>
            <th className="w-28 px-3 py-3 text-center">Trạng thái</th>
            {isAdmin && onAdjustPoints && <th className="w-12 px-2 py-3 text-center">+/-</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {filtered.map((row, idx) => {
            const showCutlineBefore =
              !normalizedQuery &&
              cutoffRank > 0 &&
              row.rank === cutoffRank + 1 &&
              idx > 0;

            const isTop1 = row.rank === 1 && row.gamesPlayed > 0;

            return (
              <React.Fragment key={row.player.id}>
                {showCutlineBefore && (
                  <tr className="bg-gradient-to-r from-emerald-500/10 via-rose-500/15 to-emerald-500/10">
                    <td
                      colSpan={colSpan}
                      className="border-y border-dashed border-rose-400/60 px-3 py-1.5 text-center text-[11px] font-bold uppercase tracking-widest text-rose-300"
                    >
                      ▲ {cutoffLabel || `Ranh giới Top ${cutoffRank} đi tiếp`} ▲
                    </td>
                  </tr>
                )}
                <tr
                  className={`transition-colors hover:bg-slate-800/45 ${
                    row.isChampion
                      ? 'bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-transparent'
                      : row.isCheckmate
                      ? 'bg-gradient-to-r from-orange-500/15 via-amber-500/5 to-transparent'
                      : row.qualified
                      ? 'bg-emerald-950/15'
                      : row.eliminated
                      ? 'bg-rose-950/10 opacity-85'
                      : ''
                  }`}
                >
                  {/* Rank */}
                  <td className="px-3 py-2.5 text-center tabular-nums">
                    <div className="inline-flex items-center justify-center gap-1">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold ${
                          row.isChampion || isTop1
                            ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-hex-950 shadow-sm shadow-amber-400/40'
                            : row.rank === 2 && row.gamesPlayed > 0
                            ? 'bg-slate-300/20 text-slate-100 ring-1 ring-slate-300/40'
                            : row.rank === 3 && row.gamesPlayed > 0
                            ? 'bg-amber-700/30 text-amber-200 ring-1 ring-amber-600/40'
                            : row.qualified
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : row.eliminated
                            ? 'bg-rose-500/10 text-rose-300/80'
                            : 'bg-slate-800/70 text-slate-300'
                        }`}
                      >
                        {row.rank}
                      </span>
                    </div>
                  </td>

                  {/* Player Name */}
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {row.isChampion && (
                            <Crown className="h-4 w-4 shrink-0 text-amber-400" />
                          )}
                          <span className="truncate font-semibold text-slate-100">
                            {row.player.name}
                          </span>
                          {row.player.isSubstitute && (
                            <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                              SUB
                            </span>
                          )}
                          {row.tiebreakReason && (
                            <span
                              title={row.tiebreakReason}
                              className="inline-flex cursor-help items-center text-hex-gold/80 hover:text-hex-gold-light"
                            >
                              <Info className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                        {row.player.riotId && (
                          <div className="truncate text-[11px] text-slate-400">
                            {row.player.riotId}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Lobby */}
                  {showLobbyColumn && (
                    <td className="px-2 py-2.5 text-center">
                      {row.lobbyName ? (
                        <span className="inline-flex items-center rounded-md border border-slate-700/80 bg-slate-800/80 px-2 py-0.5 text-xs font-medium text-slate-200">
                          {row.lobbyName}
                          {round.qualificationMode === 'per_lobby' && row.lobbyRank ? (
                            <span className="ml-1 text-[10px] text-hex-gold-light">
                              #{row.lobbyRank}
                            </span>
                          ) : null}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                  )}

                  {/* Per-game ranks */}
                  {gameNumbers.map((g) => {
                    const m = row.matchRanks.find((x) => x.gameNumber === g);
                    return (
                      <td key={g} className="px-1 py-2.5 text-center tabular-nums">
                        {m ? (
                          <span
                            title={`Trận ${g}: Hạng #${m.rank} (+${m.points} điểm)`}
                            className={`inline-flex h-6 w-7 items-center justify-center rounded text-xs ${getRankBadgeClasses(
                              m.rank
                            )}`}
                          >
                            {m.rank}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-700">·</span>
                        )}
                      </td>
                    );
                  })}

                  {/* Extra stats */}
                  {!compact && (
                    <>
                      <td className="px-2 py-2.5 text-center tabular-nums text-xs">
                        <span
                          className={
                            row.top1Count > 0 ? 'font-bold text-amber-300' : 'text-slate-500'
                          }
                        >
                          {row.top1Count}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums text-xs">
                        <span
                          className={
                            row.top4Count > 0 ? 'font-semibold text-teal-300' : 'text-slate-500'
                          }
                        >
                          {row.top4Count}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums text-xs text-slate-400">
                        {row.avgRank !== null ? row.avgRank.toFixed(1) : '—'}
                      </td>
                    </>
                  )}

                  {/* Total Points */}
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    <div className="flex flex-col items-end">
                      <span className="text-base font-extrabold text-hex-gold-light">
                        {row.totalPoints}
                      </span>
                      {row.adjustmentPoints !== 0 && (
                        <span
                          className={`text-[10px] font-semibold ${
                            row.adjustmentPoints > 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          ({row.adjustmentPoints > 0 ? '+' : ''}
                          {row.adjustmentPoints} đ/c)
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-3 py-2.5 text-center">
                    {row.isChampion ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200 shadow-sm shadow-amber-400/20">
                        <Crown className="h-3 w-3" /> VÔ ĐỊCH
                      </span>
                    ) : isCheckmate && row.isCheckmate ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/60 bg-orange-500/20 px-2.5 py-0.5 text-[11px] font-bold text-orange-200 animate-pulse">
                        <Flame className="h-3 w-3 text-orange-400" /> CHECKMATE
                      </span>
                    ) : row.qualified ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <UserCheck className="h-3 w-3" /> Đi tiếp
                      </span>
                    ) : row.eliminated ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300/90">
                        <UserX className="h-3 w-3" /> Loại
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500">Chờ đấu</span>
                    )}
                  </td>

                  {/* Admin Quick Adjust */}
                  {isAdmin && onAdjustPoints && (
                    <td className="px-2 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => onAdjustPoints(row.player.id)}
                        title="Bổ sung / trừ điểm VĐV"
                        className="rounded p-1 text-slate-400 transition hover:bg-hex-gold/20 hover:text-hex-gold-light"
                      >
                        <PlusCircle className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
