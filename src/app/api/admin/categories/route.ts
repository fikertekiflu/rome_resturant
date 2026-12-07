import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { clean, fail, guard } from '@/lib/server';

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = clean(b.name, 60);
  if (!name) return fail(400, 'Name is required.');
  const { s } = db.prepare('SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM categories').get() as { s: number };
  const { lastInsertRowid } = db
    .prepare('INSERT INTO categories (name, name_am, sort) VALUES (?,?,?)')
    .run(name, clean(b.name_am, 60), s);
  return NextResponse.json(
    { category: { ...(db.prepare('SELECT * FROM categories WHERE id = ?').get(lastInsertRowid) as object), items: [] } },
    { status: 201 }
  );
}
