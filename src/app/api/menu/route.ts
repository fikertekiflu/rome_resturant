import { NextResponse } from 'next/server';
import { getMenu, getSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ settings: await getSettings(), categories: await getMenu() });
}
