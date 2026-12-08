import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE, SESSION_DAYS, adminPassword, clientIp, fail, makeSessionToken, rateLimit, safeEqual,
} from '@/lib/server';

export async function POST(req: Request) {
  if (!rateLimit('login:' + clientIp(req), 8, 15 * 60_000)) {
    return fail(429, 'Too many attempts. Wait a few minutes.');
  }
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  if (!safeEqual(String(password ?? ''), adminPassword())) return fail(401, 'Wrong password.');

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, await makeSessionToken(), {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production' && req.url.startsWith('https'),
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
  return res;
}
