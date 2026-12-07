import { NextResponse } from 'next/server';
import { db, getItem, getMenu } from '@/lib/db';
import { clean, fail, guard } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json({ categories: getMenu() });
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
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(catId)) return fail(400, 'Pick a category.');

  const { s } = db.prepare('SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM items WHERE category_id = ?').get(catId) as { s: number };
  const { lastInsertRowid } = db
    .prepare('INSERT INTO items (category_id, name, name_am, description, price, sort) VALUES (?,?,?,?,?,?)')
    .run(catId, name, clean(b.name_am, 80), clean(b.description, 200), price, s);
  return NextResponse.json({ item: getItem(Number(lastInsertRowid)) }, { status: 201 });
}
