import { NextResponse } from 'next/server';
import { getCateringPackages, getSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Public list of agelgel trays for the shop. Orders go through /api/orders. */
export async function GET() {
  const [packages, settings] = await Promise.all([
    getCateringPackages({ availableOnly: true }),
    getSettings(),
  ]);
  return NextResponse.json({ packages, settings });
}
