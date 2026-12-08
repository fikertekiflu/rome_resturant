import { NextResponse } from 'next/server';
import { listCateringRequests } from '@/lib/db';
import { guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const history = new URL(req.url).searchParams.get('scope') === 'history';
  return NextResponse.json({
    requests: await listCateringRequests(history ? 'history' : 'active'),
  });
}
