import { NextResponse } from 'next/server';
import { getSettings, setSetting } from '@/lib/db';
import { broadcast, clean, fail, guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json({ settings: await getSettings() });
}

export async function PATCH(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  for (const key of ['delivery_fee', 'min_order', 'eta_minutes'] as const) {
    if (b[key] === undefined) continue;
    const n = parseInt(String(b[key]), 10);
    if (!(n >= 0)) return fail(400, 'Numbers must be 0 or more.');
    await setSetting(key, String(n));
  }
  if (b.is_open !== undefined) await setSetting('is_open', b.is_open ? '1' : '0');
  if (b.phone !== undefined) await setSetting('phone', clean(b.phone, 20));
  if (b.hours !== undefined) await setSetting('hours', clean(b.hours, 80));
  if (b.address !== undefined) await setSetting('address', clean(b.address, 160));
  if (b.closed_message !== undefined) await setSetting('closed_message', clean(b.closed_message, 200));

  const settings = await getSettings();
  broadcast('settings', settings);
  return NextResponse.json({ settings });
}
