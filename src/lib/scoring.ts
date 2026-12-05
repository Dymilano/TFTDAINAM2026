import {
  Lobby,
  Player,
  PlayerStanding,
  PointAdjustment,
  Round,
  TournamentSettings,
} from './types';

export const DEFAULT_POINTS_TABLE: Record<number, number> = {
  1: 8,
  2: 7,
  3: 6,
  4: 5,
  5: 4,
  6: 3,
  7: 2,
  8: 1,
};

export function getPointsForRank(
  rank: number,
  pointsTable: Record<number, number> = DEFAULT_POINTS_TABLE
): number {
  return pointsTable[rank] ?? Math.max(0, 9 - rank);
}

interface RawRow {
  player: Player;
  lobbyId?: string;
  lobbyName?: string;
  totalPoints: number;
  matchPoints: number;
  adjustmentPoints: number;
  gamesPlayed: number;
  matchRanks: Array<{ gameNumber: number; rank: number; points: number; matchId: string }>;
  top1Count: number;
  top4Count: number;
  placementCounts: Record<number, number>;
  latestRank: number | null;
  avgRank: number | null;
  isCheckmate: boolean;
  isChampion: boolean;
  checkmateWinGame?: number;
}

/**
 * Standard TFT Esports Tie-breaker comparator:
 * 1. Checkmate Champion always #1
 * 2. Total Points (desc)
 * 3. Top 1 count (Wins) (desc)
 * 4. Top 4 count (1st-4th) (desc)
 * 5. Most 2nds, then 3rds, 4ths, 5ths, 6ths, 7ths, 8ths (desc)
 * 6. Best placement in latest match (asc)
 * 7. Alphabetical name fallback
 */
export function compareRawStandings(a: RawRow, b: RawRow): { diff: number; reason?: string } {
  if (a.isChampion !== b.isChampion) {
    return {
      diff: a.isChampion ? -1 : 1,
      reason: 'Vô địch Checkmate',
    };
  }

  if (a.totalPoints !== b.totalPoints) {
    return { diff: b.totalPoints - a.totalPoints };
  }

  if (a.top1Count !== b.top1Count) {
    return {
      diff: b.top1Count - a.top1Count,
      reason: `Hơn số lần Top 1 (${Math.max(a.top1Count, b.top1Count)} vs ${Math.min(a.top1Count, b.top1Count)})`,
    };
  }

  if (a.top4Count !== b.top4Count) {
    return {
      diff: b.top4Count - a.top4Count,
      reason: `Hơn số lần Top 4 (${Math.max(a.top4Count, b.top4Count)} vs ${Math.min(a.top4Count, b.top4Count)})`,
    };
  }

  for (let r = 2; r <= 8; r++) {
    const ca = a.placementCounts[r] ?? 0;
    const cb = b.placementCounts[r] ?? 0;
    if (ca !== cb) {
      return {
        diff: cb - ca,
        reason: `Hơn số lần hạng #${r} (${Math.max(ca, cb)} vs ${Math.min(ca, cb)})`,
      };
    }
  }

  const la = a.latestRank ?? 99;
  const lb = b.latestRank ?? 99;
  if (la !== lb) {
    return {
      diff: la - lb,
      reason: `Hơn hạng trận gần nhất (#${Math.min(la, lb)} vs #${Math.max(la, lb)})`,
    };
  }

  return { diff: a.player.name.localeCompare(b.player.name, 'vi') };
}

