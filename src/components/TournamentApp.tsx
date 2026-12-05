'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Crown,
  Download,
  Flag,
  Flame,
  Gamepad2,
  KeyRound,
  LayoutGrid,
  ListOrdered,
  Lock,
  Play,
  Plus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  Tv,
  Unlock,
  Users,
} from 'lucide-react';
import { computeRoundOverallStandings } from '@/lib/scoring';
import { exportElementToPng, exportStandingsToCsv } from '@/lib/exportUtils';
import {
  FinalsFormat,
  Lobby,
  Match,
  PointAdjustment,
  Round,
  StorageBackend,
  TournamentData,
} from '@/lib/types';
import { StandingsTable } from './StandingsTable';
import { LobbyCardsView } from './LobbyCardsView';
import { MatchEntryModal } from './MatchEntryModal';
import { PlayersManagerModal } from './PlayersManagerModal';
import { LobbyManagerModal } from './LobbyManagerModal';
import { AdvanceRoundModal } from './AdvanceRoundModal';
import { AdjustmentModal } from './AdjustmentModal';
import { SettingsModal } from './SettingsModal';
import { ObsOverlayModal } from './ObsOverlayModal';

interface TournamentAppProps {
  initialData: TournamentData;
  initialBackend: StorageBackend;
  initialWarning?: string;
}

const LOCAL_STORAGE_KEY = 'tft_tournament_local_backup_v1';
const ADMIN_PIN_SESSION_KEY = 'tft_admin_pin_v1';

