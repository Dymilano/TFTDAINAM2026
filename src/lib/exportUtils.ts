import { toPng } from 'html-to-image';
import { PlayerStanding } from './types';

export interface ParsedPlayerInput {
  name: string;
  riotId?: string;
  note?: string;
}

/**
 * Parse pasted list of players from Excel, Google Sheets, Discord or plain text.
 * Supports:
 * - "Nguyễn Văn A"
 * - "Nguyễn Văn A | RiotName#VN2"
 * - "Nguyễn Văn A\tRiotName#VN2"
 * - "1. Nguyễn Văn A - RiotName#VN2"
 */
export function parseBulkPlayers(raw: string): ParsedPlayerInput[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: ParsedPlayerInput[] = [];

  for (const line of lines) {
    // Strip leading numbering like "1. ", "01) ", "#1 "
    const cleaned = line.replace(/^(?:#?\d+\s*[.)\-:]\s*)/, '').trim();
    if (!cleaned) continue;

    // Skip obvious header lines
    const lower = cleaned.toLowerCase();
    if (
      lower === 'tên' ||
      lower === 'tên vđv' ||
      lower.startsWith('stt\t') ||
      lower.startsWith('tên vđv\t') ||
      lower.startsWith('name,')
    ) {
      continue;
    }

    // Split by tab, pipe, comma, or " - "
    let parts: string[] = [];
    if (cleaned.includes('\t')) {
      parts = cleaned.split('\t').map((s) => s.trim());
    } else if (cleaned.includes('|')) {
      parts = cleaned.split('|').map((s) => s.trim());
    } else if (cleaned.includes(',')) {
      parts = cleaned.split(',').map((s) => s.trim());
    } else if (cleaned.includes(' - ')) {
      parts = cleaned.split(' - ').map((s) => s.trim());
    } else {
      parts = [cleaned];
    }

    const name = parts[0]?.trim();
    if (!name) continue;
    const riotId = parts[1]?.trim() || undefined;
    const note = parts[2]?.trim() || undefined;
    results.push({ name, riotId, note });
  }

  return results;
}

export async function exportElementToPng(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: '#060911',
    style: {
      padding: '16px',
    },
  });

  const link = document.createElement('a');
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  link.href = dataUrl;
  link.click();
}

export function exportStandingsToCsv(
  standings: PlayerStanding[],
  roundName: string,
  maxGames: number
): void {
  const headers = [
    'Hạng',
    'Tên VĐV',
    'Riot ID',
    'Bảng',
    ...Array.from({ length: maxGames }, (_, i) => `Trận ${i + 1}`),
    'Top 1',
    'Top 4',
    'Điểm TB Hạng',
    'Điều chỉnh (+/-)',
    'Tổng điểm',
    'Trạng thái',
  ];

  const escapeCsv = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = standings.map((s) => {
    const gameCols = Array.from({ length: maxGames }, (_, idx) => {
      const m = s.matchRanks.find((x) => x.gameNumber === idx + 1);
      return m ? `#${m.rank} (${m.points}đ)` : '-';
    });

    const status = s.isChampion
      ? 'VÔ ĐỊCH'
      : s.isCheckmate
      ? 'CHECKMATE'
      : s.qualified
      ? 'Đi tiếp'
      : s.eliminated
      ? 'Loại'
      : 'Đang đấu';

    return [
      s.rank,
      s.player.name,
      s.player.riotId ?? '',
      s.lobbyName ?? '',
      ...gameCols,
      s.top1Count,
      s.top4Count,
      s.avgRank ?? '-',
      s.adjustmentPoints,
      s.totalPoints,
      status,
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = roundName.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF_-]+/g, '_');
  a.href = url;
  a.download = `TFT_${safeName}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
