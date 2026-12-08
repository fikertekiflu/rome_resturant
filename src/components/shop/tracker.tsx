'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useBanner } from '@/components/banner';
import { Bell, Phone } from '@/components/icons';
import { askPermission, permission, registerSW, systemNotify, type Permission } from '@/lib/notify';
import { statusChime } from '@/lib/sound';
import { SubHeader } from './sub-header';
import { api, br, clock, thumb } from '@/lib/format';
import type { PublicOrder, ShopSettings } from '@/lib/types';

const STEPS = [
  ['new', 'Order received', 'We got it and will confirm shortly.'],
  ['preparing', 'In the kitchen', 'Your food is being prepared.'],
  ['on_the_way', 'On the way', 'The rider is heading to you.'],
  ['delivered', 'Delivered', 'Enjoy your meal!'],
] as const;

// What the customer is told when the kitchen moves their order.
const UPDATE: Record<string, (o: PublicOrder) => { title: string; body: string }> = {
  preparing: (o) => ({ title: 'Your order is in the kitchen', body: `We've started cooking order #${o.id}.` }),
  on_the_way: () => ({ title: 'Your food is on the way', body: 'The rider just left — keep your phone close.' }),
  delivered: () => ({ title: 'Delivered. Enjoy your meal!', body: 'Thanks for ordering from Rome.' }),
  cancelled: (o) => ({ title: `Order #${o.id} was cancelled`, body: o.cancel_reason || 'Please call us if you have questions.' }),
};

const HEADLINE: Record<string, string> = {
  new: 'Thanks, we got your order',
  preparing: 'Cooking your order',
  on_the_way: 'Your food is on the way',
  delivered: 'Delivered. Enjoy!',
  cancelled: 'Order cancelled',
};

export function Tracker({ code }: { code: string }) {
  const [data, setData] = useState<{ order: PublicOrder; settings: ShopSettings } | null>(null);
  const [missing, setMissing] = useState(false);
  const banner = useBanner();
  const seenKey = `rome_seen_${code}`;
  const lastStatus = useRef<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    registerSW();
    const load = async () => {
      try {
        const d = await api<{ order: PublicOrder; settings: ShopSettings }>(`/api/orders/${code}`);
        if (!alive) return;
        setData(d);
        const status = d.order.status;

        // Just placed this order? Confirm it loudly once.
        if (sessionStorage.getItem('rome_just_ordered') === code) {
          sessionStorage.removeItem('rome_just_ordered');
          banner({ tone: 'green', title: `Order #${d.order.id} placed`, body: `We'll notify you at every step. About ${d.settings.eta_minutes} min.` });
          statusChime();
        } else {
          // Status moved since we last looked (this visit or a previous one)?
          const before = lastStatus.current ?? localStorage.getItem(seenKey);
          if (before && before !== status && UPDATE[status]) {
            const msg = UPDATE[status](d.order);
            banner({ tone: status === 'cancelled' ? 'mustard' : status === 'delivered' ? 'green' : 'ink', ...msg });
            statusChime();
            systemNotify({ ...msg, url: `/order/${code}`, tag: `order-${code}`, renotify: true });
          }
        }
        lastStatus.current = status;
        localStorage.setItem(seenKey, status);

        const done = ['delivered', 'cancelled'].includes(d.order.status);
        if (done) {
          if (localStorage.getItem('rome_last_order') === code) localStorage.removeItem('rome_last_order');
        } else {
          timer = setTimeout(load, 5000);
        }
      } catch {
        if (alive) setMissing(true);
      }
    };
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [code, banner, seenKey]);

  return (
    <div className="min-h-screen">
      <SubHeader title="Order status" />
      <div className="mx-auto max-w-[560px] px-5">
        {missing && (
          <div className="py-14 text-center text-muted">
            <p className="mb-1 font-serif text-xl text-ink">Order not found</p>Check the link or call us.
          </div>
        )}
        {data && <Body {...data} />}
      </div>
    </div>
  );
}

