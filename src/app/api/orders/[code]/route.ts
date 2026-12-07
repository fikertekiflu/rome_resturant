import { NextResponse } from 'next/server';
import { getOrder, getSettings } from '@/lib/db';
import { fail } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const order = getOrder('code', code.toUpperCase());
  if (!order) return fail(404, 'Order not found.');
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { phone, lat, lng, ...safe } = order;
  return NextResponse.json({ order: safe, settings: getSettings() });
}
