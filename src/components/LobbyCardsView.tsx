'use client';

import React, { useRef } from 'react';
import {
  Camera,
  Edit3,
  Gamepad2,
  Plus,
  Settings2,
  Trash2,
  Users,
} from 'lucide-react';
import { computeLobbyStandings } from '@/lib/scoring';
import { exportElementToPng } from '@/lib/exportUtils';
import {
  Lobby,
  Match,
  Player,
  PointAdjustment,
  Round,
  TournamentSettings,
} from '@/lib/types';
import { StandingsTable } from './StandingsTable';

interface LobbyCardsViewProps {
  round: Round;
  players: Player[];
  adjustments: PointAdjustment[];
  settings: TournamentSettings;
  isAdmin: boolean;
  searchQuery: string;
  onAddMatch: (lobby: Lobby) => void;
  onEditMatch: (lobby: Lobby, match: Match) => void;
  onDeleteMatch: (lobbyId: string, matchId: string) => void;
  onManageLobby: (lobby: Lobby) => void;
  onAddLobby: () => void;
  onDeleteLobby: (lobbyId: string) => void;
  onAdjustPoints: (playerId: string) => void;
  onNotify: (msg: string) => void;
}

function SingleLobbyCard({
  lobby,
  round,
  players,
  adjustments,
  settings,
  isAdmin,
  searchQuery,
  onAddMatch,
  onEditMatch,
  onDeleteMatch,
  onManageLobby,
  onDeleteLobby,
  onAdjustPoints,
  onNotify,
}: {
  lobby: Lobby;
  round: Round;
  players: Player[];
  adjustments: PointAdjustment[];
  settings: TournamentSettings;
  isAdmin: boolean;
  searchQuery: string;
  onAddMatch: (lobby: Lobby) => void;
  onEditMatch: (lobby: Lobby, match: Match) => void;
  onDeleteMatch: (lobbyId: string, matchId: string) => void;
  onManageLobby: (lobby: Lobby) => void;
  onDeleteLobby: (lobbyId: string) => void;
  onAdjustPoints: (playerId: string) => void;
  onNotify: (msg: string) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const standings = computeLobbyStandings(lobby, round, players, adjustments, settings);

  const cutoff =
    round.qualificationMode === 'per_lobby' ? round.qualifyPerLobby ?? 4 : 0;

  const sortedMatches = [...lobby.matches].sort((a, b) => a.gameNumber - b.gameNumber);

  const handleExportPng = async () => {
    if (!cardRef.current) return;
    try {
      await exportElementToPng(
        cardRef.current,
        `TFT_${round.shortName}_${lobby.name}.png`
      );
      onNotify(`Đã tải ảnh PNG cho ${lobby.name}`);
    } catch {
      onNotify('Không thể xuất ảnh PNG lúc này.');
    }
  };

  return (
    <div ref={cardRef} className="hex-panel overflow-hidden rounded-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hex-gold/20 bg-gradient-to-r from-hex-800/90 to-hex-900/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-hex-gold/40 bg-hex-gold/15 font-display text-sm font-bold text-hex-gold-light">
            {lobby.name.replace(/^Bảng\s*/i, '').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">{lobby.name}</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                <Users className="h-3 w-3 text-hex-teal" />
                {lobby.playerIds.length}/{lobby.capacity} VĐV
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                <Gamepad2 className="h-3 w-3 text-hex-gold" />
                {lobby.matches.length}/{round.matchesPerLobby} trận
              </span>
            </div>
            {lobby.capacity === 7 && (
              <p className="text-[11px] text-slate-400">
                Lobby 7 người · Thang điểm Top 1→7 (8→2 điểm)
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleExportPng}
            title="Xuất ảnh PNG bảng này"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-hex-gold/50 hover:text-hex-gold-light"
          >
            <Camera className="h-3.5 w-3.5" />
            PNG
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => onManageLobby(lobby)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-hex-teal/50 hover:text-hex-teal"
              >
                <Settings2 className="h-3.5 w-3.5" />
                VĐV / Sửa
              </button>
              <button
                type="button"
                onClick={() => onAddMatch(lobby)}
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-3 py-1.5 text-xs font-bold text-hex-950 shadow-sm transition hover:brightness-110"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm trận {lobby.matches.length + 1}
              </button>
              <button
                type="button"
                onClick={() => onDeleteLobby(lobby.id)}
                title="Xóa bảng này"
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Standings inside lobby */}
      <StandingsTable
        standings={standings}
        round={round}
        showLobbyColumn={false}
        cutoffRank={cutoff}
        cutoffLabel={
          cutoff > 0 ? `Top ${cutoff} ${lobby.name} giành quyền đi tiếp` : undefined
        }
        compact
        isAdmin={isAdmin}
        onAdjustPoints={onAdjustPoints}
        searchQuery={searchQuery}
      />

      {/* Matches strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-hex-950/60 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Lịch sử trận:
          </span>
          {sortedMatches.length === 0 ? (
            <span className="text-xs text-slate-500">Chưa có trận nào được nhập</span>
          ) : (
            sortedMatches.map((m) => (
              <div
                key={m.id}
                className="inline-flex items-center overflow-hidden rounded-md border border-slate-700/80 bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => (isAdmin ? onEditMatch(lobby, m) : undefined)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium ${
                    isAdmin
                      ? 'text-slate-200 hover:bg-hex-gold/15 hover:text-hex-gold-light'
                      : 'cursor-default text-slate-300'
                  }`}
                >
                  Trận {m.gameNumber}
                  {isAdmin && <Edit3 className="h-3 w-3 opacity-60" />}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onDeleteMatch(lobby.id, m.id)}
                    title={`Xóa Trận ${m.gameNumber}`}
                    className="border-l border-slate-800 px-1.5 py-1 text-slate-500 hover:bg-rose-500/20 hover:text-rose-300"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function LobbyCardsView({
  round,
  players,
  adjustments,
  settings,
  isAdmin,
  searchQuery,
  onAddMatch,
  onEditMatch,
  onDeleteMatch,
  onManageLobby,
  onAddLobby,
  onDeleteLobby,
  onAdjustPoints,
  onNotify,
}: LobbyCardsViewProps) {
  const sortedLobbies = [...round.lobbies].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-4">
      {isAdmin && (
        <div className="flex items-center justify-between rounded-xl border border-dashed border-hex-gold/30 bg-hex-900/50 px-4 py-3">
          <div className="text-xs text-slate-300">
            Thứ tự bảng hiện tại:{' '}
            <span className="font-semibold text-hex-gold-light">
              {sortedLobbies.map((l) => `${l.name} (${l.playerIds.length}/${l.capacity})`).join(' < ')}
            </span>
          </div>
          <button
            type="button"
            onClick={onAddLobby}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hex-gold/40 bg-hex-gold/15 px-3 py-1.5 text-xs font-semibold text-hex-gold-light transition hover:bg-hex-gold/25"
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm bảng mới
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {sortedLobbies.map((lobby) => (
          <SingleLobbyCard
            key={lobby.id}
            lobby={lobby}
            round={round}
            players={players}
            adjustments={adjustments}
            settings={settings}
            isAdmin={isAdmin}
            searchQuery={searchQuery}
            onAddMatch={onAddMatch}
            onEditMatch={onEditMatch}
            onDeleteMatch={onDeleteMatch}
            onManageLobby={onManageLobby}
            onDeleteLobby={onDeleteLobby}
            onAdjustPoints={onAdjustPoints}
            onNotify={onNotify}
          />
        ))}
      </div>
    </div>
  );
}
