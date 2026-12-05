import { DEFAULT_POINTS_TABLE } from './scoring';
import { Lobby, Match, Player, TournamentData } from './types';

export const DEFAULT_TOURNAMENT_ID = 'main';

export const DAINAM_2026_ROSTER: Record<string, string[]> = {
  'r1-a': [
    'Nguyễn Văn Tuấn Anh',
    'Nguyễn Hữu Tuấn',
    'Trịnh Đăng Phi',
    'Nguyễn Đức Lâm',
    'Phan Hiệp Quyền',
    'Phạm Hoàng Quân',
    'Nguyễn Duy Bảo',
    'Nguyễn Đăng Lộc',
  ],
  'r1-b': [
    'Phạm Anh Đức',
    'Trần Văn Quyền',
    'Nguyễn Đại Nghĩa',
    'Võ Minh Hiếu',
    'Trương Gia Bình',
    'Nguyễn Mạnh Tuấn',
    'Nguyễn Thành Long',
    'Nguyễn Hữu Ngọc Kiệt',
  ],
  'r1-c': [
    'Vũ Thành Đạt',
    'Nguyễn Đức Dương',
    'Hoàng Duy Anh',
    'Hoàng Quang Minh',
    'Lưu Tùng Dương',
    'Vũ Tiến Anh',
    'Thèn Kim Phi Hùng',
  ],
  'r1-d': [
    'Cao Minh Hưng',
    'Đỗ Thành Nam',
    'Đặng Đình Lâm',
    'Nguyễn Duy Mạnh',
    'Hồ Hải Anh',
    'Lê Khắc Tuyến',
    'Nguyễn Gia Huy',
  ],
  'r1-e': [
    'Lương Gia Bảo',
    'Trần Văn Gia Lâm',
    'Đặng Đình Tiến Đạt',
    'Đoàn Duy Mạnh',
    'Phạm Thu Hà',
    'Bùi Việt Hoàng',
    'Hoàng Tuấn Tú',
  ],
};

export function createEmptyTournament(): TournamentData {
  const now = new Date().toISOString();
  return {
    id: DEFAULT_TOURNAMENT_ID,
    name: 'GIẢI ESPORTS TFT MOBILE — DAINAM GAMES 2026',
    subtitle: 'Đại học Đại Nam · DNU Esports Club · 37 VĐV · 5 Bảng Đấu',
    seasonTag: 'DAINAM GAMES 2026',
    status: 'draft',
    settings: {
      pointsTable: { ...DEFAULT_POINTS_TABLE },
      defaultCheckmateThreshold: 20,
    },
    players: [],
    rounds: [
      {
        id: 'r1',
        name: 'Vòng 1 — Vòng Loại',
        shortName: 'Vòng 1',
        description:
          '37 VĐV chia 5 bảng (A, B: 8 VĐV · C, D, E: 7 VĐV). Đấu 4 trận, lấy Top 32 tổng điểm vào Vòng 2.',
        order: 1,
        matchesPerLobby: 4,
        qualificationMode: 'overall',
        qualifyCount: 32,
        lobbies: [
          { id: 'r1-a', name: 'Bảng A', order: 0, capacity: 8, playerIds: [], matches: [] },
          { id: 'r1-b', name: 'Bảng B', order: 1, capacity: 8, playerIds: [], matches: [] },
          { id: 'r1-c', name: 'Bảng C', order: 2, capacity: 7, playerIds: [], matches: [] },
          { id: 'r1-d', name: 'Bảng D', order: 3, capacity: 7, playerIds: [], matches: [] },
          { id: 'r1-e', name: 'Bảng E', order: 4, capacity: 7, playerIds: [], matches: [] },
        ],
      },
      {
        id: 'r2',
        name: 'Vòng 2 — Tứ Kết',
        shortName: 'Vòng 2',
        description:
          '32 VĐV chia 4 bảng (8 VĐV/bảng). Đấu 4 trận, lấy Top 4 mỗi bảng (16 VĐV) vào Vòng 3.',
        order: 2,
        matchesPerLobby: 4,
        qualificationMode: 'per_lobby',
        qualifyPerLobby: 4,
        lobbies: [
          { id: 'r2-a', name: 'Bảng 2A', order: 0, capacity: 8, playerIds: [], matches: [] },
          { id: 'r2-b', name: 'Bảng 2B', order: 1, capacity: 8, playerIds: [], matches: [] },
          { id: 'r2-c', name: 'Bảng 2C', order: 2, capacity: 8, playerIds: [], matches: [] },
          { id: 'r2-d', name: 'Bảng 2D', order: 3, capacity: 8, playerIds: [], matches: [] },
        ],
      },
      {
        id: 'r3',
        name: 'Vòng 3 — Bán Kết',
        shortName: 'Vòng 3',
        description:
          '16 VĐV chia 2 bảng (8 VĐV/bảng). Đấu 4 trận, lấy Top 4 mỗi bảng (8 VĐV) vào Chung Kết.',
        order: 3,
        matchesPerLobby: 4,
        qualificationMode: 'per_lobby',
        qualifyPerLobby: 4,
        lobbies: [
          { id: 'r3-a', name: 'Bảng 3A', order: 0, capacity: 8, playerIds: [], matches: [] },
          { id: 'r3-b', name: 'Bảng 3B', order: 1, capacity: 8, playerIds: [], matches: [] },
        ],
      },
      {
        id: 'r4',
        name: 'Chung Kết',
        shortName: 'Chung Kết',
        description:
          '8 VĐV xuất sắc nhất tranh ngôi Vô địch (hỗ trợ thể thức Checkmate 20 điểm + 1 Top 1 hoặc Tổng điểm).',
        order: 4,
        matchesPerLobby: 4,
        qualificationMode: 'finals',
        finalsFormat: 'checkmate',
        checkmateThreshold: 20,
        lobbies: [
          { id: 'r4-f', name: 'Chung Kết', order: 0, capacity: 8, playerIds: [], matches: [] },
        ],
      },
    ],
    adjustments: [],
    updatedAt: now,
  };
}

