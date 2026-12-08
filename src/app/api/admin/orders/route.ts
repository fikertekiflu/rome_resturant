import { NextResponse } from 'next/server';
import { getOrder, listOrderIds } from '@/lib/db';
import { guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const history = new URL(req.url).searchParams.get('scope') === 'history';
  const ids = await listOrderIds(history ? 'history' : 'active');
  const orders = await Promise.all(ids.map((id) => getOrder('id', id)));
  return NextResponse.json({ orders: orders.filter(Boolean) });
}
