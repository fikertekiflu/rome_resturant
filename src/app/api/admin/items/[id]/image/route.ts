import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { UPLOAD_DIR, getItem, setItemImage } from '@/lib/db';
import { fail, guard } from '@/lib/server';

type Ctx = { params: Promise<{ id: string }> };
const MAX_BYTES = 6 * 1024 * 1024;

// Trust the file's first bytes, not its name or the browser's claimed type.
function sniff(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

function removeFile(image: string) {
  const name = image.startsWith('/media/') ? path.basename(image) : '';
  if (name) fs.rm(path.join(UPLOAD_DIR, name), { force: true }, () => {});
}

export async function POST(req: Request, { params }: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const id = Number((await params).id);
  const item = await getItem(id);
  if (!item) return fail(404, 'Item not found.');

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return fail(400, 'Choose a photo to upload.');
  if (file.size > MAX_BYTES) return fail(400, 'That photo is too large (max 6 MB).');

  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) return fail(400, 'Use a JPG, PNG or WebP photo.');

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${id}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
  const updated = await setItemImage(id, `/media/${name}`);
  removeFile(item.image);
  return NextResponse.json({ item: updated });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const denied = await guard();
  if (denied) return denied;
  const id = Number((await params).id);
  const item = await getItem(id);
  if (!item) return fail(404, 'Item not found.');
  const updated = await setItemImage(id, '');
  removeFile(item.image);
  return NextResponse.json({ item: updated });
}
