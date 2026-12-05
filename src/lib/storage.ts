import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { promises as fs } from 'fs';
import path from 'path';
import { createOfficialTournament, DEFAULT_TOURNAMENT_ID } from './defaultData';
import { StorageBackend, TournamentData } from './types';

const TABLE_NAME = 'tft_tournaments';
const LOCAL_DATA_DIR = path.join(process.cwd(), '.data');
const LOCAL_FILE_PATH = path.join(LOCAL_DATA_DIR, 'tournament.json');

// In-memory fallback for serverless environments when Supabase is not configured yet
let memoryCache: TournamentData | null = null;

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getActiveStorageBackend(): StorageBackend {
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  ) {
    return 'supabase';
  }
  if (process.env.VERCEL) {
    return 'memory';
  }
  return 'local-file';
}

export async function loadTournament(
  id: string = DEFAULT_TOURNAMENT_ID
): Promise<{ data: TournamentData; backend: StorageBackend; warning?: string }> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data: row, error } = await supabase
        .from(TABLE_NAME)
        .select('data')
        .eq('id', id)
        .maybeSingle();

      if (!error && row?.data) {
        return { data: row.data as TournamentData, backend: 'supabase' };
      }

      if (!error && !row) {
        // Initialize first tournament in Supabase
        const initial = createOfficialTournament();
        initial.id = id;
        const { error: insertErr } = await supabase.from(TABLE_NAME).upsert({
          id,
          name: initial.name,
          data: initial,
          updated_at: initial.updatedAt,
        });
        if (!insertErr) {
          return { data: initial, backend: 'supabase' };
        }
        return {
          data: initial,
          backend: 'supabase',
          warning: `Supabase chưa khởi tạo bảng tft_tournaments (${insertErr.message}). Hãy chạy file supabase/schema.sql.`,
        };
      }

      if (error) {
        const fallback = memoryCache ?? createOfficialTournament();
        memoryCache = fallback;
        return {
          data: fallback,
          backend: 'memory',
          warning: `Lỗi kết nối Supabase: ${error.message}`,
        };
      }
    } catch (err) {
      const fallback = memoryCache ?? createOfficialTournament();
      memoryCache = fallback;
      return {
        data: fallback,
        backend: 'memory',
        warning: `Không thể kết nối Supabase: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  // Local file persistence (for local development)
  if (!process.env.VERCEL) {
    try {
      const raw = await fs.readFile(LOCAL_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as TournamentData;
      memoryCache = parsed;
      return { data: parsed, backend: 'local-file' };
    } catch {
      const initial = createOfficialTournament();
      memoryCache = initial;
      try {
        await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
        await fs.writeFile(LOCAL_FILE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
      } catch {
        // Ignore write error if directory is read-only
      }
      return { data: initial, backend: 'local-file' };
    }
  }

  // Serverless without Supabase configured
  if (!memoryCache) {
    memoryCache = createOfficialTournament();
  }
  return {
    data: memoryCache,
    backend: 'memory',
    warning:
      'Chưa cấu hình Supabase trên Vercel — dữ liệu đang lưu tạm trên trình duyệt/RAM. Thêm biến môi trường Supabase để lưu vĩnh viễn & đồng bộ nhiều người.',
  };
}

export async function saveTournament(
  tournament: TournamentData
): Promise<{ ok: boolean; backend: StorageBackend; error?: string }> {
  const payload: TournamentData = {
    ...tournament,
    updatedAt: new Date().toISOString(),
  };
  memoryCache = payload;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from(TABLE_NAME).upsert({
      id: payload.id || DEFAULT_TOURNAMENT_ID,
      name: payload.name,
      data: payload,
      updated_at: payload.updatedAt,
    });
    if (error) {
      return {
        ok: false,
        backend: 'supabase',
        error: `Lỗi lưu Supabase: ${error.message}`,
      };
    }
    return { ok: true, backend: 'supabase' };
  }

  if (!process.env.VERCEL) {
    try {
      await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
      await fs.writeFile(LOCAL_FILE_PATH, JSON.stringify(payload, null, 2), 'utf-8');
      return { ok: true, backend: 'local-file' };
    } catch (err) {
      return {
        ok: false,
        backend: 'local-file',
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  return { ok: true, backend: 'memory' };
}
