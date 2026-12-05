import { NextRequest, NextResponse } from 'next/server';
import { verifyPin } from '@/lib/auth';
import { loadTournament, saveTournament } from '@/lib/storage';
import { TournamentData } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await loadTournament();
  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}

export async function PUT(request: NextRequest) {
  const pin = request.headers.get('x-admin-pin');
  if (!verifyPin(pin)) {
    return NextResponse.json(
      { ok: false, error: 'Mã PIN quản trị không đúng hoặc chưa đăng nhập.' },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as { data?: TournamentData };
    if (!body?.data || !Array.isArray(body.data.rounds) || !Array.isArray(body.data.players)) {
      return NextResponse.json(
        { ok: false, error: 'Dữ liệu giải đấu không hợp lệ.' },
        { status: 400 }
      );
    }

    const result = await saveTournament(body.data);
    if (!result.ok) {
      return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      backend: result.backend,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Lỗi xử lý dữ liệu.',
      },
      { status: 500 }
    );
  }
}
