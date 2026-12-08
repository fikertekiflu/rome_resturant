import { NextResponse } from 'next/server';
import { createCategory } from '@/lib/db';
import { clean, fail, guard } from '@/lib/server';

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = clean(b.name, 60);
  if (!name) return fail(400, 'Name is required.');
  const category = await createCategory(name, clean(b.name_am, 60));
  return NextResponse.json({ category }, { status: 201 });
}
