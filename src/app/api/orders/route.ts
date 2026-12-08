import { NextResponse } from 'next/server';
import { createOrder, getCateringPackage, getItem, getOrder, getSettings } from '@/lib/db';
import { broadcast, clean, clientIp, fail, normalizePhone, orderCode, rateLimit } from '@/lib/server';

export async function POST(req: Request) {
  if (!rateLimit('order:' + clientIp(req), 6, 10 * 60_000)) {
    return fail(429, 'Too many orders from this device. Please call us instead.');
  }
  const settings = await getSettings();
  if (!settings.is_open) return fail(400, settings.closed_message);

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = clean(b.name, 60);
  const phone = normalizePhone(b.phone);
  const area = clean(b.area, 120);
  const landmark = clean(b.landmark, 200);
  const notes = clean(b.notes, 400);
  const payment = b.payment === 'telebirr' ? 'telebirr' : 'cash';
  const lat = typeof b.lat === 'number' && Number.isFinite(b.lat) ? b.lat : null;
  const lng = typeof b.lng === 'number' && Number.isFinite(b.lng) ? b.lng : null;
  const event_date = clean(b.event_date, 20);
  const event_time = clean(b.event_time, 20);
  const people = Math.min(Math.max(parseInt(String(b.people ?? ''), 10) || 0, 0), 500);

  if (name.length < 2) return fail(400, 'Please enter your name.');
  if (!phone) return fail(400, 'Please enter a valid phone number, e.g. 0911 234 567.');
  if (area.length < 2) return fail(400, 'Please tell us where to deliver.');

  const rawItems = Array.isArray(b.items) ? (b.items as { id?: unknown; qty?: unknown }[]) : [];
  const rawPackages = Array.isArray(b.packages)
    ? (b.packages as { id?: unknown; qty?: unknown }[])
    : [];

  type Line = {
    item_id: number | null;
    package_id: number | null;
    name: string;
    price: number;
    qty: number;
    kind: 'item' | 'package';
  };
  const lines: Line[] = [];

  for (const raw of rawItems.slice(0, 50)) {
    const qty = Math.min(Math.max(parseInt(String(raw?.qty), 10) || 0, 0), 30);
    if (!qty) continue;
    const item = await getItem(Number(raw?.id));
    if (!item) return fail(400, 'Something in your order is no longer on the menu.');
    if (!item.available) return fail(400, `Sorry, ${item.name} just sold out.`);
    lines.push({
      item_id: item.id,
      package_id: null,
      name: item.name,
      price: item.price,
      qty,
      kind: 'item',
    });
  }

  for (const raw of rawPackages.slice(0, 20)) {
    const qty = Math.min(Math.max(parseInt(String(raw?.qty), 10) || 0, 0), 20);
    if (!qty) continue;
    const pkg = await getCateringPackage(Number(raw?.id));
    if (!pkg || !pkg.available) return fail(400, 'That agelgel package is no longer available.');
    lines.push({
      item_id: null,
      package_id: pkg.id,
      name: pkg.name,
      price: pkg.price,
      qty,
      kind: 'package',
    });
  }

  if (!lines.length) return fail(400, 'Your order is empty.');

  const hasAgelgel = lines.some((l) => l.kind === 'package');
  if (hasAgelgel) {
    if (people < 1) return fail(400, 'How many people is the tray for?');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(event_date)) return fail(400, 'Pick an event date for agelgel.');
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  if (subtotal < settings.min_order) return fail(400, `Minimum order is ${settings.min_order} Br.`);

  const fee = settings.delivery_fee;
  const code = orderCode();
  const id = await createOrder({
    code,
    customer_name: name,
    phone,
    area,
    landmark,
    lat,
    lng,
    notes,
    payment,
    subtotal,
    delivery_fee: fee,
    people: hasAgelgel ? people : null,
    event_date: hasAgelgel ? event_date : '',
    event_time: hasAgelgel ? event_time : '',
    lines,
  });

  broadcast('order', await getOrder('id', id));
  return NextResponse.json({ code, id }, { status: 201 });
}