function buildRawRow(
  player: Player,
  lobby: Lobby | undefined,
  round: Round,
  adjustments: PointAdjustment[],
  settings: TournamentSettings
): RawRow {
  const pointsTable = settings.pointsTable ?? DEFAULT_POINTS_TABLE;
  const isCheckmateFinals =
    round.qualificationMode === 'finals' && round.finalsFormat === 'checkmate';
  const checkmateThreshold =
    round.checkmateThreshold ?? settings.defaultCheckmateThreshold ?? 20;

  const roundAdjustments = adjustments.filter(
    (adj) => adj.playerId === player.id && adj.roundId === round.id
  );
  const adjustmentPoints = roundAdjustments.reduce((sum, a) => sum + a.delta, 0);

  // Collect all matches in this round where the player participated
  // (Supports player participating in their lobby or even if moved mid-round)
  const playerMatches: Array<{
    gameNumber: number;
    rank: number;
    points: number;
    matchId: string;
    createdAt: string;
  }> = [];

  for (const lb of round.lobbies) {
    for (const match of lb.matches) {
      const p = match.placements.find((pl) => pl.playerId === player.id);
      if (p) {
        playerMatches.push({
          gameNumber: match.gameNumber,
          rank: p.rank,
          points: getPointsForRank(p.rank, pointsTable),
          matchId: match.id,
          createdAt: match.createdAt,
        });
      }
    }
  }

  playerMatches.sort((a, b) => a.gameNumber - b.gameNumber);

  let runningPoints = adjustmentPoints;
  let matchPoints = 0;
  let top1Count = 0;
  let top4Count = 0;
  const placementCounts: Record<number, number> = {};
  let isCheckmate = false;
  let isChampion = false;
  let checkmateWinGame: number | undefined;

  if (isCheckmateFinals && runningPoints >= checkmateThreshold) {
    isCheckmate = true;
  }

  for (const m of playerMatches) {
    // Checkmate check BEFORE adding this game's points:
    // If player already had >= threshold before entering this game and got 1st -> CHAMPION!
    if (isCheckmateFinals && !isChampion && runningPoints >= checkmateThreshold && m.rank === 1) {
      isChampion = true;
      checkmateWinGame = m.gameNumber;
    }

    matchPoints += m.points;
    runningPoints += m.points;
    if (m.rank === 1) top1Count++;
    if (m.rank <= 4) top4Count++;
    placementCounts[m.rank] = (placementCounts[m.rank] ?? 0) + 1;

    if (isCheckmateFinals && runningPoints >= checkmateThreshold) {
      isCheckmate = true;
    }
  }

  const gamesPlayed = playerMatches.length;
  const latestRank = gamesPlayed > 0 ? playerMatches[gamesPlayed - 1].rank : null;
  const avgRank =
    gamesPlayed > 0
      ? Number(
          (
            playerMatches.reduce((acc, m) => acc + m.rank, 0) / gamesPlayed
          ).toFixed(2)
        )
      : null;

  return {
    player,
    lobbyId: lobby?.id,
    lobbyName: lobby?.name,
    totalPoints: matchPoints + adjustmentPoints,
    matchPoints,
    adjustmentPoints,
    gamesPlayed,
    matchRanks: playerMatches.map(({ gameNumber, rank, points, matchId }) => ({
      gameNumber,
      rank,
      points,
      matchId,
    })),
    top1Count,
    top4Count,
    placementCounts,
    latestRank,
    avgRank,
    isCheckmate,
    isChampion,
    checkmateWinGame,
  };
}

function finalizeRows(
  rawRows: RawRow[],
  qualifyCutoff: number,
  hasAnyMatches: boolean,
  isFinals: boolean,
  isCheckmateFinals: boolean
): PlayerStanding[] {
  // If multiple players somehow won checkmate in different games, only the earliest game wins
  if (isCheckmateFinals) {
    const champs = rawRows.filter((r) => r.isChampion);
    if (champs.length > 1) {
      const earliestGame = Math.min(...champs.map((c) => c.checkmateWinGame ?? 999));
      rawRows.forEach((r) => {
        if (r.isChampion && (r.checkmateWinGame ?? 999) > earliestGame) {
          r.isChampion = false;
        }
      });
    }
  }

  const sorted = [...rawRows].sort((a, b) => compareRawStandings(a, b).diff);

  return sorted.map((row, index) => {
    const rank = index + 1;
    let tiebreakReason: string | undefined;

    if (index > 0 && sorted[index - 1].totalPoints === row.totalPoints) {
      const cmp = compareRawStandings(sorted[index - 1], row);
      if (cmp.reason) tiebreakReason = `Xếp sau #${index}: ${cmp.reason}`;
    } else if (
      index < sorted.length - 1 &&
      sorted[index + 1].totalPoints === row.totalPoints
    ) {
      const cmp = compareRawStandings(row, sorted[index + 1]);
      if (cmp.reason) tiebreakReason = `Xếp trên #${index + 2}: ${cmp.reason}`;
    }

    const qualified =
      !isFinals && hasAnyMatches && qualifyCutoff > 0 && rank <= qualifyCutoff;
    const eliminated =
      !isFinals && hasAnyMatches && qualifyCutoff > 0 && rank > qualifyCutoff;

    const isStandardChampion =
      isFinals && !isCheckmateFinals && hasAnyMatches && rank === 1;

    return {
      ...row,
      rank,
      qualified,
      eliminated,
      isChampion: isCheckmateFinals ? row.isChampion : isStandardChampion,
      tiebreakReason,
    };
  });
}

export function computeLobbyStandings(
  lobby: Lobby,
  round: Round,
  players: Player[],
  adjustments: PointAdjustment[],
  settings: TournamentSettings
): PlayerStanding[] {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const idSet = new Set(lobby.playerIds);
  // Also include players who have recorded matches in this lobby even if removed/subbed
  for (const m of lobby.matches) {
    for (const pl of m.placements) idSet.add(pl.playerId);
  }

  const lobbyPlayers: Player[] = [];
  for (const pid of idSet) {
    const p = playerMap.get(pid);
    if (p) lobbyPlayers.push(p);
  }

  const rawRows = lobbyPlayers.map((p) =>
    buildRawRow(p, lobby, round, adjustments, settings)
  );

  const hasAnyMatches = lobby.matches.length > 0;
  const isFinals = round.qualificationMode === 'finals';
  const isCheckmateFinals = isFinals && round.finalsFormat === 'checkmate';
  const qualifyCutoff =
    round.qualificationMode === 'per_lobby' ? round.qualifyPerLobby ?? 4 : 0;

  const standings = finalizeRows(
    rawRows,
    qualifyCutoff,
    hasAnyMatches,
    isFinals,
    isCheckmateFinals
  );

  return standings.map((s) => ({ ...s, lobbyRank: s.rank }));
}

