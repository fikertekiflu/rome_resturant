import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { UPLOAD_DIR, categoryExists, deleteItem, getItem, updateItem } from '@/lib/db';
import { clean, fail, guard } from '@/lib/server';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const id = Number((await params).id);
  const item = await getItem(id);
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
  if (!(await categoryExists(next.category_id))) return fail(400, 'Pick a category.');

  return NextResponse.json({ item: await updateItem(id, next) });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const item = await getItem(Number((await params).id));
  if (!item) return NextResponse.json({ ok: true });
  await deleteItem(item.id);
  if (item.image.startsWith('/media/')) fs.rm(path.join(UPLOAD_DIR, path.basename(item.image)), { force: true }, () => {});
  return NextResponse.json({ ok: true });
}
