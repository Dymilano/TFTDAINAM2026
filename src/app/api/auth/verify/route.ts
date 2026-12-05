import { NextRequest, NextResponse } from 'next/server';
import { verifyPin } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { pin?: string };
    const valid = verifyPin(body?.pin);
    if (!valid) {
      return NextResponse.json(
        { ok: false, error: 'Mã PIN không chính xác.' },
        { status: 401 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Yêu cầu không hợp lệ.' }, { status: 400 });
  }
}
