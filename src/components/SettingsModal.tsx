'use client';

import React, { useRef, useState } from 'react';
import {
  Database,
  Download,
  Flame,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  createEmptyTournament,
  createOfficialTournament,
  createSampleTournament,
} from '@/lib/defaultData';
import { downloadJsonFile } from '@/lib/exportUtils';
import { FinalsFormat, Round, TournamentData } from '@/lib/types';

interface SettingsModalProps {
  tournament: TournamentData;
  activeRound: Round;
  onUpdateTournament: (next: TournamentData, message: string) => void;
  onClose: () => void;
}

export function SettingsModal({
  tournament,
  activeRound,
  onUpdateTournament,
  onClose,
}: SettingsModalProps) {
  const [name, setName] = useState(tournament.name);
  const [subtitle, setSubtitle] = useState(tournament.subtitle);
  const [seasonTag, setSeasonTag] = useState(tournament.seasonTag);
  const [pointsTable, setPointsTable] = useState<Record<number, number>>({
    ...tournament.settings.pointsTable,
  });

  // Active round settings
  const [matchesPerLobby, setMatchesPerLobby] = useState(activeRound.matchesPerLobby);
  const [qualifyCount, setQualifyCount] = useState(activeRound.qualifyCount ?? 32);
  const [qualifyPerLobby, setQualifyPerLobby] = useState(activeRound.qualifyPerLobby ?? 4);
  const [finalsFormat, setFinalsFormat] = useState<FinalsFormat>(
    activeRound.finalsFormat ?? 'checkmate'
  );
  const [checkmateThreshold, setCheckmateThreshold] = useState(
    activeRound.checkmateThreshold ?? tournament.settings.defaultCheckmateThreshold ?? 20
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nextRounds = tournament.rounds.map((r) => {
      if (r.id !== activeRound.id) return r;
      return {
        ...r,
        matchesPerLobby,
        qualifyCount: r.qualificationMode === 'overall' ? qualifyCount : r.qualifyCount,
        qualifyPerLobby:
          r.qualificationMode === 'per_lobby' ? qualifyPerLobby : r.qualifyPerLobby,
        finalsFormat: r.qualificationMode === 'finals' ? finalsFormat : r.finalsFormat,
        checkmateThreshold:
          r.qualificationMode === 'finals' ? checkmateThreshold : r.checkmateThreshold,
      };
    });

    onUpdateTournament(
      {
        ...tournament,
        name: name.trim() || tournament.name,
        subtitle: subtitle.trim(),
        seasonTag: seasonTag.trim(),
        settings: {
          pointsTable,
          defaultCheckmateThreshold: checkmateThreshold,
        },
        rounds: nextRounds,
      },
      'Đã lưu cài đặt giải đấu'
    );
    onClose();
  };

  const handleLoadOfficial = () => {
    if (
      !window.confirm(
        'Nạp lại danh sách chính thức 37 VĐV DAINAM GAMES 2026 (5 bảng A-E, 0 trận)? Dữ liệu trận đấu hiện tại sẽ được làm mới.'
      )
    ) {
      return;
    }
    onUpdateTournament(
      createOfficialTournament(),
      'Đã nạp danh sách 37 VĐV chính thức DAINAM GAMES 2026'
    );
    onClose();
  };

  const handleLoadSample = () => {
    if (
      !window.confirm(
        'Tạo 2 trận đấu mô phỏng cho 37 VĐV DAINAM GAMES 2026 để test bảng xếp hạng? Dữ liệu hiện tại sẽ bị thay thế.'
      )
    ) {
      return;
    }
    onUpdateTournament(createSampleTournament(), 'Đã tải dữ liệu mô phỏng 2 trận Vòng 1');
    onClose();
  };

  const handleResetEmpty = () => {
    if (
      !window.confirm(
        'Xóa trắng toàn bộ VĐV & trận đấu để bắt đầu giải mới (giữ nguyên cấu trúc 4 vòng & 5 bảng A-E)?'
      )
    ) {
      return;
    }
    onUpdateTournament(createEmptyTournament(), 'Đã khởi tạo lại giải đấu trống');
    onClose();
  };

  const handleExportJson = () => {
    downloadJsonFile(
      tournament,
      `TFT_Backup_${new Date().toISOString().slice(0, 10)}.json`
    );
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as TournamentData;
      if (!Array.isArray(parsed.rounds) || !Array.isArray(parsed.players)) {
        alert('File JSON không đúng định dạng giải đấu TFT.');
        return;
      }
      onUpdateTournament(parsed, `Đã khôi phục dữ liệu từ ${file.name}`);
      onClose();
    } catch {
      alert('Không thể đọc file JSON.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="hex-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-hex-gold/25 bg-hex-900 px-5 py-4">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-hex-gold-light" />
            <h2 className="text-lg font-bold text-white">Cài đặt giải đấu & Dữ liệu</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-6 overflow-y-auto p-5">
          {/* General info */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-hex-gold-light">
              Thông tin giải đấu
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Tên giải đấu</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Nhãn mùa giải</label>
                <input
                  type="text"
                  value={seasonTag}
                  onChange={(e) => setSeasonTag(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Mô tả phụ</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-hex-950 px-3 py-2 text-xs text-slate-200 focus:border-hex-gold focus:outline-none"
              />
            </div>
          </div>

          {/* Active round config */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-hex-950/60 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-hex-teal">
              Cấu hình {activeRound.name}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Số trận tiêu chuẩn mỗi bảng
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={matchesPerLobby}
                  onChange={(e) => setMatchesPerLobby(Math.max(1, Number(e.target.value) || 4))}
                  className="w-full rounded-lg border border-slate-700 bg-hex-900 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                />
              </div>

              {activeRound.qualificationMode === 'overall' && (
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Số VĐV lấy đi tiếp (Top tổng)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={64}
                    value={qualifyCount}
                    onChange={(e) => setQualifyCount(Math.max(1, Number(e.target.value) || 32))}
                    className="w-full rounded-lg border border-slate-700 bg-hex-900 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                  />
                </div>
              )}

              {activeRound.qualificationMode === 'per_lobby' && (
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Số VĐV đầu mỗi bảng đi tiếp
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={qualifyPerLobby}
                    onChange={(e) =>
                      setQualifyPerLobby(Math.max(1, Number(e.target.value) || 4))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-hex-900 px-3 py-2 text-sm text-white focus:border-hex-gold focus:outline-none"
                  />
                </div>
              )}
            </div>

            {activeRound.qualificationMode === 'finals' && (
              <div className="mt-2 space-y-3 rounded-lg border border-orange-500/30 bg-orange-500/5 p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-300">
                  <Flame className="h-4 w-4" />
                  Thể thức Vòng Chung Kết
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setFinalsFormat('checkmate')}
                    className={`rounded-lg border p-2.5 text-left text-xs transition ${
                      finalsFormat === 'checkmate'
                        ? 'border-orange-400 bg-orange-500/20 text-orange-100'
                        : 'border-slate-800 bg-hex-900 text-slate-400'
                    }`}
                  >
                    <div className="font-bold">Checkmate (Chuẩn Riot Esports)</div>
                    <div className="mt-0.5 text-[11px] opacity-80">
                      Đạt mốc điểm + giành thêm 1 Top 1 là Vô địch
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinalsFormat('standard')}
                    className={`rounded-lg border p-2.5 text-left text-xs transition ${
                      finalsFormat === 'standard'
                        ? 'border-hex-gold bg-hex-gold/20 text-hex-gold-light'
                        : 'border-slate-800 bg-hex-900 text-slate-400'
                    }`}
                  >
                    <div className="font-bold">Tổng điểm N trận</div>
                    <div className="mt-0.5 text-[11px] opacity-80">
                      Đấu đủ số trận, ai cao điểm nhất vô địch
                    </div>
                  </button>
                </div>

                {finalsFormat === 'checkmate' && (
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-medium text-slate-300">
                      Mốc kích hoạt Checkmate (điểm):
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={50}
                      value={checkmateThreshold}
                      onChange={(e) =>
                        setCheckmateThreshold(Math.max(8, Number(e.target.value) || 20))
                      }
                      className="w-20 rounded-lg border border-orange-500/40 bg-hex-950 px-2.5 py-1.5 text-center text-sm font-bold text-orange-300 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Points Table */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-hex-gold-light">
              Thang điểm thứ hạng (Top 1 → Top 8)
            </h3>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((r) => (
                <div
                  key={r}
                  className="rounded-lg border border-slate-800 bg-hex-950 p-2 text-center"
                >
                  <div className="text-[10px] font-semibold text-slate-400">Top {r}</div>
                  <input
                    type="number"
                    value={pointsTable[r] ?? 0}
                    onChange={(e) =>
                      setPointsTable((prev) => ({
                        ...prev,
                        [r]: Number(e.target.value) || 0,
                      }))
                    }
                    className="mt-1 w-full rounded bg-hex-900 py-1 text-center text-sm font-bold text-hex-gold-light focus:outline-none focus:ring-1 focus:ring-hex-gold"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Backup & Demo Data */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-hex-950/60 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Database className="h-4 w-4 text-hex-teal" />
              Sao lưu & Khởi tạo dữ liệu
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-hex-gold/50 hover:text-hex-gold-light"
              >
                <Download className="h-3.5 w-3.5" />
                Backup JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-hex-teal/50 hover:text-hex-teal"
              >
                <Upload className="h-3.5 w-3.5" />
                Khôi phục JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                className="hidden"
              />
              <button
                type="button"
                onClick={handleLoadOfficial}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hex-teal/40 bg-hex-teal/15 px-3 py-2 text-xs font-semibold text-hex-teal hover:bg-hex-teal/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Nạp 37 VĐV DaiNam 2026 (0 trận)
              </button>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hex-gold/40 bg-hex-gold/10 px-3 py-2 text-xs font-semibold text-hex-gold-light hover:bg-hex-gold/20"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Mô phỏng 2 trận test
              </button>
              <button
                type="button"
                onClick={handleResetEmpty}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Làm mới giải trống
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-5 py-2 text-xs font-bold text-hex-950 shadow-gold hover:brightness-110"
            >
              <Save className="h-4 w-4" />
              Lưu cài đặt
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
