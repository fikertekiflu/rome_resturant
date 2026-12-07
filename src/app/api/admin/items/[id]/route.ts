import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { UPLOAD_DIR, db, getItem } from '@/lib/db';
import { clean, fail, guard } from '@/lib/server';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const id = Number((await params).id);
  const item = getItem(id);
  if (!item) return fail(404, 'Item not found.');

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const next = {
    name: b.name !== undefined ? clean(b.name, 80) : item.name,
    name_am: b.name_am !== undefined ? clean(b.name_am, 80) : item.name_am,
    description: b.description !== undefined ? clean(b.description, 200) : item.description,
    price: b.price !== undefined ? parseInt(String(b.price), 10) : item.price,
    available: b.available !== undefined ? !!b.available : item.available,
    featured: b.featured !== undefined ? !!b.featured : item.featured,
    category_id: b.category_id !== undefined ? Number(b.category_id) : item.category_id,
  };
  if (!next.name) return fail(400, 'Name is required.');
  if (!(next.price > 0)) return fail(400, 'Price must be more than 0.');
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(next.category_id)) return fail(400, 'Pick a category.');

  db.prepare('UPDATE items SET name=?, name_am=?, description=?, price=?, available=?, featured=?, category_id=? WHERE id=?')
    .run(next.name, next.name_am, next.description, next.price, next.available ? 1 : 0, next.featured ? 1 : 0, next.category_id, id);
  return NextResponse.json({ item: getItem(id) });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const item = getItem(Number((await params).id));
  if (!item) return NextResponse.json({ ok: true });
  db.prepare('DELETE FROM items WHERE id = ?').run(item.id);
  if (item.image.startsWith('/media/')) fs.rm(path.join(UPLOAD_DIR, path.basename(item.image)), { force: true }, () => {});
  return NextResponse.json({ ok: true });
}
