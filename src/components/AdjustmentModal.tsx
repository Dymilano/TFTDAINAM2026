'use client';

import React, { useState } from 'react';
import { PlusCircle, Trash2, X } from 'lucide-react';
import { Player, PointAdjustment, Round } from '@/lib/types';

interface AdjustmentModalProps {
  round: Round;
  players: Player[];
  adjustments: PointAdjustment[];
  initialPlayerId?: string;
  onAddAdjustment: (adj: PointAdjustment) => void;
  onDeleteAdjustment: (id: string) => void;
  onClose: () => void;
}

export function AdjustmentModal({
  round,
  players,
  adjustments,
  initialPlayerId = '',
  onAddAdjustment,
  onDeleteAdjustment,
  onClose,
}: AdjustmentModalProps) {
  const [playerId, setPlayerId] = useState(initialPlayerId);
  const [delta, setDelta] = useState<number>(-1);
  const [reason, setReason] = useState('');

  const roundAdjustments = adjustments.filter((a) => a.roundId === round.id);
  const playerMap = new Map(players.map((p) => [p.id, p]));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerId || delta === 0) return;

    onAddAdjustment({
      id: `adj-${Date.now()}`,
      playerId,
      roundId: round.id,
      delta,
      reason: reason.trim() || (delta > 0 ? 'Bổ sung điểm thưởng' : 'Trừ điểm vi phạm'),
      createdAt: new Date().toISOString(),
    });
    setReason('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="hex-panel flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-hex-gold/25 bg-hex-900 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              Bổ sung / Điều chỉnh điểm — {round.shortName}
            </h2>
            <p className="text-xs text-slate-400">
              Cộng điểm bù hoặc trừ điểm phạt (VD: trễ giờ, vi phạm luật) kèm ghi chú minh bạch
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

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-slate-800 bg-hex-950/70 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Vận động viên *
                </label>
                <select
                  required
                  value={playerId}
                  onChange={(e) => setPlayerId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-hex-900 px-3 py-2 text-xs text-white focus:border-hex-gold focus:outline-none"
                >
                  <option value="">-- Chọn VĐV --</option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.riotId ? `(${p.riotId})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Số điểm (+/-)
                </label>
                <input
                  type="number"
                  step={1}
                  value={delta}
                  onChange={(e) => setDelta(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-hex-900 px-3 py-2 text-center text-sm font-bold text-hex-gold-light focus:border-hex-gold focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Lý do điều chỉnh
              </label>
              <input
                type="text"
                placeholder="VD: Trễ giờ check-in lobby -1 điểm"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-hex-900 px-3 py-2 text-xs text-white focus:border-hex-gold focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!playerId || delta === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-4 py-2 text-xs font-bold text-hex-950 hover:brightness-110 disabled:opacity-40"
            >
              <PlusCircle className="h-4 w-4" />
              Áp dụng ({delta > 0 ? `+${delta}` : delta} điểm)
            </button>
          </form>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Lịch sử điều chỉnh trong {round.shortName} ({roundAdjustments.length})
            </h3>
            {roundAdjustments.length === 0 ? (
              <p className="rounded-lg border border-slate-800/80 bg-hex-950/50 py-6 text-center text-xs text-slate-500">
                Chưa có điều chỉnh điểm nào trong vòng này.
              </p>
            ) : (
              <div className="space-y-2">
                {roundAdjustments.map((adj) => {
                  const p = playerMap.get(adj.playerId);
                  return (
                    <div
                      key={adj.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-hex-900 px-3 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-100">
                          {p?.name ?? adj.playerId}
                        </span>
                        <span
                          className={`ml-2 rounded px-1.5 py-0.5 font-bold ${
                            adj.delta > 0
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {adj.delta > 0 ? `+${adj.delta}` : adj.delta}đ
                        </span>
                        <p className="mt-0.5 text-[11px] text-slate-400">{adj.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteAdjustment(adj.id)}
                        className="rounded p-1.5 text-slate-500 hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
