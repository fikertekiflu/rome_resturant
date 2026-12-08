import { NextResponse } from 'next/server';
import { getCateringRequest, updateCateringRequestStatus } from '@/lib/db';
import { broadcast, clean, fail, guard } from '@/lib/server';
import { CATERING_STATUSES, type CateringStatus } from '@/lib/types';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard();
  if (denied) return denied;
  const id = Number((await params).id);
  const b = (await req.json().catch(() => ({}))) as { status?: string; reason?: string };
  if (!CATERING_STATUSES.includes(b.status as CateringStatus)) return fail(400, 'Unknown status.');

  const ok = await updateCateringRequestStatus(
    id,
    b.status as CateringStatus,
    b.status === 'cancelled' ? clean(b.reason, 200) : ''
  );
  if (!ok) return fail(404, 'Request not found.');

  const request = await getCateringRequest('id', id);
  broadcast('catering', request);
  return NextResponse.json({ request });
}
