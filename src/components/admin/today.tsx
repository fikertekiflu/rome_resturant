'use client';
import { useEffect, useState } from 'react';
import { PageHead } from './shell';
import { useLive } from './live';
import { api, br } from '@/lib/format';

interface Stats {
  today: { orders: number; revenue: number; cancelled: number };
  week: { day: string; orders: number; revenue: number }[];
  top: { name: string; qty: number }[];
}

// Last 7 days in Addis Ababa time, oldest first, including days with no orders.
function lastSevenDays(): string[] {
  const now = new Date(Date.now() + 3 * 3600_000);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - (6 - i));
    return d.toISOString().slice(0, 10);
  });
}

export function Today() {
  const { orders } = useLive();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api<Stats>('/api/admin/stats').then(setStats).catch(() => {});
  }, [orders]);

  const days = lastSevenDays().map((day) => stats?.week.find((w) => w.day === day) ?? { day, orders: 0, revenue: 0 });
  const max = Math.max(1, ...days.map((d) => d.revenue));
  const weekTotal = days.reduce((s, d) => s + d.revenue, 0);
  const active = orders.length;

  return (
    <>
      <PageHead
        title="Today"
        sub={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'Africa/Addis_Ababa' })}
      />
      <div className="mx-auto max-w-3xl px-5">
        <dl className="grid grid-cols-3 border-y border-line md:grid-cols-4">
          <Figure label="Delivered sales" value={stats ? br(stats.today.revenue) : '—'} wide />
          <Figure label="Orders" value={stats?.today.orders ?? '—'} />
          <Figure label="In progress" value={active} />
          <Figure label="Cancelled" value={stats?.today.cancelled ?? '—'} />
        </dl>

        <section className="mt-9">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-serif text-xl font-medium">Last 7 days</h2>
            <span className="text-sm tabular-nums text-muted">{br(weekTotal)}</span>
          </div>
          <div className="flex h-40 items-end gap-2" role="img" aria-label="Delivered sales for the last 7 days">
            {days.map((d, i) => {
              const today = i === days.length - 1;
              return (
                <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[11px] tabular-nums text-muted">{d.revenue ? Math.round(d.revenue / 100) / 10 + 'k' : ''}</span>
                  <div className={`w-full max-w-10 rounded-t-[4px] ${today ? 'bg-green' : 'bg-line'}`}
                    style={{ height: `${Math.max(2, (d.revenue / max) * 100)}%` }}
                    title={`${d.day}: ${br(d.revenue)} · ${d.orders} orders`} />
                  <span className={`text-xs ${today ? 'font-semibold text-ink' : 'text-muted'}`}>
                    {new Date(d.day + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short' })}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="mb-2 font-serif text-xl font-medium">Most ordered this week</h2>
          {!stats?.top.length ? (
            <p className="py-6 text-sm text-muted">No orders yet this week.</p>
          ) : (
            <ol>
              {stats.top.map((t, i) => (
                <li key={t.name} className="flex items-baseline gap-3 border-b border-dashed border-line py-3 last:border-0">
                  <span className="w-5 font-serif text-muted tabular-nums">{i + 1}</span>
                  <span className="flex-1 font-medium">{t.name}</span>
                  <span className="tabular-nums text-ink-2">{t.qty} sold</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}

function Figure({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`py-4 pr-3 ${wide ? 'col-span-3 border-b border-line md:col-span-1 md:border-b-0' : ''}`}>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={`mt-0.5 font-serif font-medium tabular-nums leading-tight ${wide ? 'text-[34px] md:text-[28px]' : 'text-[28px]'}`}>{value}</dd>
    </div>
  );
}
