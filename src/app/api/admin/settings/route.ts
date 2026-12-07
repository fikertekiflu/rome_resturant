import { NextResponse } from 'next/server';
import { getSettings, setSetting } from '@/lib/db';
import { broadcast, clean, fail, guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json({ settings: getSettings() });
}

export async function PATCH(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const numbers = { delivery_fee: 'Delivery fee', min_order: 'Minimum order', eta_minutes: 'Delivery time' };
  for (const [key, label] of Object.entries(numbers)) {
    if (b[key] === undefined) continue;
    const n = parseInt(String(b[key]), 10);
    if (!(n >= 0)) return fail(400, `${label} must be a number.`);
    setSetting(key, String(n));
  }
  if (b.is_open !== undefined) setSetting('is_open', b.is_open ? '1' : '0');
  if (b.phone !== undefined) setSetting('phone', clean(b.phone, 20));
  if (b.hours !== undefined) setSetting('hours', clean(b.hours, 80));
  if (b.address !== undefined) setSetting('address', clean(b.address, 160));
  if (b.closed_message !== undefined) setSetting('closed_message', clean(b.closed_message, 200));

  const settings = getSettings();
  broadcast('settings', settings);
  return NextResponse.json({ settings });
}
