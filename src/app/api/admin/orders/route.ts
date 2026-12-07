import { NextResponse } from 'next/server';
import { db, getOrder } from '@/lib/db';
import { guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const history = new URL(req.url).searchParams.get('scope') === 'history';
  const rows = (history
    ? db.prepare(`SELECT id FROM orders WHERE status IN ('delivered','cancelled') ORDER BY id DESC LIMIT 100`)
    : db.prepare(`SELECT id FROM orders WHERE status IN ('new','preparing','on_the_way') ORDER BY id DESC`)
  ).all() as { id: number }[];
  return NextResponse.json({ orders: rows.map((r) => getOrder('id', r.id)) });
}
