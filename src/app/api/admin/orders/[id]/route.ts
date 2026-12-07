import { NextResponse } from 'next/server';
import { db, getOrder } from '@/lib/db';
import { broadcast, clean, fail, guard } from '@/lib/server';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/types';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard();
  if (denied) return denied;
  const id = Number((await params).id);
  const b = (await req.json().catch(() => ({}))) as { status?: string; reason?: string };
  if (!ORDER_STATUSES.includes(b.status as OrderStatus)) return fail(400, 'Unknown status.');

  const r = db
    .prepare(`UPDATE orders SET status = ?, cancel_reason = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(b.status, b.status === 'cancelled' ? clean(b.reason, 200) : '', id);
  if (!r.changes) return fail(404, 'Order not found.');

  const order = getOrder('id', id);
  broadcast('order', order);
  return NextResponse.json({ order });
}
