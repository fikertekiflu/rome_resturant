'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useBanner } from '@/components/banner';
import { api, br } from '@/lib/format';
import { registerSW, systemNotify } from '@/lib/notify';
import { orderChime } from '@/lib/sound';
import type { Order } from '@/lib/types';

interface Live {
  orders: Order[];
  connected: boolean;
  loading: boolean;
  sound: boolean;
  setSound: (on: boolean) => void;
  upsert: (o: Order) => void;
  reload: () => Promise<void>;
}

const Ctx = createContext<Live | null>(null);
export function useLive() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLive outside LiveProvider');
  return c;
}

const ACTIVE = ['new', 'preparing', 'on_the_way'];
const REMIND_MS = 45_000;

function hasAgelgel(o: Order) {
  return o.items.some((l) => l.kind === 'package' || l.package_id != null) || !!o.people;
}

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sound, setSoundState] = useState(true);
  const soundRef = useRef(true);
  const known = useRef<Set<number>>(new Set());
  const banner = useBanner();

  useEffect(() => {
    const saved = localStorage.getItem('rome_sound') !== 'off';
    setSoundState(saved);
    soundRef.current = saved;
    registerSW();
  }, []);

  const setSound = useCallback((on: boolean) => {
    setSoundState(on);
    soundRef.current = on;
    localStorage.setItem('rome_sound', on ? 'on' : 'off');
    if (on) orderChime();
  }, []);

  const reload = useCallback(async () => {
    const { orders } = await api<{ orders: Order[] }>('/api/admin/orders');
    orders.forEach((o) => known.current.add(o.id));
    setOrders(orders);
    setLoading(false);
  }, []);

  const upsert = useCallback((o: Order) => {
    setOrders((list) => {
      const rest = list.filter((x) => x.id !== o.id);
      return ACTIVE.includes(o.status) ? [o, ...rest].sort((a, b) => b.id - a.id) : rest;
    });
  }, []);

  const announce = useCallback(
    (o: Order) => {
      const count = o.items.reduce((s, l) => s + l.qty, 0);
      const agelgel = hasAgelgel(o);
      const body = agelgel
        ? `${o.customer_name} · Agelgel · ${o.people ?? '?'} people · ${br(o.total)}`
        : `${o.customer_name} · ${o.area} · ${count} item${count === 1 ? '' : 's'} · ${br(o.total)}`;
      if (soundRef.current) orderChime();
      banner({
        tone: 'green',
        title: agelgel ? `Agelgel order #${o.id}` : `New order #${o.id}`,
        body,
        href: '/admin',
        sticky: true,
      });
      systemNotify({
        title: agelgel ? `Agelgel #${o.id}` : `New order #${o.id}`,
        body,
        url: '/admin',
        tag: `admin-order-${o.id}`,
        renotify: true,
      });
    },
    [banner]
  );

  useEffect(() => {
    reload().catch(() => setLoading(false));
    const es = new EventSource('/api/admin/stream');
    es.onopen = () => {
      setConnected(true);
      reload().catch(() => {});
    };
    es.onerror = () => setConnected(false);
    es.addEventListener('order', (e) => {
      const o = JSON.parse((e as MessageEvent).data) as Order;
      if (!known.current.has(o.id)) {
        known.current.add(o.id);
        announce(o);
      }
      upsert(o);
    });
    return () => es.close();
  }, [reload, upsert, announce]);

  const fresh = orders.filter((o) => o.status === 'new').length;

  useEffect(() => {
    if (!fresh) return;
    const t = setInterval(() => {
      if (soundRef.current) orderChime();
    }, REMIND_MS);
    return () => clearInterval(t);
  }, [fresh]);

  useEffect(() => {
    document.title = fresh ? `(${fresh}) New — Rome` : 'Rome — Kitchen';
  }, [fresh]);

  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const grab = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen');
      } catch {}
    };
    grab();
    document.addEventListener('visibilitychange', grab);
    return () => {
      document.removeEventListener('visibilitychange', grab);
      lock?.release().catch(() => {});
    };
  }, []);

  return (
    <Ctx.Provider value={{ orders, connected, loading, sound, setSound, upsert, reload }}>
      {children}
    </Ctx.Provider>
  );
}