/**
 * Official DAINAM GAMES 2026 tournament with all 37 players assigned to Bảng A-E (0 matches played, ready for live scoring).
 */
export function createOfficialTournament(): TournamentData {
  const base = createEmptyTournament();
  const now = new Date().toISOString();

  const players: Player[] = [];
  let seedCounter = 1;

  const r1 = base.rounds[0];
  r1.lobbies = r1.lobbies.map((lobby) => {
    const names = DAINAM_2026_ROSTER[lobby.id] ?? [];
    const playerIds: string[] = [];

    for (const fullName of names) {
      const id = `p-${seedCounter}`;
      players.push({
        id,
        name: fullName,
        seed: seedCounter,
        createdAt: now,
      });
      playerIds.push(id);
      seedCounter++;
    }

    return {
      ...lobby,
      playerIds,
      matches: [],
    };
  });

  base.players = players;
  base.updatedAt = now;
  return base;
}

// Deterministic pseudo-random for optional demo mode
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const result = [...arr];
  let s = seed;
  for (let i = result.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Same 37 official players with 2 simulated Round 1 games for testing standings, cutlines & tiebreakers.
 */
export function createSampleTournament(): TournamentData {
  const base = createOfficialTournament();
  const now = new Date().toISOString();
  base.status = 'live';
  base.startedAt = now;

  const r1 = base.rounds[0];
  r1.lobbies = r1.lobbies.map((lobby: Lobby, lIdx: number) => {
    const matches: Match[] = [1, 2].map((gameNum) => {
      const shuffled = seededShuffle(lobby.playerIds, (lIdx + 1) * 100 + gameNum * 17);
      return {
        id: `${lobby.id}-g${gameNum}`,
        lobbyId: lobby.id,
        gameNumber: gameNum,
        placements: shuffled.map((pid, rIdx) => ({
          playerId: pid,
          rank: rIdx + 1,
        })),
        createdAt: now,
        updatedAt: now,
      };
    });
    return { ...lobby, matches };
  });

  base.updatedAt = now;
  return base;
}
