import { NextResponse } from 'next/server';
import { categoryExists, createItem, getMenu } from '@/lib/db';
import { clean, fail, guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json({ categories: await getMenu() });
}

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = clean(b.name, 80);
  const price = parseInt(String(b.price), 10);
  const catId = Number(b.category_id);
  if (!name) return fail(400, 'Name is required.');
  if (!(price > 0)) return fail(400, 'Price must be more than 0.');
  if (!(await categoryExists(catId))) return fail(400, 'Pick a category.');

  const item = await createItem({
    category_id: catId,
    name,
    name_am: clean(b.name_am, 80),
    description: clean(b.description, 200),
    price,
  });
  return NextResponse.json({ item }, { status: 201 });
}
