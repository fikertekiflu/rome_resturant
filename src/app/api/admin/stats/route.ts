import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

// All dates are Addis Ababa time (UTC+3).
export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  const today = db.prepare(`
    SELECT COUNT(*) AS orders,
           COALESCE(SUM(CASE WHEN status = 'delivered' THEN total END), 0) AS revenue,
           COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 END), 0) AS cancelled
    FROM orders WHERE date(created_at, '+3 hours') = date('now', '+3 hours')`).get();

  const week = db.prepare(`
    SELECT date(created_at, '+3 hours') AS day, COUNT(*) AS orders,
           COALESCE(SUM(CASE WHEN status = 'delivered' THEN total END), 0) AS revenue
    FROM orders WHERE date(created_at, '+3 hours') >= date('now', '+3 hours', '-6 days')
    GROUP BY day ORDER BY day`).all();

  const top = db.prepare(`
    SELECT oi.name, SUM(oi.qty) AS qty FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE o.status != 'cancelled' AND date(o.created_at, '+3 hours') >= date('now', '+3 hours', '-6 days')
    GROUP BY oi.name ORDER BY qty DESC LIMIT 5`).all();

  return NextResponse.json({ today, week, top });
}
