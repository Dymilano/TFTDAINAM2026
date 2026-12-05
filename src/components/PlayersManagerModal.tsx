'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Shuffle,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { parseBulkPlayers } from '@/lib/exportUtils';
import { distributePlayersToLobbies, SeedingMethod } from '@/lib/seeding';
import { Player, Round, TournamentData } from '@/lib/types';

interface PlayersManagerModalProps {
  tournament: TournamentData;
  activeRound: Round;
  onUpdateTournament: (next: TournamentData, message: string) => void;
  onClose: () => void;
}

type TabKey = 'list' | 'add' | 'bulk' | 'sub';

export function PlayersManagerModal({
  tournament,
  activeRound,
  onUpdateTournament,
  onClose,
}: PlayersManagerModalProps) {
  const [tab, setTab] = useState<TabKey>('list');
  const [search, setSearch] = useState('');

  // Single add
  const [name, setName] = useState('');
  const [riotId, setRiotId] = useState('');
  const [note, setNote] = useState('');
  const [assignLobbyId, setAssignLobbyId] = useState('');

  // Inline edit player
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRiotId, setEditRiotId] = useState('');

  // Bulk import
  const [bulkText, setBulkText] = useState('');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [autoDistributeR1, setAutoDistributeR1] = useState(true);
  const [distributeMethod, setDistributeMethod] = useState<SeedingMethod>('sequential');

  // Substitute
  const [targetPlayerId, setTargetPlayerId] = useState('');
  const [subName, setSubName] = useState('');
  const [subRiotId, setSubRiotId] = useState('');
  const [transferMatches, setTransferMatches] = useState(false);

  const parsedBulk = useMemo(() => parseBulkPlayers(bulkText), [bulkText]);

  const playerLobbyMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const lb of activeRound.lobbies) {
      for (const pid of lb.playerIds) {
        map.set(pid, lb.name);
      }
    }
    return map;
  }, [activeRound.lobbies]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tournament.players;
    return tournament.players.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.riotId ?? '').toLowerCase().includes(q)
    );
  }, [tournament.players, search]);

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const now = new Date().toISOString();
    const newPlayer: Player = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      riotId: riotId.trim() || undefined,
      note: note.trim() || undefined,
      seed: tournament.players.length + 1,
      createdAt: now,
    };

    const nextRounds = tournament.rounds.map((r) => {
      if (r.id !== activeRound.id || !assignLobbyId) return r;
      return {
        ...r,
        lobbies: r.lobbies.map((l) =>
          l.id === assignLobbyId
            ? { ...l, playerIds: [...l.playerIds, newPlayer.id] }
            : l
        ),
      };
    });

    onUpdateTournament(
      {
        ...tournament,
        players: [...tournament.players, newPlayer],
        rounds: nextRounds,
      },
      `Đã thêm VĐV ${newPlayer.name}`
    );

    setName('');
    setRiotId('');
    setNote('');
  };

  const handleBulkImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedBulk.length === 0) return;

    const now = new Date().toISOString();
    const existingPlayers = replaceExisting ? [] : tournament.players;
    const newPlayers: Player[] = parsedBulk.map((item, idx) => ({
      id: `p-${Date.now()}-${idx}`,
      name: item.name,
      riotId: item.riotId,
      note: item.note,
      seed: existingPlayers.length + idx + 1,
      createdAt: now,
    }));

    const combined = [...existingPlayers, ...newPlayers];

    const nextRounds = tournament.rounds.map((r, rIdx) => {
      if (replaceExisting && rIdx > 0) {
        return {
          ...r,
          lobbies: r.lobbies.map((l) => ({ ...l, playerIds: [], matches: [] })),
        };
      }
      if (r.id === 'r1' && autoDistributeR1) {
        const cleanedLobbies = replaceExisting
          ? r.lobbies.map((l) => ({ ...l, matches: [] }))
          : r.lobbies;
        return {
          ...r,
          lobbies: distributePlayersToLobbies(
            combined.map((p) => p.id),
            cleanedLobbies,
            distributeMethod
          ),
        };
      }
      return r;
    });

    onUpdateTournament(
      {
        ...tournament,
        players: combined,
        rounds: nextRounds,
        adjustments: replaceExisting ? [] : tournament.adjustments,
      },
      `Đã import ${newPlayers.length} VĐV${
        autoDistributeR1 ? ' và chia tự động vào 5 bảng Vòng 1' : ''
      }`
    );

    setBulkText('');
    setTab('list');
  };

  const handleStartEdit = (p: Player) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditRiotId(p.riotId ?? '');
  };

  const handleSaveEdit = () => {
    if (!editingId || !editName.trim()) return;
    const nextPlayers = tournament.players.map((p) =>
      p.id === editingId
        ? { ...p, name: editName.trim(), riotId: editRiotId.trim() || undefined }
        : p
    );
    onUpdateTournament(
      { ...tournament, players: nextPlayers },
      `Đã cập nhật thông tin VĐV ${editName.trim()}`
    );
    setEditingId(null);
  };

  const handleDeletePlayer = (playerId: string) => {
    const p = tournament.players.find((x) => x.id === playerId);
    if (!p) return;
    if (!window.confirm(`Xóa VĐV "${p.name}" khỏi giải đấu?`)) return;

    const nextPlayers = tournament.players.filter((x) => x.id !== playerId);
    const nextRounds = tournament.rounds.map((r) => ({
      ...r,
      lobbies: r.lobbies.map((l) => ({
        ...l,
        playerIds: l.playerIds.filter((id) => id !== playerId),
      })),
    }));

    onUpdateTournament(
      { ...tournament, players: nextPlayers, rounds: nextRounds },
      `Đã xóa VĐV ${p.name}`
    );
  };

  const handleAutoDistributeCurrentRound = (method: SeedingMethod) => {
    const allIds = tournament.players.map((p) => p.id);
    if (allIds.length === 0) return;

    const nextRounds = tournament.rounds.map((r) => {
      if (r.id !== activeRound.id) return r;
      return {
        ...r,
        lobbies: distributePlayersToLobbies(allIds, r.lobbies, method),
      };
    });

    onUpdateTournament(
      { ...tournament, rounds: nextRounds },
      `Đã chia ${allIds.length} VĐV vào các bảng ${activeRound.shortName} (${
        method === 'random' ? 'Ngẫu nhiên' : method === 'snake' ? 'Snake Seeding' : 'Theo thứ tự'
      })`
    );
  };

  const handleSubstitute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPlayerId || !subName.trim()) return;
    const oldPlayer = tournament.players.find((p) => p.id === targetPlayerId);
    if (!oldPlayer) return;

    const now = new Date().toISOString();
    const subPlayer: Player = {
      id: `sub-${Date.now()}`,
      name: subName.trim(),
      riotId: subRiotId.trim() || undefined,
      isSubstitute: true,
      replacedPlayerId: oldPlayer.id,
      note: `Thay thế cho ${oldPlayer.name}`,
      createdAt: now,
    };

    const nextRounds = tournament.rounds.map((r) => {
      if (r.id !== activeRound.id) return r;
      return {
        ...r,
        lobbies: r.lobbies.map((l) => {
          const hasTarget = l.playerIds.includes(targetPlayerId);
          const nextPlayerIds = hasTarget
            ? l.playerIds.map((id) => (id === targetPlayerId ? subPlayer.id : id))
            : l.playerIds;

          const nextMatches = transferMatches
            ? l.matches.map((m) => ({
                ...m,
                placements: m.placements.map((pl) =>
                  pl.playerId === targetPlayerId ? { ...pl, playerId: subPlayer.id } : pl
                ),
              }))
            : l.matches;

          return {
            ...l,
            playerIds: nextPlayerIds,
            matches: nextMatches,
          };
        }),
      };
    });

    onUpdateTournament(
      {
        ...tournament,
        players: [...tournament.players, subPlayer],
        rounds: nextRounds,
      },
      `Đã bổ sung/thay thế ${oldPlayer.name} bằng ${subPlayer.name} tại ${activeRound.shortName}`
    );

    setTargetPlayerId('');
    setSubName('');
    setSubRiotId('');
    setTab('list');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="hex-panel flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-hex-gold/25 bg-hex-900 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-hex-gold-light" />
            <div>
              <h2 className="text-lg font-bold text-white">
                Quản lý VĐV ({tournament.players.length} VĐV)
              </h2>
              <p className="text-xs text-slate-400">
                Thêm VĐV, import hàng loạt từ Excel/Text, chia bảng nhanh hoặc bổ sung/thay thế (Sub)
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

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-slate-800 bg-hex-950/70 px-5 py-2.5">
          {[
            { id: 'list', label: `Danh sách (${tournament.players.length})`, icon: Users },
            { id: 'add', label: 'Thêm VĐV lẻ', icon: UserPlus },
            { id: 'bulk', label: 'Import hàng loạt (Excel/Text)', icon: FileSpreadsheet },
            { id: 'sub', label: 'Bổ sung / Thay thế (Sub)', icon: RefreshCw },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as TabKey)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-hex-gold/20 text-hex-gold-light ring-1 ring-hex-gold/50'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'list' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Tìm tên VĐV hoặc Riot ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-hex-950 py-2 pl-9 pr-3 text-xs text-slate-200 focus:border-hex-gold focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAutoDistributeCurrentRound('sequential')}
                    className="inline-flex items-center gap-1 rounded-lg border border-hex-teal/40 bg-hex-teal/15 px-3 py-2 text-xs font-semibold text-hex-teal hover:bg-hex-teal/25"
                  >
                    Chia vào {activeRound.shortName} (A→E)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAutoDistributeCurrentRound('random')}
                    className="inline-flex items-center gap-1 rounded-lg border border-hex-gold/40 bg-hex-gold/15 px-3 py-2 text-xs font-semibold text-hex-gold-light hover:bg-hex-gold/25"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    Chia ngẫu nhiên
                  </button>
                </div>
              </div>

              <div className="max-h-[400px] overflow-y-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-hex-900 text-[11px] uppercase text-slate-400">
                    <tr>
                      <th className="w-12 px-3 py-2.5 text-center">#</th>
                      <th className="px-3 py-2.5">Tên VĐV</th>
                      <th className="px-3 py-2.5">Riot ID</th>
                      <th className="px-3 py-2.5 text-center">Bảng ({activeRound.shortName})</th>
                      <th className="w-24 px-3 py-2.5 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredPlayers.map((p, i) => {
                      const isEditing = editingId === p.id;
                      return (
                        <tr key={p.id} className="hover:bg-slate-800/40">
                          <td className="px-3 py-2 text-center text-slate-500">{i + 1}</td>
                          <td className="px-3 py-2 font-semibold text-slate-100">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="w-full rounded border border-hex-gold/60 bg-hex-950 px-2 py-1 text-xs text-white focus:outline-none"
                              />
                            ) : (
                              <>
                                {p.name}
                                {p.isSubstitute && (
                                  <span className="ml-1.5 rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] text-purple-300">
                                    SUB
                                  </span>
                                )}
                              </>
                            )}
                          </td>
                          <td className="px-3 py-2 text-slate-400">
                            {isEditing ? (
                              <input
                                type="text"
                                placeholder="RiotID#VN2"
                                value={editRiotId}
                                onChange={(e) => setEditRiotId(e.target.value)}
                                className="w-full rounded border border-slate-700 bg-hex-950 px-2 py-1 text-xs text-slate-200 focus:border-hex-gold focus:outline-none"
                              />
                            ) : (
                              p.riotId || '—'
                            )}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {playerLobbyMap.get(p.id) ? (
                              <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-hex-gold-light">
                                {playerLobbyMap.get(p.id)}
                              </span>
                            ) : (
                              <span className="text-slate-600">Chưa xếp</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {isEditing ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={handleSaveEdit}
                                  title="Lưu"
                                  className="rounded p-1 text-emerald-400 hover:bg-emerald-500/20"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  title="Hủy"
                                  className="rounded p-1 text-slate-400 hover:bg-slate-700"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(p)}
                                  title="Sửa tên / Riot ID"
                                  className="rounded p-1 text-slate-400 hover:bg-hex-gold/20 hover:text-hex-gold-light"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePlayer(p.id)}
                                  title="Xóa VĐV"
                                  className="rounded p-1 text-slate-500 hover:bg-rose-500/20 hover:text-rose-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredPlayers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          Không có VĐV nào. Hãy thêm VĐV hoặc Import hàng loạt!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'add' && (
            <form onSubmit={handleAddSingle} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Tên VĐV *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Nguyễn Văn A / K1an"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Riot ID (tùy chọn)
                  </label>
                  <input
                    type="text"
                    placeholder="VD: K1anTFT#VN2"
                    value={riotId}
                    onChange={(e) => setRiotId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Xếp ngay vào bảng ({activeRound.shortName})
                  </label>
                  <select
                    value={assignLobbyId}
                    onChange={(e) => setAssignLobbyId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                  >
                    <option value="">-- Chưa xếp bảng --</option>
                    {[...activeRound.lobbies]
                      .sort((a, b) => a.order - b.order)
                      .map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name} ({l.playerIds.length}/{l.capacity})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Ghi chú / Team (tùy chọn)
                  </label>
                  <input
                    type="text"
                    placeholder="VD: Hạt giống #1..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-5 py-2.5 text-xs font-bold text-hex-950 shadow-gold hover:brightness-110"
              >
                <UserPlus className="h-4 w-4" />
                Thêm VĐV vào giải
              </button>
            </form>
          )}

          {tab === 'bulk' && (
            <form onSubmit={handleBulkImport} className="space-y-4">
              <div className="rounded-lg border border-hex-teal/30 bg-hex-teal/5 p-3 text-xs text-slate-300">
                <p className="font-semibold text-hex-teal">
                  Dán danh sách VĐV trực tiếp từ Excel, Google Sheets hoặc Discord (mỗi VĐV 1 dòng):
                </p>
                <p className="mt-1 text-slate-400">
                  Hỗ trợ các định dạng: <code className="text-slate-200">Tên VĐV</code> ·{' '}
                  <code className="text-slate-200">Tên VĐV | RiotID#VN2</code> · hoặc copy 2 cột từ
                  Excel (<code className="text-slate-200">Tên[Tab]RiotID</code>). Tự bỏ số thứ tự đầu
                  dòng.
                </p>
              </div>

              <textarea
                rows={8}
                placeholder={`1. Em Chè | EmChe#VN2\n2. K1an | K1anTFT#KR1\n3. MidFeed | MidFeed#VN2\n...`}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-hex-950 p-3 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-hex-gold focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="accent-hex-gold"
                  />
                  Thay thế toàn bộ danh sách VĐV cũ (làm mới giải)
                </label>

                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={autoDistributeR1}
                    onChange={(e) => setAutoDistributeR1(e.target.checked)}
                    className="accent-hex-gold"
                  />
                  Tự chia vào 5 bảng Vòng 1 (8-8-7-7-7)
                </label>

                {autoDistributeR1 && (
                  <select
                    value={distributeMethod}
                    onChange={(e) => setDistributeMethod(e.target.value as SeedingMethod)}
                    className="rounded-lg border border-slate-700 bg-hex-950 px-2.5 py-1 text-xs text-slate-200"
                  >
                    <option value="sequential">Theo thứ tự (A→E)</option>
                    <option value="snake">Snake Seeding</option>
                    <option value="random">Ngẫu nhiên (Random)</option>
                  </select>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="text-xs text-slate-400">
                  Nhận diện được:{' '}
                  <strong className="text-hex-gold-light">{parsedBulk.length} VĐV</strong>
                </span>
                <button
                  type="submit"
                  disabled={parsedBulk.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-5 py-2 text-xs font-bold text-hex-950 shadow-gold hover:brightness-110 disabled:opacity-40"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Import {parsedBulk.length} VĐV
                </button>
              </div>
            </form>
          )}

          {tab === 'sub' && (
            <form onSubmit={handleSubstitute} className="space-y-4">
              <div className="rounded-lg border border-purple-500/30 bg-purple-500/10 p-3 text-xs text-purple-200">
                Dùng khi có VĐV bỏ cuộc hoặc cần <strong>bổ sung/thay thế (Sub)</strong> ngay trong{' '}
                <strong>{activeRound.name}</strong>.
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Chọn VĐV bị thay thế trong {activeRound.shortName} *
                </label>
                <select
                  required
                  value={targetPlayerId}
                  onChange={(e) => setTargetPlayerId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                >
                  <option value="">-- Chọn VĐV --</option>
                  {tournament.players.map((p) => {
                    const lb = playerLobbyMap.get(p.id);
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.riotId ? `(${p.riotId})` : ''} {lb ? `— ${lb}` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Tên VĐV thay thế (Sub) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Dự Bị 01"
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Riot ID VĐV thay thế
                  </label>
                  <input
                    type="text"
                    placeholder="VD: Sub01#VN2"
                    value={subRiotId}
                    onChange={(e) => setSubRiotId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={transferMatches}
                  onChange={(e) => setTransferMatches(e.target.checked)}
                  className="accent-hex-gold"
                />
                Kế thừa luôn điểm các trận đã đấu của VĐV cũ trong {activeRound.shortName} (nếu bỏ
                tích, VĐV mới bắt đầu từ 0 điểm)
              </label>

              <button
                type="submit"
                disabled={!targetPlayerId || !subName.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-purple-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-purple-400 disabled:opacity-40"
              >
                <RefreshCw className="h-4 w-4" />
                Xác nhận thay thế (Sub)
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
