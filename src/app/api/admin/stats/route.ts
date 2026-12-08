import { NextResponse } from 'next/server';
import { getStats } from '@/lib/db';
import { guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

// All dates are Addis Ababa time (UTC+3).
export async function GET(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const url = new URL(req.url);
  return NextResponse.json(
    await getStats({
      from: url.searchParams.get('from') || undefined,
      to: url.searchParams.get('to') || undefined,
    })
  );
}
