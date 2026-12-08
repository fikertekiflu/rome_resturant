import { NextResponse } from 'next/server';
import { createCateringPackage, getCateringPackages } from '@/lib/db';
import { clean, fail, guard } from '@/lib/server';
import { CATERING_CATEGORIES, type CateringCategory } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json({ packages: await getCateringPackages() });
}

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = clean(b.name, 80);
  const price = parseInt(String(b.price), 10);
  const serves = parseInt(String(b.serves), 10);
  const category = (CATERING_CATEGORIES.includes(b.category as CateringCategory)
    ? b.category
    : 'non_fasting') as CateringCategory;
  if (!name) return fail(400, 'Name is required.');
  if (!(price > 0)) return fail(400, 'Price must be more than 0.');
  if (!(serves > 0)) return fail(400, 'Servings must be more than 0.');

  const pkg = await createCateringPackage({
    name,
    name_am: clean(b.name_am, 80),
    description: clean(b.description, 300),
    category,
    serves,
    price,
    available: b.available === undefined ? true : !!b.available,
  });
  return NextResponse.json({ package: pkg }, { status: 201 });
}
