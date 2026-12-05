'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Crown, Flame, Trophy } from 'lucide-react';
import { computeLobbyStandings, computeRoundOverallStandings } from '@/lib/scoring';
import { TournamentData } from '@/lib/types';
import { getRankBadgeClasses } from '@/components/StandingsTable';

function OverlayContent() {
  const params = useSearchParams();
  const roundParam = params.get('round') || 'r1';
  const lobbyParam = params.get('lobby') || 'all';
  const theme = params.get('theme') || 'transparent';
  const pageSize = Math.max(4, Number(params.get('pageSize') || 16));
  const rotateSec = Math.max(4, Number(params.get('rotate') || 10));

  const [data, setData] = useState<TournamentData | null>(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchLatest = async () => {
      try {
        const res = await fetch('/api/tournament', { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as { data?: TournamentData };
        if (active && json.data) setData(json.data);
      } catch {
        // ignore network hiccup on stream
      }
    };
    void fetchLatest();
    const timer = setInterval(() => void fetchLatest(), 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const round = useMemo(
    () => data?.rounds.find((r) => r.id === roundParam) ?? data?.rounds[0],
    [data, roundParam]
  );

  const selectedLobby = useMemo(
    () =>
      lobbyParam !== 'all'
        ? round?.lobbies.find((l) => l.id === lobbyParam)
        : undefined,
    [round, lobbyParam]
  );

  const standings = useMemo(() => {
    if (!data || !round) return [];
    if (selectedLobby) {
      return computeLobbyStandings(
        selectedLobby,
        round,
        data.players,
        data.adjustments,
        data.settings
      );
    }
    return computeRoundOverallStandings(
      round,
      data.players,
      data.adjustments,
      data.settings
    );
  }, [data, round, selectedLobby]);

  const totalPages = Math.max(1, Math.ceil(standings.length / pageSize));

  useEffect(() => {
    setPage(0);
  }, [roundParam, lobbyParam, pageSize]);

  useEffect(() => {
    if (totalPages <= 1) return;
    const timer = setInterval(() => {
      setPage((p) => (p + 1) % totalPages);
    }, rotateSec * 1000);
    return () => clearInterval(timer);
  }, [totalPages, rotateSec]);

  const visibleRows = standings.slice(page * pageSize, (page + 1) * pageSize);

  const maxGames = useMemo(() => {
    if (!round) return 4;
    const highest = standings.reduce(
      (max, s) =>
        Math.max(
          max,
          s.matchRanks.reduce((m, x) => Math.max(m, x.gameNumber), 0)
        ),
      0
    );
    return Math.max(round.matchesPerLobby || 4, highest);
  }, [round, standings]);

  const gameNums = Array.from({ length: maxGames }, (_, i) => i + 1);

  if (!data || !round) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent text-sm text-slate-300">
        Đang tải bảng điểm livestream...
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen p-6 ${
        theme === 'transparent' ? 'bg-transparent' : 'bg-hex-950'
      }`}
    >
      <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border-2 border-hex-gold/55 bg-hex-950/92 shadow-2xl backdrop-blur-md">
        {/* Broadcast Header */}
        <div className="flex items-center justify-between border-b border-hex-gold/35 bg-gradient-to-r from-hex-900 via-hex-800 to-hex-900 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-hex-gold/60 bg-hex-gold/20">
              <Trophy className="h-6 w-6 text-hex-gold-light" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display text-xl font-extrabold tracking-wider text-hex-gold-light">
                  {data.name}
                </h1>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-widest ${
                    data.status === 'finished'
                      ? 'bg-amber-400 text-hex-950'
                      : data.status === 'draft'
                      ? 'bg-sky-500 text-hex-950'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  {data.status === 'finished'
                    ? 'KẾT THÚC'
                    : data.status === 'draft'
                    ? 'CHỜ KHỞI TRANH'
                    : 'LIVE'}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-200">
                {round.name}
                {selectedLobby ? ` — ${selectedLobby.name}` : ''}
                {round.qualificationMode === 'finals' && round.finalsFormat === 'checkmate'
                  ? ` · CHECKMATE ${round.checkmateThreshold ?? 20} ĐIỂM`
                  : ''}
              </p>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-hex-gold/30 bg-hex-950/80 px-3 py-1.5 text-xs font-bold text-hex-gold-light tabular-nums">
              Trang {page + 1} / {totalPages}
            </div>
          )}
        </div>

        {/* Table */}
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-hex-gold/25 bg-hex-900/95 text-xs font-bold uppercase tracking-wider text-slate-400">
              <th className="w-16 px-4 py-3 text-center">#</th>
              <th className="px-4 py-3">Vận Động Viên</th>
              {!selectedLobby && round.lobbies.length > 1 && (
                <th className="w-24 px-2 py-3 text-center">Bảng</th>
              )}
              {gameNums.map((g) => (
                <th key={g} className="w-12 px-1 py-3 text-center">
                  T{g}
                </th>
              ))}
              <th className="w-24 px-4 py-3 text-right text-hex-gold-light">Điểm</th>
              <th className="w-28 px-4 py-3 text-center">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {visibleRows.map((row) => (
              <tr
                key={row.player.id}
                className={`${
                  row.isChampion
                    ? 'bg-amber-500/20'
                    : row.isCheckmate
                    ? 'bg-orange-500/15'
                    : row.qualified
                    ? 'bg-emerald-950/20'
                    : row.eliminated
                    ? 'bg-rose-950/15 opacity-80'
                    : ''
                }`}
              >
                <td className="px-4 py-2.5 text-center tabular-nums">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-extrabold ${
                      row.rank === 1
                        ? 'bg-amber-400 text-hex-950'
                        : row.qualified
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : row.eliminated
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    {row.rank}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    {row.isChampion && <Crown className="h-4 w-4 text-amber-300" />}
                    <span className="text-base font-bold text-white">{row.player.name}</span>
                    {row.player.riotId && (
                      <span className="text-xs text-slate-400">{row.player.riotId}</span>
                    )}
                  </div>
                </td>
                {!selectedLobby && round.lobbies.length > 1 && (
                  <td className="px-2 py-2.5 text-center text-xs font-semibold text-slate-300">
                    {row.lobbyName}
                  </td>
                )}
                {gameNums.map((g) => {
                  const m = row.matchRanks.find((x) => x.gameNumber === g);
                  return (
                    <td key={g} className="px-1 py-2.5 text-center tabular-nums">
                      {m ? (
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded text-xs ${getRankBadgeClasses(
                            m.rank
                          )}`}
                        >
                          {m.rank}
                        </span>
                      ) : (
                        <span className="text-slate-700">·</span>
                      )}
                    </td>
                  );
                })}
                <td className="px-4 py-2.5 text-right text-xl font-extrabold text-hex-gold-light tabular-nums">
                  {row.totalPoints}
                </td>
                <td className="px-4 py-2.5 text-center">
                  {row.isChampion ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-1 text-xs font-extrabold text-amber-200">
                      <Crown className="h-3.5 w-3.5" /> VÔ ĐỊCH
                    </span>
                  ) : row.isCheckmate ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/25 px-2.5 py-1 text-xs font-extrabold text-orange-200">
                      <Flame className="h-3.5 w-3.5" /> CHECKMATE
                    </span>
                  ) : row.qualified ? (
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
                      Đi tiếp
                    </span>
                  ) : row.eliminated ? (
                    <span className="rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300">
                      Loại
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function OverlayPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-transparent text-slate-300">
          Đang khởi tạo OBS Overlay...
        </div>
      }
    >
      <OverlayContent />
    </Suspense>
  );
}
