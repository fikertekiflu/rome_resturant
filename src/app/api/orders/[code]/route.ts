import { NextResponse } from 'next/server';
import { getOrder, getSettings } from '@/lib/db';
import { fail } from '@/lib/server';
import type { PublicOrder } from '@/lib/types';

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const order = await getOrder('code', code.toUpperCase());
  if (!order) return fail(404, 'Order not found.');
  const { phone: _p, lat: _la, lng: _ln, ...safe } = order;
  return NextResponse.json({ order: safe as PublicOrder, settings: await getSettings() });
}
