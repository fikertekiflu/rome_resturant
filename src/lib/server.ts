import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getSecret } from './db';
import type { CateringRequest, Order } from './types';

/* ---------- responses & input ---------- */

export function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export function clean(v: unknown, max = 200): string {
  return String(v ?? '').trim().slice(0, max);
}

/** Ethiopian mobile numbers → 09xxxxxxxx / 07xxxxxxxx, or null. */
export function normalizePhone(raw: unknown): string | null {
  const digits = String(raw ?? '').replace(/[^\d+]/g, '');
  const m = digits.match(/^(?:\+?251|0)?([79]\d{8})$/);
  return m ? '0' + m[1] : null;
}

export function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
}

// Small in-memory rate limiter — enough for a single-shop deployment.
const g = globalThis as unknown as { __romeHits?: Map<string, number[]> };
const hits: Map<string, number[]> = g.__romeHits ?? (g.__romeHits = new Map());
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length <= max;
}

export function orderCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.randomBytes(8), (b) => alphabet[b % alphabet.length]).join('');
}

/* ---------- admin session: signed cookie, nothing stored ---------- */

export const ADMIN_COOKIE = 'rome_admin';
export const SESSION_DAYS = 14;

export function adminPassword(): string {
  return process.env.ADMIN_PASSWORD || 'rome2026';
}

async function sign(value: string): Promise<string> {
  return crypto.createHmac('sha256', await getSecret()).update(value).digest('base64url');
}

export async function makeSessionToken(): Promise<string> {
  const expires = String(Date.now() + SESSION_DAYS * 864e5);
  return `${expires}.${await sign(expires)}`;
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  const [expires, sig] = token.split('.');
  if (!expires || !sig || Number(expires) < Date.now()) return false;
  return safeEqual(sig, await sign(expires));
}

/** Use at the top of every admin route: `const denied = await guard(); if (denied) return denied;` */
export async function guard() {
  return (await isAdmin()) ? null : fail(401, 'Please sign in again.');
}

/* ---------- live updates for the dashboard ---------- */

type Listener = (event: string, data: unknown) => void;
const gl = globalThis as unknown as { __romeListeners?: Set<Listener> };
export const listeners: Set<Listener> = gl.__romeListeners ?? (gl.__romeListeners = new Set());

export function broadcast(event: 'order' | 'settings' | 'catering', data: Order | CateringRequest | unknown) {
  for (const fn of listeners) fn(event, data);
}
