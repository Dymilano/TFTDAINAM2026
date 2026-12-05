'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, Plus, Save, Trash2, Users, X } from 'lucide-react';
import { Lobby, Player, Round } from '@/lib/types';

interface LobbyManagerModalProps {
  round: Round;
  lobby?: Lobby | null; // null = create new lobby
  allPlayers: Player[];
  onSave: (updatedRound: Round, message: string) => void;
  onClose: () => void;
}

export function LobbyManagerModal({
  round,
  lobby,
  allPlayers,
  onSave,
  onClose,
}: LobbyManagerModalProps) {
  const isNew = !lobby;
  const [name, setName] = useState(
    lobby?.name ?? `Bảng ${String.fromCharCode(65 + round.lobbies.length)}`
  );
  const [capacity, setCapacity] = useState<number>(lobby?.capacity ?? 8);
  const [order, setOrder] = useState<number>(lobby?.order ?? round.lobbies.length);
  const [playerIds, setPlayerIds] = useState<string[]>(lobby?.playerIds ?? []);
  const [selectedAddPlayerId, setSelectedAddPlayerId] = useState('');

  const playerMap = useMemo(
    () => new Map(allPlayers.map((p) => [p.id, p])),
    [allPlayers]
  );

  // Players assigned in OTHER lobbies of this round
  const otherLobbyMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const lb of round.lobbies) {
      if (lobby && lb.id === lobby.id) continue;
      for (const pid of lb.playerIds) map.set(pid, lb.name);
    }
    return map;
  }, [round.lobbies, lobby]);

  const availableToAdd = useMemo(() => {
    const inThis = new Set(playerIds);
    return allPlayers.filter((p) => !inThis.has(p.id));
  }, [allPlayers, playerIds]);

  const handleAddPlayer = () => {
    if (!selectedAddPlayerId) return;
    setPlayerIds((prev) => [...prev, selectedAddPlayerId]);
    setSelectedAddPlayerId('');
  };

  const handleRemovePlayer = (pid: string) => {
    setPlayerIds((prev) => prev.filter((id) => id !== pid));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const targetLobbyId = lobby?.id ?? `${round.id}-lb-${Date.now()}`;
    const selectedSet = new Set(playerIds);

    // Ensure players added to this lobby are removed from other lobbies in the same round (clean move)
    let nextLobbies = round.lobbies.map((l) => {
      if (l.id === targetLobbyId) {
        return {
          ...l,
          name: name.trim(),
          capacity,
          order,
          playerIds,
        };
      }
      return {
        ...l,
        playerIds: l.playerIds.filter((pid) => !selectedSet.has(pid)),
      };
    });

    if (isNew) {
      nextLobbies = [
        ...nextLobbies,
        {
          id: targetLobbyId,
          name: name.trim(),
          capacity,
          order,
          playerIds,
          matches: [],
        },
      ];
    }

    nextLobbies.sort((a, b) => a.order - b.order);

    onSave(
      { ...round, lobbies: nextLobbies },
      isNew ? `Đã thêm ${name.trim()} vào ${round.shortName}` : `Đã cập nhật ${name.trim()}`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="hex-panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-hex-gold/25 bg-hex-900 px-5 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-hex-teal" />
            <h2 className="text-lg font-bold text-white">
              {isNew ? `Thêm bảng mới (${round.shortName})` : `Chỉnh sửa ${lobby.name}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Tên bảng *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Số VĐV / bảng
              </label>
              <select
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
              >
                <option value={8}>8 VĐV (Top 1→8)</option>
                <option value={7}>7 VĐV (Top 1→7)</option>
                <option value={6}>6 VĐV</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Thứ tự bảng (A &lt; B &lt; C...)
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
              />
            </div>
          </div>

          {/* Add player to this lobby */}
          <div className="rounded-xl border border-slate-800 bg-hex-950/70 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                Danh sách VĐV trong bảng ({playerIds.length}/{capacity})
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <ArrowRightLeft className="h-3 w-3" /> Chọn VĐV từ bảng khác sẽ tự chuyển sang bảng
                này
              </span>
            </div>

            <div className="mb-3 flex gap-2">
              <select
                value={selectedAddPlayerId}
                onChange={(e) => setSelectedAddPlayerId(e.target.value)}
                className="flex-1 rounded-lg border border-slate-700 bg-hex-900 px-3 py-2 text-xs text-slate-100 focus:border-hex-gold focus:outline-none"
              >
                <option value="">-- Chọn VĐV để thêm / chuyển vào bảng --</option>
                {availableToAdd.map((p) => {
                  const other = otherLobbyMap.get(p.id);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.riotId ? ` (${p.riotId})` : ''}
                      {other ? ` [đang ở ${other}]` : ' [chưa xếp]'}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                onClick={handleAddPlayer}
                disabled={!selectedAddPlayerId}
                className="inline-flex items-center gap-1 rounded-lg bg-hex-teal/20 px-3 py-2 text-xs font-semibold text-hex-teal ring-1 ring-hex-teal/40 hover:bg-hex-teal/30 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {playerIds.map((pid, idx) => {
                const p = playerMap.get(pid);
                if (!p) return null;
                return (
                  <div
                    key={pid}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-hex-900 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 truncate">
                      <span className="mr-2 text-slate-500">{idx + 1}.</span>
                      <span className="font-semibold text-slate-100">{p.name}</span>
                      {p.riotId && (
                        <span className="ml-1.5 text-[11px] text-slate-400">{p.riotId}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePlayer(pid)}
                      className="rounded p-1 text-slate-500 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
              {playerIds.length === 0 && (
                <div className="col-span-full py-6 text-center text-xs text-slate-500">
                  Chưa có VĐV trong bảng này.
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-5 py-2 text-xs font-bold text-hex-950 shadow-gold hover:brightness-110"
            >
              <Save className="h-4 w-4" />
              Lưu bảng đấu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