export function computeRoundOverallStandings(
  round: Round,
  players: Player[],
  adjustments: PointAdjustment[],
  settings: TournamentSettings
): PlayerStanding[] {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const lobbyByPlayer = new Map<string, Lobby>();

  const sortedLobbies = [...round.lobbies].sort((a, b) => a.order - b.order);
  for (const lobby of sortedLobbies) {
    for (const pid of lobby.playerIds) {
      lobbyByPlayer.set(pid, lobby);
    }
    for (const match of lobby.matches) {
      for (const pl of match.placements) {
        if (!lobbyByPlayer.has(pl.playerId)) {
          lobbyByPlayer.set(pl.playerId, lobby);
        }
      }
    }
  }

  // If round 1 has unassigned players, still show them only if they are assigned OR if it's round 1 and lobbies are empty
  const participantIds = new Set<string>(lobbyByPlayer.keys());
  if (round.order === 1 && participantIds.size === 0) {
    players.forEach((p) => participantIds.add(p.id));
  }

  const rawRows: RawRow[] = [];
  for (const pid of participantIds) {
    const p = playerMap.get(pid);
    if (!p) continue;
    rawRows.push(buildRawRow(p, lobbyByPlayer.get(pid), round, adjustments, settings));
  }

  const hasAnyMatches = round.lobbies.some((l) => l.matches.length > 0);
  const isFinals = round.qualificationMode === 'finals';
  const isCheckmateFinals = isFinals && round.finalsFormat === 'checkmate';

  if (round.qualificationMode === 'per_lobby') {
    // Compute per-lobby qualification first, then order overall for viewing
    const lobbyQualificationMap = new Map<
      string,
      { qualified: boolean; eliminated: boolean; lobbyRank: number }
    >();
    for (const lobby of sortedLobbies) {
      const ls = computeLobbyStandings(lobby, round, players, adjustments, settings);
      for (const row of ls) {
        lobbyQualificationMap.set(row.player.id, {
          qualified: row.qualified,
          eliminated: row.eliminated,
          lobbyRank: row.rank,
        });
      }
    }

    const overall = finalizeRows(rawRows, 0, hasAnyMatches, false, false);
    return overall.map((row) => {
      const info = lobbyQualificationMap.get(row.player.id);
      return {
        ...row,
        lobbyRank: info?.lobbyRank,
        qualified: info?.qualified ?? false,
        eliminated: info?.eliminated ?? false,
      };
    });
  }

  const qualifyCutoff =
    round.qualificationMode === 'overall' ? round.qualifyCount ?? 32 : 0;

  return finalizeRows(
    rawRows,
    qualifyCutoff,
    hasAnyMatches,
    isFinals,
    isCheckmateFinals
  );
}

/**
 * Get the list of player IDs who qualify from a round to the next round,
 * ordered by performance (for Snake Seeding).
 */
export function getQualifiedPlayerIds(
  round: Round,
  players: Player[],
  adjustments: PointAdjustment[],
  settings: TournamentSettings
): string[] {
  if (round.qualificationMode === 'overall') {
    const overall = computeRoundOverallStandings(round, players, adjustments, settings);
    const cutoff = round.qualifyCount ?? 32;
    return overall.slice(0, cutoff).map((s) => s.player.id);
  }

  if (round.qualificationMode === 'per_lobby') {
    const cutoffPerLobby = round.qualifyPerLobby ?? 4;
    const sortedLobbies = [...round.lobbies].sort((a, b) => a.order - b.order);
    const qualifiers: Array<{ playerId: string; lobbyRank: number; totalPoints: number; top1: number }> = [];

    for (const lobby of sortedLobbies) {
      const ls = computeLobbyStandings(lobby, round, players, adjustments, settings);
      for (const row of ls.slice(0, cutoffPerLobby)) {
        qualifiers.push({
          playerId: row.player.id,
          lobbyRank: row.rank,
          totalPoints: row.totalPoints,
          top1: row.top1Count,
        });
      }
    }

    // Order qualifiers by lobbyRank first (#1s then #2s then #3s then #4s), then totalPoints desc
    qualifiers.sort((a, b) => {
      if (a.lobbyRank !== b.lobbyRank) return a.lobbyRank - b.lobbyRank;
      if (a.totalPoints !== b.totalPoints) return b.totalPoints - a.totalPoints;
      return b.top1 - a.top1;
    });

    return qualifiers.map((q) => q.playerId);
  }

  return [];
}
