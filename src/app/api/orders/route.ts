import { NextResponse } from 'next/server';
import { db, getItem, getOrder, getSettings } from '@/lib/db';
import { broadcast, clean, clientIp, fail, normalizePhone, orderCode, rateLimit } from '@/lib/server';
import type { Item } from '@/lib/types';

export async function POST(req: Request) {
  if (!rateLimit('order:' + clientIp(req), 6, 10 * 60_000)) {
    return fail(429, 'Too many orders from this device. Please call us instead.');
  }
  const settings = getSettings();
  if (!settings.is_open) return fail(400, settings.closed_message);

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = clean(b.name, 60);
  const phone = normalizePhone(b.phone);
  const area = clean(b.area, 120);
  const landmark = clean(b.landmark, 200);
  const notes = clean(b.notes, 300);
  const payment = b.payment === 'telebirr' ? 'telebirr' : 'cash';
  const lat = typeof b.lat === 'number' && Number.isFinite(b.lat) ? b.lat : null;
  const lng = typeof b.lng === 'number' && Number.isFinite(b.lng) ? b.lng : null;

  if (name.length < 2) return fail(400, 'Please enter your name.');
  if (!phone) return fail(400, 'Please enter a valid phone number, e.g. 0911 234 567.');
  if (area.length < 2) return fail(400, 'Please tell us where to deliver.');
  if (!Array.isArray(b.items) || b.items.length === 0) return fail(400, 'Your order is empty.');

  // Prices always come from the database, never from the browser.
  const lines: (Item & { qty: number })[] = [];
  for (const raw of b.items.slice(0, 50) as { id?: unknown; qty?: unknown }[]) {
    const qty = Math.min(Math.max(parseInt(String(raw?.qty), 10) || 0, 0), 30);
    if (!qty) continue;
    const item = getItem(Number(raw?.id));
    if (!item) return fail(400, 'Something in your order is no longer on the menu.');
    if (!item.available) return fail(400, `Sorry, ${item.name} just sold out.`);
    lines.push({ ...item, qty });
  }
  if (!lines.length) return fail(400, 'Your order is empty.');

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  if (subtotal < settings.min_order) return fail(400, `Minimum order is ${settings.min_order} Br.`);

  const fee = settings.delivery_fee;
  const code = orderCode();
  const id = db.transaction(() => {
    const { lastInsertRowid } = db
      .prepare(`INSERT INTO orders (code, customer_name, phone, area, landmark, lat, lng, notes, payment,
                subtotal, delivery_fee, total) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(code, name, phone, area, landmark, lat, lng, notes, payment, subtotal, fee, subtotal + fee);
    const addLine = db.prepare('INSERT INTO order_items (order_id, item_id, name, price, qty) VALUES (?,?,?,?,?)');
    for (const l of lines) addLine.run(lastInsertRowid, l.id, l.name, l.price, l.qty);
    return Number(lastInsertRowid);
  })();

  broadcast('order', getOrder('id', id));
  return NextResponse.json({ code, id }, { status: 201 });
}
