export interface Player {
  id: string;
  name: string;
  riotId?: string;
  note?: string;
  seed?: number;
  isSubstitute?: boolean;
  replacedPlayerId?: string;
  createdAt: string;
}

export interface PointAdjustment {
  id: string;
  playerId: string;
  roundId: string;
  delta: number; // + or -
  reason: string;
  createdAt: string;
}

export interface MatchPlacement {
  playerId: string;
  rank: number; // 1..8 (or 1..7 for 7-player lobby)
}

export interface Match {
  id: string;
  lobbyId: string;
  gameNumber: number; // 1, 2, 3, 4, 5...
  placements: MatchPlacement[];
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Lobby {
  id: string;
  name: string; // "Bảng A", "Bảng B", ...
  order: number; // 0, 1, 2, 3, 4 for A < B < C < D < E
  capacity: number; // 8 or 7
  playerIds: string[];
  matches: Match[];
}

export type QualificationMode = 'overall' | 'per_lobby' | 'finals';
export type FinalsFormat = 'checkmate' | 'standard';

export interface Round {
  id: string;
  name: string; // "Vòng 1", "Vòng 2", "Vòng 3", "Chung Kết"
  shortName: string; // "V1", "V2", "V3", "CK"
  description: string;
  order: number;
  matchesPerLobby: number; // default 4
  qualificationMode: QualificationMode;
  qualifyCount?: number; // e.g., 32 for Round 1 overall
  qualifyPerLobby?: number; // e.g., 4 for Round 2 and Round 3
  finalsFormat?: FinalsFormat; // for Finals round
  checkmateThreshold?: number; // default 20
  lobbies: Lobby[];
}

export interface TournamentSettings {
  pointsTable: Record<number, number>; // {1:8, 2:7, 3:6, 4:5, 5:4, 6:3, 7:2, 8:1}
  defaultCheckmateThreshold: number;
}

export type TournamentStatus = 'draft' | 'live' | 'finished';

export interface TournamentData {
  id: string;
  name: string;
  subtitle: string;
  seasonTag: string;
  status?: TournamentStatus;
  startedAt?: string;
  finishedAt?: string;
  settings: TournamentSettings;
  players: Player[];
  rounds: Round[];
  adjustments: PointAdjustment[];
  updatedAt: string;
}

export interface PlayerStanding {
  player: Player;
  rank: number;
  lobbyId?: string;
  lobbyName?: string;
  lobbyRank?: number;
  totalPoints: number;
  matchPoints: number;
  adjustmentPoints: number;
  gamesPlayed: number;
  matchRanks: Array<{ gameNumber: number; rank: number; points: number; matchId: string }>;
  top1Count: number;
  top4Count: number;
  placementCounts: Record<number, number>; // rank -> count
  latestRank: number | null;
  avgRank: number | null;
  qualified: boolean;
  eliminated: boolean;
  isCheckmate: boolean; // reached threshold in Checkmate Finals
  isChampion: boolean; // won Top 1 after reaching Checkmate threshold (or #1 finished)
  checkmateWinGame?: number;
  tiebreakReason?: string;
}

export type StorageBackend = 'supabase' | 'local-file' | 'memory';
