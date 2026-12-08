import { NextResponse } from 'next/server';
import {
  createCateringRequest,
  getCateringPackage,
  getCateringPackages,
  getSettings,
} from '@/lib/db';
import { broadcast, clean, clientIp, fail, normalizePhone, orderCode, rateLimit } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [packages, settings] = await Promise.all([
    getCateringPackages({ availableOnly: true }),
    getSettings(),
  ]);
  return NextResponse.json({ packages, settings });
}

export async function POST(req: Request) {
  if (!rateLimit('catering:' + clientIp(req), 6, 10 * 60_000)) {
    return fail(429, 'Too many requests from this device. Please call us instead.');
  }

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = clean(b.name, 60);
  const phone = normalizePhone(b.phone);
  const area = clean(b.area, 120);
  const notes = clean(b.notes, 400);
  const event_date = clean(b.event_date, 20);
  const event_time = clean(b.event_time, 20);
  const payment = b.payment === 'telebirr' ? 'telebirr' : 'cash';
  const people = Math.min(Math.max(parseInt(String(b.people), 10) || 0, 0), 500);
  const packageId = b.package_id != null && b.package_id !== '' ? Number(b.package_id) : null;

  if (name.length < 2) return fail(400, 'Please enter your name.');
  if (!phone) return fail(400, 'Please enter a valid phone number, e.g. 0911 234 567.');
  if (area.length < 2) return fail(400, 'Please tell us the event area.');
  if (people < 1) return fail(400, 'How many people should we cook for?');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event_date)) return fail(400, 'Pick an event date.');

  let package_id: number | null = null;
  let package_name = 'Custom request';
  let package_price = 0;

  if (packageId != null && Number.isFinite(packageId)) {
    const pkg = await getCateringPackage(packageId);
    if (!pkg || !pkg.available) return fail(400, 'That package is no longer available.');
    package_id = pkg.id;
    package_name = pkg.name;
    package_price = pkg.price;
  }

  const code = orderCode();
  const request = await createCateringRequest({
    code,
    customer_name: name,
    phone,
    area,
    people,
    event_date,
    event_time,
    notes,
    payment,
    package_id,
    package_name,
    package_price,
  });

  broadcast('catering', request);
  return NextResponse.json({ code, id: request.id }, { status: 201 });
}
