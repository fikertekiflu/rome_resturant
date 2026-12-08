import { NextResponse } from 'next/server';
import { getStats } from '@/lib/db';
import { guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

// All dates are Addis Ababa time (UTC+3).
export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json(await getStats());
}
