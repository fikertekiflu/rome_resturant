'use client';
import { useEffect, useState } from 'react';
import { Bell, Map as MapIcon, Phone } from '@/components/icons';
import { askPermission, permission, type Permission } from '@/lib/notify';
import { useToast } from '@/components/toast';
import { PageHead } from './shell';
import { useLive } from './live';
import { OrderTicketSkeleton } from './skeleton';
import { api, br, clock, minutesAgo, prettyPhone, thumb } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';

type Tab = 'new' | 'preparing' | 'on_the_way' | 'done';

const TABS: { key: Tab; label: string }[] = [
  { key: 'new', label: 'New' },
  { key: 'preparing', label: 'Kitchen' },
  { key: 'on_the_way', label: 'Out' },
  { key: 'done', label: 'Done' },
];

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  new: { to: 'preparing', label: 'Accept & start cooking' },
  preparing: { to: 'on_the_way', label: 'Hand to rider' },
  on_the_way: { to: 'delivered', label: 'Mark delivered' },
};

export function OrdersBoard() {
  const { orders, connected, loading } = useLive();
  const [tab, setTab] = useState<Tab>('new');
  const [history, setHistory] = useState<Order[] | null>(null);

  useEffect(() => {
    if (tab !== 'done') return;
    setHistory(null);
    api<{ orders: Order[] }>('/api/admin/orders?scope=history')
      .then((d) => setHistory(d.orders))
      .catch(() => setHistory([]));
  }, [tab, orders]);

  const counts = {
    new: orders.filter((o) => o.status === 'new').length,
    preparing: orders.filter((o) => o.status === 'preparing').length,
    on_the_way: orders.filter((o) => o.status === 'on_the_way').length,
  };
  const list = tab === 'done' ? history ?? [] : orders.filter((o) => o.status === tab);
  const showSkeleton = loading || (tab === 'done' && !history);

  return (
    <>
      <PageHead
        title="Orders"
        sub={
          <span className="inline-flex items-center gap-1.5 md:hidden">
            <span className={`size-1.5 rounded-full ${connected ? 'bg-green' : 'bg-mustard'}`} />
            {connected ? 'Live' : 'Reconnecting…'}
          </span>
        }
        right={<AlertsButton />}
      />

      <div className="sticky top-0 z-20 border-b border-line bg-paper">
        <div className="mx-auto flex max-w-3xl px-3">
          {TABS.map(({ key, label }) => {
            const n = key === 'done' ? 0 : counts[key];
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-3 text-sm transition active:scale-[.98] ${
                  tab === key ? 'border-ink font-semibold text-ink' : 'border-transparent text-muted'
                }`}
              >
                {label}
                {n > 0 && (
                  <span
                    className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-semibold tabular-nums ${
                      key === 'new' ? 'bg-red text-white' : 'bg-paper-2 text-ink-2'
                    }`}
                  >
                    {n}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto grid max-w-3xl gap-3 px-4 pt-4 lg:grid-cols-2">
        {showSkeleton ? (
          Array.from({ length: 4 }).map((_, i) => <OrderTicketSkeleton key={i} />)
        ) : list.length === 0 ? (
          <Empty tab={tab} />
        ) : (
          list.map((o) => <Ticket key={o.id} order={o} />)
        )}
      </div>
    </>
  );
}

function AlertsButton() {
  const { sound, setSound } = useLive();
  const [perm, setPerm] = useState<Permission>('unsupported');
  useEffect(() => setPerm(permission()), []);
  const on = sound && (perm === 'granted' || perm === 'unsupported' || perm === 'denied');

  async function click() {
    if (on) return setSound(false);
    setSound(true);
    setPerm(await askPermission());
  }

  return (
    <button
      onClick={click}
      aria-pressed={on}
      className={`btn btn-sm gap-1.5 active:scale-95 ${on ? 'border border-green bg-green-soft text-green' : 'btn-ink'}`}
    >
      <Bell className="size-4" />
      {on ? 'Alerts on' : 'Turn on alerts'}
    </button>
  );
}

function Empty({ tab }: { tab: Tab }) {
  const text = {
    new: ['No new orders', 'Keep this screen open — you’ll hear a chime when one arrives.'],
    preparing: ['Kitchen is clear', 'Accepted orders show up here.'],
    on_the_way: ['Nothing out for delivery', ''],
    done: ['No finished orders yet', ''],
  }[tab];
  return (
    <div className="col-span-full px-6 py-16 text-center text-muted">
      <p className="mb-1 font-serif text-xl text-ink">{text[0]}</p>
      {text[1]}
    </div>
  );
}

function Ticket({ order: o }: { order: Order }) {
  const { upsert } = useLive();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [, tick] = useState(0);
  const next = NEXT[o.status];
  const isNew = o.status === 'new';
  const done = o.status === 'delivered' || o.status === 'cancelled';
  const count = o.items.reduce((s, l) => s + l.qty, 0);
  const agelgel = o.items.some((l) => l.kind === 'package' || l.package_id != null) || !!o.people;
  const eventLabel = [o.event_date, o.event_time].filter(Boolean).join(' · ');

  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  async function move(status: OrderStatus, reason?: string) {
    if (busy) return;
    setBusy(true);
    const prev = o;
    upsert({ ...o, status, cancel_reason: reason ?? o.cancel_reason });
    try {
      const { order } = await api<{ order: Order }>(`/api/admin/orders/${o.id}`, {
        method: 'PATCH',
        body: { status, reason },
      });
      upsert(order);
    } catch (err) {
      upsert(prev);
      toast((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    const reason = window.prompt(`Cancel order #${o.id}? Reason (shown to the customer):`, '');
    if (reason !== null) move('cancelled', reason);
  }

  const mapUrl = o.lat != null && o.lng != null ? `https://maps.google.com/?q=${o.lat},${o.lng}` : null;

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-card ${isNew ? 'border-ink shadow-[0_2px_0_var(--color-ink)]' : 'border-line'}`}
    >
      <header className="flex items-baseline justify-between gap-3 px-4 pt-3.5">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-serif text-2xl font-medium tabular-nums">#{o.id}</span>
          {isNew && (
            <span className="rounded bg-mustard px-1.5 py-px text-[11px] font-semibold uppercase tracking-wide text-ink">
              New
            </span>
          )}
          {agelgel && (
            <span className="rounded bg-green-soft px-1.5 py-px text-[11px] font-semibold uppercase tracking-wide text-green">
              Agelgel
            </span>
          )}
          {o.status === 'delivered' && <span className="text-xs font-medium text-green">Delivered</span>}
          {o.status === 'cancelled' && <span className="text-xs font-medium text-red">Cancelled</span>}
        </div>
        <span className="text-[13px] text-muted" title={clock(o.created_at)}>
          {done ? clock(o.created_at) : minutesAgo(o.created_at)}
        </span>
      </header>

      <div className="px-4 pb-3 pt-2">
        <p className="font-medium">{o.customer_name}</p>
        <p className="text-sm text-ink-2">
          {o.area}
          {o.landmark && <span className="text-muted"> · {o.landmark}</span>}
          {o.people ? <span className="text-muted"> · {o.people} people</span> : null}
        </p>
        {eventLabel && <p className="mt-1 text-sm font-medium text-ink">{eventLabel}</p>}
        <div className="mt-2.5 flex flex-wrap gap-2">
          <a href={`tel:${o.phone}`} className="btn btn-line btn-sm gap-1.5 tabular-nums active:scale-95">
            <Phone className="size-4" />
            {prettyPhone(o.phone)}
          </a>
          {mapUrl && (
            <a href={mapUrl} target="_blank" rel="noreferrer" className="btn btn-line btn-sm gap-1.5 active:scale-95">
              <MapIcon className="size-4" />
              Map
            </a>
          )}
        </div>
      </div>

      <ul className="mx-4 border-t border-dashed border-line py-2 text-[15px]">
        {o.items.map((l, i) => (
          <li key={i} className="flex items-center gap-2.5 py-1">
            <span className="w-6 shrink-0 font-semibold tabular-nums">{l.qty}×</span>
            {l.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumb(l.image, 32)} alt="" className="size-8 shrink-0 rounded-md object-cover" />
            )}
            <span className="flex-1">
              {l.name}
              {(l.kind === 'package' || l.package_id != null) && (
                <span className="ml-1.5 text-[11px] font-semibold uppercase tracking-wide text-green">tray</span>
              )}
            </span>
            <span className="tabular-nums text-muted">{(l.qty * l.price).toLocaleString('en-US')}</span>
          </li>
        ))}
      </ul>

      {o.notes && (
        <p className="mx-4 mb-2 rounded-lg bg-mustard-soft px-3 py-2 text-sm">
          <span className="font-semibold">Note: </span>
          {o.notes}
        </p>
      )}
      {o.status === 'cancelled' && o.cancel_reason && (
        <p className="mx-4 mb-2 text-sm text-red">Reason: {o.cancel_reason}</p>
      )}

      <div className="flex items-center justify-between border-t border-line-soft px-4 py-3 text-sm">
        <span className="text-muted">
          {count} item{count === 1 ? '' : 's'} · {o.payment === 'telebirr' ? 'telebirr' : 'Cash'}
        </span>
        <span className="text-base font-semibold tabular-nums">{br(o.total)}</span>
      </div>

      {!done && (
        <div className="flex gap-2 px-4 pb-4">
          {next && (
            <button
              onClick={() => move(next.to)}
              disabled={busy}
              className={`btn flex-1 active:scale-[.98] ${isNew ? 'btn-green' : 'btn-ink'} ${busy ? 'opacity-80' : ''}`}
            >
              {next.label}
            </button>
          )}
          <button onClick={cancel} disabled={busy} className="btn btn-line px-4 text-red active:scale-95">
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
