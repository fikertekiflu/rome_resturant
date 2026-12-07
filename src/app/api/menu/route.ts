import { NextResponse } from 'next/server';
import { getMenu, getSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({ settings: getSettings(), categories: getMenu() });
}