function Body({ order, settings }: { order: PublicOrder; settings: ShopSettings }) {
  const idx = STEPS.findIndex((s) => s[0] === order.status);
  const cancelled = order.status === 'cancelled';
  const finished = cancelled || order.status === 'delivered';

  return (
    <>
      <div className="pb-2 pt-7">
        <p className="mb-1.5 text-xs uppercase tracking-[.14em] text-muted">Order #{order.id} · placed {clock(order.created_at)}</p>
        <h2 className="font-serif text-[34px] font-medium leading-[1.1] tracking-[-.01em]">{HEADLINE[order.status]}</h2>
        {!finished && <p className="mt-2 text-ink-2">Usually about {settings.eta_minutes} minutes. This page updates by itself.</p>}
      </div>

      {!finished && <NotifyPrompt />}

      {cancelled ? (
        <div className="my-5 rounded-[10px] bg-red-soft px-4 py-3.5 text-red">
          This order was cancelled{order.cancel_reason ? `: ${order.cancel_reason}` : '.'} Please call us if you have questions.
        </div>
      ) : (
        <ol className="my-6">
          {STEPS.map(([key, label, hint], i) => {
            const done = i < idx || order.status === 'delivered';
            const now = i === idx && !finished;
            return (
              <li key={key} className={`relative pb-[22px] pl-[34px] last:pb-0 ${done || now ? 'text-ink' : 'text-muted'} ${now ? 'font-semibold' : ''}`}>
                {i < STEPS.length - 1 && (
                  <span className={`absolute bottom-0 left-2 top-5 border-l-[1.5px] ${done ? 'border-green' : 'border-line'}`} />
                )}
                <span className={`absolute left-0 top-0.5 size-4 rounded-full ${
                  done ? 'bg-green' : now ? 'animate-pulse-ring border-[5px] border-green bg-paper' : 'border-[1.5px] border-line bg-paper'}`} />
                {label}
                {now && <small className="block text-[13px] font-normal text-muted">{hint}</small>}
              </li>
            );
          })}
        </ol>
      )}

      <div className="mb-[18px] rounded-2xl border border-line bg-card px-[18px] pb-3.5 pt-1.5 text-sm">
        {order.items.map((l, i) => (
          <div key={i} className="flex items-center justify-between gap-3 border-b border-dashed border-line py-2.5">
            <span className="flex items-center gap-2.5">
              {l.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumb(l.image, 36)} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
              )}
              <span>
                <span className="mr-1.5 tabular-nums text-muted">{l.qty}×</span>
                {l.name}
                {(l.kind === 'package' || l.package_id != null) && (
                  <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wide text-green">Agelgel</span>
                )}
              </span>
            </span>
            <span className="tabular-nums">{br(l.qty * l.price)}</span>
          </div>
        ))}
        {(order.people || order.event_date) && (
          <div className="border-b border-dashed border-line py-2.5 text-ink-2">
            Agelgel
            {order.people ? ` · ${order.people} people` : ''}
            {order.event_date ? ` · ${order.event_date}` : ''}
            {order.event_time ? ` ${order.event_time}` : ''}
          </div>
        )}
        <div className="flex justify-between gap-3 border-b border-dashed border-line py-2.5">
          <span>Delivery to {order.area}</span><span className="tabular-nums">{br(order.delivery_fee)}</span>
        </div>
        <div className="flex justify-between gap-3 pt-3 text-base font-semibold">
          <span>Total · {order.payment === 'telebirr' ? 'telebirr' : 'cash'} on delivery</span>
          <span className="tabular-nums">{br(order.total)}</span>
        </div>
      </div>

      <div className="grid gap-2.5 pb-8">
        {settings.phone && (
          <a href={`tel:${settings.phone}`} className="btn btn-line w-full"><Phone /> Call the restaurant</a>
        )}
        {finished && <Link href="/menu" className="btn btn-ink w-full">Order again</Link>}
      </div>
    </>
  );
}

/** Offer system notifications so the customer can leave the page while waiting. */
function NotifyPrompt() {
  const [perm, setPerm] = useState<Permission>('unsupported');
  useEffect(() => setPerm(permission()), []);
  if (perm === 'unsupported' || perm === 'denied') return null;
  if (perm === 'granted') {
    return (
      <p className="mt-4 flex items-center gap-2 text-sm text-green">
        <Bell className="size-4" /> Notifications on — you can leave this page.
      </p>
    );
  }
  return (
    <button onClick={async () => setPerm(await askPermission())}
      className="mt-5 flex w-full items-center gap-3 rounded-[12px] border border-line bg-card px-4 py-3.5 text-left">
      <Bell className="size-5 shrink-0 text-green" />
      <span className="flex-1">
        <span className="block font-medium">Notify me</span>
        <span className="block text-sm text-muted">Get a message when it's cooking and when it's on the way.</span>
      </span>
      <span className="text-sm font-semibold text-green">Turn on</span>
    </button>
  );
}
