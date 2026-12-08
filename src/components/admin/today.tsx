'use client';
import { useEffect, useMemo, useState } from 'react';
import { PageHead } from './shell';
import { useLive } from './live';
import { api, br } from '@/lib/format';

type Summary = {
  orders: number;
  revenue: number;
  cancelled: number;
  delivered: number;
  avgTicket: number;
  cash: number;
  telebirr: number;
};

type Point = { key: string; orders: number; revenue: number; cancelled: number; delivered: number };

interface Stats {
  today: Summary;
  week: Summary;
  month: Summary;
  year: Summary;
  series: {
    week: Point[];
    month: Point[];
    months: Point[];
    years: Point[];
  };
  top: {
    today: { name: string; qty: number }[];
    week: { name: string; qty: number }[];
    month: { name: string; qty: number }[];
    year: { name: string; qty: number }[];
  };
  catering: { new: number; active: number; month: number };
}

type Range = 'today' | 'week' | 'month' | 'year';

const RANGES: { key: Range; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
];

export function Today() {
  const { orders } = useLive();
  const [stats, setStats] = useState<Stats | null>(null);
  const [range, setRange] = useState<Range>('week');
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');

  useEffect(() => {
    api<Stats>('/api/admin/stats').then(setStats).catch(() => {});
  }, [orders]);

  const summary = stats?.[range] ?? null;
  const top = stats?.top[range] ?? [];
  const series = useMemo(() => {
    if (!stats) return [] as Point[];
    if (range === 'today') return stats.series.week.slice(-1);
    if (range === 'week') return stats.series.week;
    if (range === 'month') return stats.series.month;
    return stats.series.months;
  }, [stats, range]);

  const yearSeries = stats?.series.years ?? [];
  const active = orders.length;
  const dateLine = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'Africa/Addis_Ababa',
  });

  return (
    <>
      <PageHead title="Analytics" sub={dateLine} />

      <div className="mx-auto max-w-3xl px-5">
        <div className="sticky top-0 z-10 -mx-5 border-b border-line bg-paper/95 px-5 backdrop-blur">
          <div className="flex gap-1 py-2">
            {RANGES.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setRange(key)}
                className={`flex-1 rounded-full py-2 text-sm font-medium transition ${
                  range === key ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-paper-2'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Revenue" value={summary ? br(summary.revenue) : '—'} accent />
          <StatCard label="Orders" value={summary?.orders ?? '—'} />
          <StatCard label="Delivered" value={summary?.delivered ?? '—'} />
          <StatCard label="Cancelled" value={summary?.cancelled ?? '—'} />
        </dl>

        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            label="Avg ticket"
            value={summary ? br(summary.avgTicket) : '—'}
            compact
          />
          <StatCard label="In kitchen now" value={active} compact />
          <StatCard
            label="Catering (month)"
            value={stats?.catering.month ?? '—'}
            compact
            className="col-span-2 sm:col-span-1"
          />
        </dl>

        {range !== 'today' && (
          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-medium">
                {range === 'week' ? 'Last 7 days' : range === 'month' ? 'Last 30 days' : 'Last 12 months'}
              </h2>
              <div className="flex rounded-full border border-line bg-card p-0.5 text-[12px] font-semibold">
                <button
                  onClick={() => setMetric('revenue')}
                  className={`rounded-full px-3 py-1.5 ${metric === 'revenue' ? 'bg-ink text-paper' : 'text-muted'}`}
                >
                  Sales
                </button>
                <button
                  onClick={() => setMetric('orders')}
                  className={`rounded-full px-3 py-1.5 ${metric === 'orders' ? 'bg-ink text-paper' : 'text-muted'}`}
                >
                  Orders
                </button>
              </div>
            </div>
            <div className="rounded-[20px] border border-line-soft bg-card p-4 sm:p-5">
              <BarChart points={series} metric={metric} mode={range === 'year' ? 'month' : 'day'} />
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
                <span>
                  Peak{' '}
                  <strong className="text-ink">
                    {metric === 'revenue'
                      ? br(Math.max(0, ...series.map((p) => p.revenue)))
                      : Math.max(0, ...series.map((p) => p.orders))}
                  </strong>
                </span>
                <span>
                  Total{' '}
                  <strong className="text-ink">
                    {metric === 'revenue'
                      ? br(series.reduce((s, p) => s + p.revenue, 0))
                      : series.reduce((s, p) => s + p.orders, 0)}
                  </strong>
                </span>
              </div>
            </div>
          </section>
        )}

        {range === 'today' && (
          <section className="mt-8 rounded-[20px] border border-line-soft bg-card p-4 sm:p-5">
            <h2 className="font-serif text-xl font-medium">Today at a glance</h2>
            <p className="mt-1 text-sm text-ink-2">
              {summary && summary.orders === 0
                ? 'No orders yet today — the board will fill as they come in.'
                : 'Live kitchen count updates as new orders arrive.'}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <MiniMeter
                label="Cash"
                value={summary?.cash ?? 0}
                total={(summary?.cash ?? 0) + (summary?.telebirr ?? 0)}
              />
              <MiniMeter
                label="telebirr"
                value={summary?.telebirr ?? 0}
                total={(summary?.cash ?? 0) + (summary?.telebirr ?? 0)}
                tone="mustard"
              />
            </div>
          </section>
        )}

        {range === 'year' && yearSeries.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 font-serif text-xl font-medium">Year by year</h2>
            <div className="rounded-[20px] border border-line-soft bg-card p-4 sm:p-5">
              <BarChart points={yearSeries} metric={metric} mode="year" />
            </div>
          </section>
        )}

        {(range === 'week' || range === 'month' || range === 'year') && summary && (
          <section className="mt-8">
            <h2 className="mb-3 font-serif text-xl font-medium">Payment mix</h2>
            <div className="grid grid-cols-2 gap-3">
              <MiniMeter label="Cash delivered" value={summary.cash} total={summary.revenue || 1} />
              <MiniMeter
                label="telebirr delivered"
                value={summary.telebirr}
                total={summary.revenue || 1}
                tone="mustard"
              />
            </div>
          </section>
        )}

        <section className="mt-10 pb-4">
          <h2 className="mb-2 font-serif text-xl font-medium">
            Top sellers · {RANGES.find((r) => r.key === range)?.label.toLowerCase()}
          </h2>
          {!top.length ? (
            <p className="py-6 text-sm text-muted">No sales in this period yet.</p>
          ) : (
            <ol>
              {top.map((t, i) => {
                const maxQty = top[0]?.qty || 1;
                return (
                  <li key={t.name} className="border-b border-dashed border-line py-3 last:border-0">
                    <div className="mb-1.5 flex items-baseline gap-3">
                      <span className="w-5 font-serif text-muted tabular-nums">{i + 1}</span>
                      <span className="flex-1 font-medium">{t.name}</span>
                      <span className="tabular-nums text-ink-2">{t.qty} sold</span>
                    </div>
                    <div className="ml-8 h-1.5 overflow-hidden rounded-full bg-paper-2">
                      <div
                        className="h-full rounded-full bg-green"
                        style={{ width: `${Math.max(8, (t.qty / maxQty) * 100)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {!!stats?.catering.active && (
          <p className="pb-8 text-sm text-muted">
            Catering: {stats.catering.active} open request{stats.catering.active === 1 ? '' : 's'}
            {stats.catering.new ? ` · ${stats.catering.new} new` : ''}.
          </p>
        )}
      </div>
    </>
  );
}

function StatCard({
  label,
  value,
  accent,
  compact,
  className = '',
}: {
  label: string;
  value: React.ReactNode;
  accent?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={`rounded-[16px] border border-line-soft bg-card px-3.5 py-3.5 ${className}`}>
      <dt className="text-[12px] text-muted sm:text-[13px]">{label}</dt>
      <dd
        className={`mt-1 font-serif font-medium tabular-nums leading-none tracking-[-.02em] ${
          accent ? 'text-[28px] text-green sm:text-[30px]' : compact ? 'text-[22px]' : 'text-[26px] sm:text-[28px]'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function MiniMeter({
  label,
  value,
  total,
  tone = 'green',
}: {
  label: string;
  value: number;
  total: number;
  tone?: 'green' | 'mustard';
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="rounded-[16px] border border-line-soft bg-card px-3.5 py-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[12px] text-muted">{label}</p>
        <p className="text-[12px] font-semibold tabular-nums text-ink-2">{pct}%</p>
      </div>
      <p className="mt-1 font-serif text-[20px] font-medium tabular-nums tracking-[-.02em]">{br(value)}</p>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-paper-2">
        <div
          className={`h-full rounded-full ${tone === 'green' ? 'bg-green' : 'bg-mustard'}`}
          style={{ width: `${Math.max(value > 0 ? 6 : 0, pct)}%` }}
        />
      </div>
    </div>
  );
}

function BarChart({
  points,
  metric,
  mode,
}: {
  points: Point[];
  metric: 'revenue' | 'orders';
  mode: 'day' | 'month' | 'year';
}) {
  const values = points.map((p) => (metric === 'revenue' ? p.revenue : p.orders));
  const max = Math.max(1, ...values);
  const dense = points.length > 14;

  return (
    <div
      className={`flex h-44 items-end ${dense ? 'gap-0.5 sm:gap-1' : 'gap-1.5 sm:gap-2'}`}
      role="img"
      aria-label={`${metric} chart`}
    >
      {points.map((p, i) => {
        const v = values[i];
        const h = Math.max(v > 0 ? 4 : 2, (v / max) * 100);
        const isLast = i === points.length - 1;
        const label =
          mode === 'year'
            ? p.key
            : mode === 'month'
              ? p.key.slice(5)
              : dense
                ? String(Number(p.key.slice(8)))
                : new Date(p.key + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'narrow' });

        return (
          <div key={p.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            {!dense && v > 0 && (
              <span className="max-w-full truncate text-[10px] tabular-nums text-muted">
                {metric === 'revenue' ? shortBr(v) : v}
              </span>
            )}
            <div
              className={`w-full max-w-9 rounded-t-[4px] transition-[height] ${
                isLast ? 'bg-green' : v > 0 ? 'bg-ink/80' : 'bg-line'
              }`}
              style={{ height: `${h}%` }}
              title={`${formatKey(p.key, mode)}: ${metric === 'revenue' ? br(p.revenue) : p.orders + ' orders'}`}
            />
            <span className={`text-[10px] tabular-nums ${isLast ? 'font-semibold text-ink' : 'text-muted'}`}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function shortBr(n: number) {
  if (n >= 1000) return `${Math.round(n / 100) / 10}k`;
  return String(n);
}

function formatKey(key: string, mode: 'day' | 'month' | 'year') {
  if (mode === 'year') return key;
  if (mode === 'month' && key.length === 7) {
    const [y, m] = key.split('-');
    return new Date(Date.UTC(Number(y), Number(m) - 1, 1)).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }
  return key;
}
