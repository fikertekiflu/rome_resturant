export const br = (n: number) => `${Number(n).toLocaleString('en-US')} Br`;

/** SQLite stores UTC "YYYY-MM-DD HH:MM:SS". */
export const parseDbDate = (s: string) => new Date(s.replace(' ', 'T') + 'Z');

export const clock = (s: string) =>
  parseDbDate(s).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export function minutesAgo(s: string): string {
  const m = Math.floor((Date.now() - parseDbDate(s).getTime()) / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ${m % 60} min ago` : parseDbDate(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(path, {
    method: opts.method ?? 'GET',
    headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Something went wrong. Please try again.');
  return data as T;
}

/** 0913000111 → 0913 000 111 */
export const prettyPhone = (p: string) => p.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');

// Widths Next.js's image resizer accepts (its defaults).
const WIDTHS = [64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920];

/** A resized copy of one of our own photos, `w` CSS px wide (doubled for sharp phone screens). */
export function thumb(src: string, w: number): string {
  if (!src || !src.startsWith('/') || src.startsWith('//')) return src;
  const need = w * 2;
  const width = WIDTHS.find((x) => x >= need) ?? 1920;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}