export function TournamentApp({
  initialData,
  initialBackend,
  initialWarning,
}: TournamentAppProps) {
  const [tournament, setTournament] = useState<TournamentData>(initialData);
  const [backend, setBackend] = useState<StorageBackend>(initialBackend);
  const [warning, setWarning] = useState<string | undefined>(initialWarning);
  const [activeRoundId, setActiveRoundId] = useState<string>(
    initialData.rounds[0]?.id ?? 'r1'
  );
  const [viewMode, setViewMode] = useState<'overall' | 'lobbies'>('overall');
  const [searchQuery, setSearchQuery] = useState('');

  // Admin state
  const [adminPin, setAdminPin] = useState<string | null>(null);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingStartAfterLogin, setPendingStartAfterLogin] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [saving, setSaving] = useState(false);

  // Modals
  const [matchModalState, setMatchModalState] = useState<{
    lobby: Lobby;
    match?: Match | null;
  } | null>(null);
  const [showPlayersModal, setShowPlayersModal] = useState(false);
  const [lobbyModalState, setLobbyModalState] = useState<{
    open: boolean;
    lobby: Lobby | null;
  }>({ open: false, lobby: null });
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [adjustmentModalPlayerId, setAdjustmentModalPlayerId] = useState<string | null>(null);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showObsModal, setShowObsModal] = useState(false);

  // Quick match lobby picker (when clicking "+ Nhập trận" from header)
  const [showQuickMatchPicker, setShowQuickMatchPicker] = useState(false);

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Export PNG ref
  const standingsCaptureRef = useRef<HTMLDivElement>(null);

  const isAdmin = Boolean(adminPin);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  // Restore session PIN & browser local fallback (only in memory mode without Supabase)
  useEffect(() => {
    try {
      const savedPin = sessionStorage.getItem(ADMIN_PIN_SESSION_KEY);
      if (savedPin) setAdminPin(savedPin);

      if (initialBackend === 'memory') {
        const localRaw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (localRaw) {
          const parsed = JSON.parse(localRaw) as TournamentData;
          if (parsed?.rounds?.length) setTournament(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [initialBackend]);

  // Live refresh for viewers every 6 seconds when Supabase/local-file is active and no modal is open
  const anyModalOpen =
    Boolean(matchModalState) ||
    showPlayersModal ||
    lobbyModalState.open ||
    showAdvanceModal ||
    showAdjustmentModal ||
    showSettingsModal ||
    showObsModal;

  const refreshFromServer = useCallback(async (silent = true) => {
    try {
      const res = await fetch('/api/tournament', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as {
        data?: TournamentData;
        backend?: StorageBackend;
        warning?: string;
      };
      if (json.data) {
        setTournament((prev) => {
          if (json.data!.updatedAt !== prev.updatedAt) {
            return json.data!;
          }
          return prev;
        });
      }
      if (json.backend) setBackend(json.backend);
      setWarning(json.warning);
      if (!silent) notify('Đã đồng bộ dữ liệu mới nhất');
    } catch {
      // ignore transient network errors
    }
  }, [notify]);

  useEffect(() => {
    if (backend === 'memory' || anyModalOpen || saving) return;
    const interval = setInterval(() => {
      void refreshFromServer(true);
    }, 6000);
    return () => clearInterval(interval);
  }, [backend, anyModalOpen, saving, refreshFromServer]);

  // Persist changes to server (+ browser localStorage mirror)
  const commitTournament = useCallback(
    async (next: TournamentData, successMessage: string) => {
      const stamped: TournamentData = {
        ...next,
        updatedAt: new Date().toISOString(),
      };
      setTournament(stamped);

      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(stamped));
      } catch {
        // ignore quota errors
      }

      if (!adminPin) {
        notify(successMessage);
        return;
      }

      setSaving(true);
      try {
        const res = await fetch('/api/tournament', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-pin': adminPin,
          },
          body: JSON.stringify({ data: stamped }),
        });

        if (res.status === 401) {
          setAdminPin(null);
          sessionStorage.removeItem(ADMIN_PIN_SESSION_KEY);
          notify('Phiên quản trị hết hạn. Vui lòng nhập lại mã PIN.');
          return;
        }

        const json = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !json.ok) {
          notify(`Đã cập nhật cục bộ nhưng lỗi đồng bộ: ${json.error || 'Unknown'}`);
        } else {
          notify(successMessage);
        }
      } catch {
        notify('Lỗi mạng khi lưu lên server — dữ liệu đã lưu tạm trên trình duyệt.');
      } finally {
        setSaving(false);
      }
    },
    [adminPin, notify]
  );

  const activeRound: Round = useMemo(
    () =>
      tournament.rounds.find((r) => r.id === activeRoundId) ?? tournament.rounds[0],
    [tournament.rounds, activeRoundId]
  );

  const nextRound: Round | undefined = useMemo(
    () => tournament.rounds.find((r) => r.order === activeRound.order + 1),
    [tournament.rounds, activeRound.order]
  );

  const overallStandings = useMemo(
    () =>
      computeRoundOverallStandings(
        activeRound,
        tournament.players,
        tournament.adjustments,
        tournament.settings
      ),
    [activeRound, tournament.players, tournament.adjustments, tournament.settings]
  );

  const totalMatchesEntered = useMemo(
    () => activeRound.lobbies.reduce((sum, l) => sum + l.matches.length, 0),
    [activeRound]
  );
  const totalExpectedMatches = activeRound.lobbies.length * activeRound.matchesPerLobby;

  const activeChampion = useMemo(
    () =>
      activeRound.qualificationMode === 'finals'
        ? overallStandings.find((s) => s.isChampion)
        : undefined,
    [activeRound, overallStandings]
  );

  const checkmatePlayers = useMemo(
    () =>
      activeRound.qualificationMode === 'finals' &&
      activeRound.finalsFormat === 'checkmate'
        ? overallStandings.filter((s) => s.isCheckmate && !s.isChampion)
        : [],
    [activeRound, overallStandings]
  );

  const tournamentStatus = useMemo(() => {
    if (tournament.status) return tournament.status;
    const anyMatches = tournament.rounds.some((r) =>
      r.lobbies.some((l) => l.matches.length > 0)
    );
    return anyMatches ? 'live' : 'draft';
  }, [tournament.status, tournament.rounds]);

  const handleStartTournament = useCallback(
    (overridePin?: string) => {
      if (!isAdmin && !overridePin) {
        setPendingStartAfterLogin(true);
        setShowPinModal(true);
        return;
      }
      const now = new Date().toISOString();
      const next: TournamentData = {
        ...tournament,
        status: 'live',
        startedAt: tournament.startedAt ?? now,
        finishedAt: undefined,
      };
      if (overridePin) {
        // Commit using freshly verified PIN
        const stamped = { ...next, updatedAt: now };
        setTournament(stamped);
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(stamped));
        } catch {
          // ignore
        }
        void fetch('/api/tournament', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-pin': overridePin,
          },
          body: JSON.stringify({ data: stamped }),
        });
        notify('🚀 Giải đấu đã chính thức BẮT ĐẦU! Sẵn sàng nhập điểm Vòng 1.');
      } else {
        void commitTournament(
          next,
          '🚀 Giải đấu đã chính thức BẮT ĐẦU! Sẵn sàng nhập điểm Vòng 1.'
        );
      }
      setViewMode('lobbies');
    },
    [isAdmin, tournament, commitTournament, notify]
  );

  const handleFinishTournament = () => {
    if (!window.confirm('Xác nhận kết thúc giải đấu và chốt bảng tổng sắp?')) return;
    void commitTournament(
      {
        ...tournament,
        status: 'finished',
        finishedAt: new Date().toISOString(),
      },
      '🏆 Giải đấu đã kết thúc thành công!'
    );
  };

  const handleReopenTournament = () => {
    void commitTournament(
      {
        ...tournament,
        status: 'live',
        finishedAt: undefined,
      },
      'Đã mở lại trạng thái Đang thi đấu'
    );
  };

  // Auth handlers
  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      });
      if (!res.ok) {
        setPinError('Mã PIN không đúng (mặc định là 1234 nếu chưa đổi trên Vercel).');
        return;
      }
      const cleanPin = pinInput.trim();
      setAdminPin(cleanPin);
      sessionStorage.setItem(ADMIN_PIN_SESSION_KEY, cleanPin);
      setShowPinModal(false);
      setPinInput('');
      if (pendingStartAfterLogin) {
        setPendingStartAfterLogin(false);
        handleStartTournament(cleanPin);
      } else {
        notify('Đã mở khóa chế độ Quản trị (BTC)');
      }
    } catch {
      setPinError('Không thể xác thực mã PIN lúc này.');
    }
  };

  const handleLockAdmin = () => {
    setAdminPin(null);
    sessionStorage.removeItem(ADMIN_PIN_SESSION_KEY);
    notify('Đã khóa chế độ Quản trị (chế độ Khán giả)');
  };

  // Match CRUD
  const handleSaveMatch = (match: Match) => {
    const nextRounds = tournament.rounds.map((r) => {
      if (r.id !== activeRound.id) return r;
      return {
        ...r,
        lobbies: r.lobbies.map((l) => {
          if (l.id !== match.lobbyId) return l;
          const exists = l.matches.some((m) => m.id === match.id);
          const nextMatches = exists
            ? l.matches.map((m) => (m.id === match.id ? match : m))
            : [...l.matches, match];
          nextMatches.sort((a, b) => a.gameNumber - b.gameNumber);
          return { ...l, matches: nextMatches };
        }),
      };
    });
    void commitTournament(
      {
        ...tournament,
        status: tournamentStatus === 'draft' ? 'live' : tournament.status,
        startedAt: tournament.startedAt ?? new Date().toISOString(),
        rounds: nextRounds,
      },
      `Đã lưu Trận ${match.gameNumber} (${matchModalState?.lobby.name})`
    );
    setMatchModalState(null);
  };

  const handleDeleteMatch = (lobbyId: string, matchId: string) => {
    if (!window.confirm('Xóa kết quả trận đấu này?')) return;
    const nextRounds = tournament.rounds.map((r) => {
      if (r.id !== activeRound.id) return r;
      return {
        ...r,
        lobbies: r.lobbies.map((l) =>
          l.id === lobbyId
            ? { ...l, matches: l.matches.filter((m) => m.id !== matchId) }
            : l
        ),
      };
    });
    void commitTournament({ ...tournament, rounds: nextRounds }, 'Đã xóa kết quả trận đấu');
  };

  // Lobby CRUD
  const handleSaveRoundFromLobbyModal = (updatedRound: Round, msg: string) => {
    const nextRounds = tournament.rounds.map((r) =>
      r.id === updatedRound.id ? updatedRound : r
    );
    void commitTournament({ ...tournament, rounds: nextRounds }, msg);
    setLobbyModalState({ open: false, lobby: null });
  };

  const handleDeleteLobby = (lobbyId: string) => {
    const lb = activeRound.lobbies.find((l) => l.id === lobbyId);
    if (!lb) return;
    if (!window.confirm(`Xóa "${lb.name}" và các trận đấu bên trong bảng này?`)) return;
    const nextRounds = tournament.rounds.map((r) =>
      r.id === activeRound.id
        ? { ...r, lobbies: r.lobbies.filter((l) => l.id !== lobbyId) }
        : r
    );
    void commitTournament(
      { ...tournament, rounds: nextRounds },
      `Đã xóa ${lb.name} khỏi ${activeRound.shortName}`
    );
  };

  // Advance round
  const handleConfirmAdvance = (updatedTargetRound: Round, msg: string) => {
    const nextRounds = tournament.rounds.map((r) =>
      r.id === updatedTargetRound.id ? updatedTargetRound : r
    );
    void commitTournament({ ...tournament, rounds: nextRounds }, msg);
    setShowAdvanceModal(false);
    setActiveRoundId(updatedTargetRound.id);
    setViewMode('lobbies');
  };

  // Toggle Finals Checkmate / Standard quickly
  const handleToggleFinalsFormat = () => {
    if (activeRound.qualificationMode !== 'finals') return;
    const nextFormat: FinalsFormat =
      activeRound.finalsFormat === 'checkmate' ? 'standard' : 'checkmate';
    const nextRounds = tournament.rounds.map((r) =>
      r.id === activeRound.id ? { ...r, finalsFormat: nextFormat } : r
    );
    void commitTournament(
      { ...tournament, rounds: nextRounds },
      `Đã chuyển Chung Kết sang thể thức ${
        nextFormat === 'checkmate' ? 'Checkmate' : 'Tổng điểm N trận'
      }`
    );
  };

  // Adjustments
  const handleAddAdjustment = (adj: PointAdjustment) => {
    void commitTournament(
      { ...tournament, adjustments: [adj, ...tournament.adjustments] },
      `Đã áp dụng ${adj.delta > 0 ? `+${adj.delta}` : adj.delta} điểm`
    );
  };

  const handleDeleteAdjustment = (id: string) => {
    void commitTournament(
      { ...tournament, adjustments: tournament.adjustments.filter((a) => a.id !== id) },
      'Đã xóa điều chỉnh điểm'
    );
  };

  // Export PNG / CSV
  const handleExportPng = async () => {
    if (!standingsCaptureRef.current) return;
    try {
      await exportElementToPng(
        standingsCaptureRef.current,
        `TFT_${activeRound.shortName}_BXH.png`
      );
      notify(`Đã tải ảnh PNG bảng xếp hạng ${activeRound.shortName}`);
    } catch {
      notify('Không thể xuất ảnh PNG.');
    }
  };

  const handleExportCsv = () => {
    const maxGames = Math.max(
      activeRound.matchesPerLobby,
      overallStandings.reduce(
        (m, s) => Math.max(m, s.matchRanks.reduce((x, r) => Math.max(x, r.gameNumber), 0)),
        0
      )
    );
    exportStandingsToCsv(overallStandings, activeRound.shortName, maxGames);
    notify(`Đã xuất file Excel/CSV cho ${activeRound.shortName}`);
  };

  const overallCutoff =
    activeRound.qualificationMode === 'overall' ? activeRound.qualifyCount ?? 32 : 0;

  return (
    <div className="min-h-screen pb-16">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-hex-gold/25 bg-hex-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-hex-gold/50 bg-gradient-to-br from-hex-gold/30 via-hex-900 to-hex-teal/20 shadow-gold">
              <Trophy className="h-6 w-6 text-hex-gold-light" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-base font-bold tracking-wide text-hex-gold-light sm:text-lg">
                  {tournament.name}
                </h1>
                <span className="rounded-full border border-hex-gold/30 bg-hex-gold/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-hex-gold-light">
                  {tournament.seasonTag}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    backend === 'supabase'
                      ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                      : 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      backend === 'supabase' ? 'bg-emerald-400 animate-pulse' : 'bg-sky-400'
                    }`}
                  />
                  {backend === 'supabase'
                    ? 'LIVE SYNC'
                    : backend === 'local-file'
                    ? 'LOCAL MODE'
                    : 'DEMO MODE'}
                </span>
              </div>
              <p className="text-xs text-slate-400">{tournament.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshFromServer(false)}
              title="Làm mới bảng điểm"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:border-hex-teal/50 hover:text-hex-teal"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Đồng bộ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowObsModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hex-teal/35 bg-hex-teal/10 px-3 py-2 text-xs font-semibold text-hex-teal transition hover:bg-hex-teal/20"
            >
              <Tv className="h-3.5 w-3.5" />
              OBS Overlay
            </button>

            {isAdmin ? (
              <button
                type="button"
                onClick={handleLockAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25"
              >
                <Unlock className="h-3.5 w-3.5" />
                BTC (Đang mở)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowPinModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-3.5 py-2 text-xs font-bold text-hex-950 shadow-gold transition hover:brightness-110"
              >
                <Lock className="h-3.5 w-3.5" />
                Đăng nhập BTC
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5 sm:px-6">
        {/* Optional warning banner when Supabase is not configured yet on Vercel */}
        {warning && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{warning}</span>
          </div>
        )}

        {/* Tournament Launch / Status Banner */}
        {tournamentStatus === 'draft' && (
          <section className="relative overflow-hidden rounded-2xl border border-hex-gold/45 bg-gradient-to-r from-hex-900 via-hex-800/95 to-hex-900 p-5 shadow-gold">
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                  Sẵn sàng khởi tranh · {tournament.players.length} VĐV ·{' '}
                  {tournament.rounds[0]?.lobbies.length ?? 5} Bảng đấu
                </div>
                <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                  Giải đấu chưa bắt đầu — Mọi bảng đấu đã sẵn sàng!
                </h2>
                <p className="text-xs text-slate-300">
                  Kiểm tra danh sách 37 VĐV ở 5 bảng A–E rồi bấm{' '}
                  <strong className="text-hex-gold-light">Bắt đầu giải đấu</strong> để chính thức
                  khởi tranh và bắt đầu nhập điểm các trận đấu.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleStartTournament()}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-hex-gold to-amber-500 px-6 py-3.5 text-sm font-extrabold uppercase tracking-wide text-hex-950 shadow-lg shadow-amber-500/30 transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.99]"
              >
                <Play className="h-5 w-5 fill-hex-950" />
                Bắt đầu giải đấu
              </button>
            </div>
          </section>
        )}

        {tournamentStatus === 'live' && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-gradient-to-r from-emerald-950/50 via-hex-900 to-hex-900 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                ĐANG THI ĐẤU
              </span>
              <span className="font-medium text-slate-200">
                Giải đấu đang diễn ra trực tiếp
                {tournament.startedAt
                  ? ` · Khởi tranh lúc ${new Date(tournament.startedAt).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : ''}
              </span>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={handleFinishTournament}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
              >
                <Flag className="h-3.5 w-3.5" />
                Kết thúc giải đấu
              </button>
            )}
          </section>
        )}

        {tournamentStatus === 'finished' && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-hex-900 to-amber-500/15 px-5 py-4 shadow-gold">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/25 ring-1 ring-amber-400/50">
                <Trophy className="h-6 w-6 text-amber-300" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                  🏆 Giải đấu đã kết thúc
                </div>
                <p className="text-sm font-semibold text-white">
                  {tournament.name} đã khép lại thành công!
                </p>
              </div>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={handleReopenTournament}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-hex-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-hex-gold/50 hover:text-hex-gold-light"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Mở lại giải đấu
              </button>
            )}
          </section>
        )}

        {/* Round Selector Tabs */}
        <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {tournament.rounds.map((r) => {
            const isSelected = r.id === activeRound.id;
            const lobbyPlayersCount = new Set(r.lobbies.flatMap((l) => l.playerIds)).size;
            const matchesDone = r.lobbies.reduce((sum, l) => sum + l.matches.length, 0);
            const matchesTotal = r.lobbies.length * r.matchesPerLobby;

            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRoundId(r.id)}
                className={`group relative overflow-hidden rounded-xl border p-3.5 text-left transition ${
                  isSelected
                    ? 'border-hex-gold bg-gradient-to-br from-hex-gold/20 via-hex-850 to-hex-900 shadow-gold'
                    : 'border-slate-800 bg-hex-900/75 hover:border-slate-700 hover:bg-hex-850'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      isSelected ? 'text-hex-gold-light' : 'text-slate-400'
                    }`}
                  >
                    {r.shortName}
                  </span>
                  <span className="rounded bg-hex-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                    {r.lobbies.length} bảng
                  </span>
                </div>
                <div className="mt-1 truncate text-sm font-bold text-white">
                  {r.qualificationMode === 'overall'
                    ? `Top ${r.qualifyCount} tổng`
                    : r.qualificationMode === 'per_lobby'
                    ? `Top ${r.qualifyPerLobby} mỗi bảng`
                    : r.finalsFormat === 'checkmate'
                    ? `Checkmate ${r.checkmateThreshold ?? 20}đ`
                    : `Tổng điểm ${r.matchesPerLobby} trận`}
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{lobbyPlayersCount} VĐV</span>
                  <span className="tabular-nums">
                    {matchesDone}/{matchesTotal} trận
                  </span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Admin Action Bar (visible when unlocked) */}
        {isAdmin && (
          <section className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-hex-gold/35 bg-gradient-to-r from-hex-gold/10 via-hex-900 to-hex-teal/10 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-bold text-hex-gold-light">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Bảng điều khiển BTC ({activeRound.shortName}):
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPlayersModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-hex-900 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-hex-gold/50 hover:text-hex-gold-light"
              >
                <Users className="h-3.5 w-3.5 text-hex-teal" />
                VĐV / Import / Sub ({tournament.players.length})
              </button>

              <button
                type="button"
                onClick={() => setShowQuickMatchPicker(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-3.5 py-1.5 text-xs font-bold text-hex-950 shadow-sm hover:brightness-110"
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                + Nhập điểm trận
              </button>

              <button
                type="button"
                onClick={() => setLobbyModalState({ open: true, lobby: null })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-hex-900 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-hex-teal/50 hover:text-hex-teal"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm bảng
              </button>

              <button
                type="button"
                onClick={() => {
                  setAdjustmentModalPlayerId(null);
                  setShowAdjustmentModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-hex-900 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-hex-gold/50"
              >
                <PlusCircle className="h-3.5 w-3.5 text-amber-400" />
                Bổ sung điểm (+/-)
              </button>

              {nextRound && (
                <button
                  type="button"
                  onClick={() => setShowAdvanceModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Chốt lên {nextRound.shortName}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-hex-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-hex-gold/50"
              >
                <Settings className="h-3.5 w-3.5" />
                Cài đặt
              </button>
            </div>
          </section>
        )}

        {/* Finals Checkmate / Champion Banner */}
        {activeRound.qualificationMode === 'finals' && (
          <section className="hex-panel overflow-hidden rounded-xl border-orange-500/35 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/25 to-orange-600/25 ring-1 ring-orange-400/40">
                  {activeChampion ? (
                    <Crown className="h-6 w-6 text-amber-300" />
                  ) : (
                    <Flame className="h-6 w-6 text-orange-400" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-amber-200">
                      {activeRound.finalsFormat === 'checkmate'
                        ? `Thể thức Chung Kết: CHECKMATE (${activeRound.checkmateThreshold ?? 20} điểm + 1 Top 1)`
                        : `Thể thức Chung Kết: TỔNG ĐIỂM ${activeRound.matchesPerLobby} TRẬN`}
                    </h2>
                  </div>
                  {activeChampion ? (
                    <p className="mt-0.5 text-sm font-bold text-amber-300">
                      🏆 NHÀ VÔ ĐỊCH: {activeChampion.player.name}{' '}
                      {activeChampion.player.riotId ? `(${activeChampion.player.riotId})` : ''} —{' '}
                      {activeChampion.totalPoints} điểm
                      {activeChampion.checkmateWinGame
                        ? ` (Chốt Top 1 Checkmate tại Trận ${activeChampion.checkmateWinGame}!)`
                        : ''}
                    </p>
                  ) : checkmatePlayers.length > 0 ? (
                    <p className="mt-0.5 text-xs text-orange-200">
                      🔥 Đang ở ngưỡng Checkmate (chỉ cần thêm 1 Top 1 để Vô địch):{' '}
                      <strong>
                        {checkmatePlayers.map((p) => `${p.player.name} (${p.totalPoints}đ)`).join(', ')}
                      </strong>
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-slate-400">
                      {activeRound.finalsFormat === 'checkmate'
                        ? `Chưa có VĐV nào chạm mốc ${activeRound.checkmateThreshold ?? 20} điểm Checkmate.`
                        : 'Xếp hạng theo tổng điểm tích lũy và chỉ số phụ chuẩn TFT Esports.'}
                    </p>
                  )}
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={handleToggleFinalsFormat}
                  className="rounded-lg border border-orange-400/40 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-200 hover:bg-orange-500/25"
                >
                  Đổi sang:{' '}
                  {activeRound.finalsFormat === 'checkmate' ? 'Tổng điểm N trận' : 'Checkmate'}
                </button>
              )}
            </div>
          </section>
        )}

        {/* Toolbar: View Switch, Search, Points Reference, Export */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-800 bg-hex-900 p-1">
              <button
                type="button"
                onClick={() => setViewMode('overall')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  viewMode === 'overall'
                    ? 'bg-hex-gold/20 text-hex-gold-light shadow-sm ring-1 ring-hex-gold/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ListOrdered className="h-3.5 w-3.5" />
                Bảng Xếp Hạng Tổng
              </button>
              <button
                type="button"
                onClick={() => setViewMode('lobbies')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  viewMode === 'lobbies'
                    ? 'bg-hex-gold/20 text-hex-gold-light shadow-sm ring-1 ring-hex-gold/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Theo Từng Bảng ({activeRound.lobbies.length})
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Tìm VĐV / Bảng..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-44 rounded-xl border border-slate-800 bg-hex-900 py-2 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-hex-gold focus:outline-none sm:w-56"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPng}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-hex-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-hex-gold/50 hover:text-hex-gold-light"
            >
              <Camera className="h-3.5 w-3.5" />
              Xuất ảnh PNG
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-hex-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-hex-teal/50 hover:text-hex-teal"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất Excel (CSV)
            </button>
          </div>
        </section>

        {/* Main View */}
        {viewMode === 'overall' ? (
          <section ref={standingsCaptureRef} className="hex-panel overflow-hidden rounded-2xl">
            {/* Poster Header (also looks awesome in exported PNG) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hex-gold/25 bg-gradient-to-r from-hex-850 via-hex-900 to-hex-850 px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-hex-gold-light">
                    {activeRound.name}
                  </h2>
                  <span className="rounded-md bg-hex-teal/15 px-2 py-0.5 text-[11px] font-semibold text-hex-teal">
                    {overallStandings.length} VĐV
                  </span>
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300 tabular-nums">
                    Tiến độ: {totalMatchesEntered}/{totalExpectedMatches} trận
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{activeRound.description}</p>
              </div>

              {/* Scoring Legend Pill */}
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-hex-950/80 px-3 py-2 text-[11px]">
                <span className="mr-1 font-semibold text-slate-400">Thang điểm:</span>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((r) => (
                  <span key={r} className="rounded bg-slate-900 px-1.5 py-0.5 tabular-nums">
                    <span className="text-slate-400">#{r}:</span>
                    <span className="ml-0.5 font-bold text-hex-gold-light">
                      {tournament.settings.pointsTable[r]}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <StandingsTable
              standings={overallStandings}
              round={activeRound}
              showLobbyColumn={activeRound.lobbies.length > 1}
              cutoffRank={overallCutoff}
              cutoffLabel={
                overallCutoff > 0
                  ? `TOP ${overallCutoff} TỔNG ĐIỂM VÀO ${nextRound?.shortName?.toUpperCase() || 'VÒNG TIẾP THEO'}`
                  : undefined
              }
              isAdmin={isAdmin}
              onAdjustPoints={(pid) => {
                setAdjustmentModalPlayerId(pid);
                setShowAdjustmentModal(true);
              }}
              searchQuery={searchQuery}
            />

            {/* Footer Tie-breaker legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-hex-950/70 px-5 py-3 text-[11px] text-slate-400">
              <span>
                <strong className="text-slate-300">Luật Tie-breaker (TFT Esports):</strong> Tổng
                điểm → Số Top 1 → Số Top 4 → Số lần Top 2, 3, 5, 6, 7 → Hạng trận gần nhất.
              </span>
              <span className="tabular-nums text-slate-500">
                Cập nhật:{' '}
                {new Date(tournament.updatedAt).toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>
          </section>
        ) : (
          <div ref={standingsCaptureRef}>
            <LobbyCardsView
              round={activeRound}
              players={tournament.players}
              adjustments={tournament.adjustments}
              settings={tournament.settings}
              isAdmin={isAdmin}
              searchQuery={searchQuery}
              onAddMatch={(lobby) => setMatchModalState({ lobby, match: null })}
              onEditMatch={(lobby, match) => setMatchModalState({ lobby, match })}
              onDeleteMatch={handleDeleteMatch}
              onManageLobby={(lobby) => setLobbyModalState({ open: true, lobby })}
              onAddLobby={() => setLobbyModalState({ open: true, lobby: null })}
              onDeleteLobby={handleDeleteLobby}
              onAdjustPoints={(pid) => {
                setAdjustmentModalPlayerId(pid);
                setShowAdjustmentModal(true);
              }}
              onNotify={notify}
            />
          </div>
        )}
      </main>

      {/* PIN Login Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="hex-panel w-full max-w-sm rounded-2xl p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hex-gold/20 text-hex-gold-light">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  {pendingStartAfterLogin ? 'Xác nhận Bắt đầu giải đấu' : 'Đăng nhập Quản trị (BTC)'}
                </h2>
                <p className="text-xs text-slate-400">
                  {pendingStartAfterLogin
                    ? 'Nhập mã PIN BTC để chính thức khởi tranh giải đấu'
                    : 'Nhập mã PIN để thêm VĐV, nhập điểm & chia bảng'}
                </p>
              </div>
            </div>
            <form onSubmit={handleUnlockSubmit} className="space-y-4">
              <input
                type="password"
                autoFocus
                placeholder="Nhập mã PIN (mặc định: 1234)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-hex-950 px-4 py-3 text-center text-lg font-bold tracking-[0.3em] text-hex-gold-light focus:border-hex-gold focus:outline-none"
              />
              {pinError && <p className="text-xs text-rose-400">{pinError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowPinModal(false);
                    setPendingStartAfterLogin(false);
                    setPinError('');
                  }}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-gradient-to-r from-hex-gold to-amber-500 px-5 py-2 text-xs font-bold text-hex-950 hover:brightness-110"
                >
                  {pendingStartAfterLogin ? 'Xác nhận & Bắt đầu' : 'Mở khóa BTC'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Match Lobby Picker Modal */}
      {showQuickMatchPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="hex-panel w-full max-w-md rounded-2xl p-5">
            <h2 className="text-base font-bold text-white">
              Chọn bảng để nhập điểm trận ({activeRound.shortName})
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Chọn 1 bảng đấu bên dưới để mở giao diện nhập Top 1→8 siêu tốc.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[...activeRound.lobbies]
                .sort((a, b) => a.order - b.order)
                .map((lb) => (
                  <button
                    key={lb.id}
                    type="button"
                    onClick={() => {
                      setShowQuickMatchPicker(false);
                      setMatchModalState({ lobby: lb, match: null });
                    }}
                    className="flex items-center justify-between rounded-xl border border-slate-700 bg-hex-900 px-4 py-3 text-left transition hover:border-hex-gold hover:bg-hex-gold/10"
                  >
                    <div>
                      <div className="text-sm font-bold text-hex-gold-light">{lb.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {lb.playerIds.length} VĐV · Trận {lb.matches.length + 1}
                      </div>
                    </div>
                    <Plus className="h-4 w-4 text-hex-gold" />
                  </button>
                ))}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowQuickMatchPicker(false)}
                className="rounded-lg border border-slate-700 px-4 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {matchModalState && (
        <MatchEntryModal
          lobby={matchModalState.lobby}
          existingMatch={matchModalState.match}
          allPlayers={tournament.players}
          settings={tournament.settings}
          onSave={handleSaveMatch}
          onClose={() => setMatchModalState(null)}
        />
      )}

      {showPlayersModal && (
        <PlayersManagerModal
          tournament={tournament}
          activeRound={activeRound}
          onUpdateTournament={(next, msg) => void commitTournament(next, msg)}
          onClose={() => setShowPlayersModal(false)}
        />
      )}

      {lobbyModalState.open && (
        <LobbyManagerModal
          round={activeRound}
          lobby={lobbyModalState.lobby}
          allPlayers={tournament.players}
          onSave={handleSaveRoundFromLobbyModal}
          onClose={() => setLobbyModalState({ open: false, lobby: null })}
        />
      )}

      {showAdvanceModal && nextRound && (
        <AdvanceRoundModal
          tournament={tournament}
          sourceRound={activeRound}
          targetRound={nextRound}
          onConfirm={handleConfirmAdvance}
          onClose={() => setShowAdvanceModal(false)}
        />
      )}

      {showAdjustmentModal && (
        <AdjustmentModal
          round={activeRound}
          players={tournament.players}
          adjustments={tournament.adjustments}
          initialPlayerId={adjustmentModalPlayerId ?? ''}
          onAddAdjustment={handleAddAdjustment}
          onDeleteAdjustment={handleDeleteAdjustment}
          onClose={() => setShowAdjustmentModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          tournament={tournament}
          activeRound={activeRound}
          onUpdateTournament={(next, msg) => void commitTournament(next, msg)}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showObsModal && (
        <ObsOverlayModal
          rounds={tournament.rounds}
          activeRoundId={activeRound.id}
          onClose={() => setShowObsModal(false)}
        />
      )}

      {/* Floating Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-hex-gold/50 bg-hex-900/95 px-4 py-3 text-xs font-semibold text-hex-gold-light shadow-2xl backdrop-blur-md">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
