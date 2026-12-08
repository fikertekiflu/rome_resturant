import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import {
  UPLOAD_DIR,
  deleteCateringPackage,
  getCateringPackage,
  updateCateringPackage,
} from '@/lib/db';
import { clean, fail, guard } from '@/lib/server';
import { CATERING_CATEGORIES, type CateringCategory } from '@/lib/types';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const id = Number((await params).id);
  const pkg = await getCateringPackage(id);
  if (!pkg) return fail(404, 'Package not found.');

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const category =
    b.category !== undefined && CATERING_CATEGORIES.includes(b.category as CateringCategory)
      ? (b.category as CateringCategory)
      : pkg.category;
  const next = {
    name: b.name !== undefined ? clean(b.name, 80) : pkg.name,
    name_am: b.name_am !== undefined ? clean(b.name_am, 80) : pkg.name_am,
    description: b.description !== undefined ? clean(b.description, 300) : pkg.description,
    category,
    price: b.price !== undefined ? parseInt(String(b.price), 10) : pkg.price,
    serves: b.serves !== undefined ? parseInt(String(b.serves), 10) : pkg.serves,
    available: b.available !== undefined ? !!b.available : pkg.available,
  };
  if (!next.name) return fail(400, 'Name is required.');
  if (!(next.price > 0)) return fail(400, 'Price must be more than 0.');
  if (!(next.serves > 0)) return fail(400, 'Servings must be more than 0.');

  return NextResponse.json({ package: await updateCateringPackage(id, next) });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const pkg = await getCateringPackage(Number((await params).id));
  if (!pkg) return NextResponse.json({ ok: true });
  await deleteCateringPackage(pkg.id);
  if (pkg.image.startsWith('/media/')) {
    fs.rm(path.join(UPLOAD_DIR, path.basename(pkg.image)), { force: true }, () => {});
  }
  return NextResponse.json({ ok: true });
}
