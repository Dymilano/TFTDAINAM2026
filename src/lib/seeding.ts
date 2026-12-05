import { Lobby } from './types';

export type SeedingMethod = 'snake' | 'random' | 'sequential';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Distribute playerIds across lobbies respecting each lobby's capacity (e.g., 8, 8, 7, 7, 7)
 * and lobby order (A < B < C < D < E).
 */
export function distributePlayersToLobbies(
  playerIds: string[],
  lobbies: Lobby[],
  method: SeedingMethod = 'snake'
): Lobby[] {
  const sortedLobbies = [...lobbies]
    .sort((a, b) => a.order - b.order)
    .map((l) => ({ ...l, playerIds: [] as string[] }));

  if (sortedLobbies.length === 0) return sortedLobbies;

  const list = method === 'random' ? shuffleArray(playerIds) : [...playerIds];

  if (method === 'sequential') {
    let idx = 0;
    for (const lobby of sortedLobbies) {
      while (lobby.playerIds.length < lobby.capacity && idx < list.length) {
        lobby.playerIds.push(list[idx++]);
      }
    }
    // Overflow if more players than total capacity
    while (idx < list.length) {
      sortedLobbies[idx % sortedLobbies.length].playerIds.push(list[idx++]);
    }
    return sortedLobbies;
  }

  // Snake seeding (and Random uses balanced snake order across capacities)
  const n = sortedLobbies.length;
  let direction = 1; // 1 = left->right (A->E), -1 = right->left (E->A)
  let cursor = 0;

  for (const pid of list) {
    // Find next lobby with available capacity starting from cursor
    let assigned = false;
    let attempts = 0;
    while (attempts < n * 2) {
      const target = sortedLobbies[cursor];
      if (target.playerIds.length < target.capacity) {
        target.playerIds.push(pid);
        assigned = true;
        // Advance snake cursor
        const next = cursor + direction;
        if (next >= n) {
          direction = -1;
          cursor = n - 1;
        } else if (next < 0) {
          direction = 1;
          cursor = 0;
        } else {
          cursor = next;
        }
        break;
      }

      // Skip full lobby
      const next = cursor + direction;
      if (next >= n) {
        direction = -1;
        cursor = n - 1;
      } else if (next < 0) {
        direction = 1;
        cursor = 0;
      } else {
        cursor = next;
      }
      attempts++;
    }

    if (!assigned) {
      // All capacities full: place in lobby with fewest players
      const leastFull = [...sortedLobbies].sort(
        (a, b) => a.playerIds.length - b.playerIds.length
      )[0];
      leastFull.playerIds.push(pid);
    }
  }

  return sortedLobbies;
}
