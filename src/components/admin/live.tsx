'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useBanner } from '@/components/banner';
import { api, br } from '@/lib/format';
import { registerSW, systemNotify } from '@/lib/notify';
import { orderChime } from '@/lib/sound';
import type { CateringRequest, Order } from '@/lib/types';

interface Live {
  orders: Order[];
  catering: CateringRequest[];
  connected: boolean;
  loading: boolean;
  sound: boolean;
  setSound: (on: boolean) => void;
  upsert: (o: Order) => void;
  upsertCatering: (r: CateringRequest) => void;
  reload: () => Promise<void>;
  reloadCatering: () => Promise<void>;
}

const Ctx = createContext<Live | null>(null);
export function useLive() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLive outside LiveProvider');
  return c;
}

const ACTIVE = ['new', 'preparing', 'on_the_way'];
const CATERING_ACTIVE = ['new', 'confirmed'];
const REMIND_MS = 45_000;

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [catering, setCatering] = useState<CateringRequest[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sound, setSoundState] = useState(true);
  const soundRef = useRef(true);
  const known = useRef<Set<number>>(new Set());
  const knownCatering = useRef<Set<number>>(new Set());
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

  const reloadCatering = useCallback(async () => {
    const { requests } = await api<{ requests: CateringRequest[] }>('/api/admin/catering/requests');
    requests.forEach((r) => knownCatering.current.add(r.id));
    setCatering(requests);
  }, []);

  const upsert = useCallback((o: Order) => {
    setOrders((list) => {
      const rest = list.filter((x) => x.id !== o.id);
      return ACTIVE.includes(o.status) ? [o, ...rest].sort((a, b) => b.id - a.id) : rest;
    });
  }, []);

  const upsertCatering = useCallback((r: CateringRequest) => {
    setCatering((list) => {
      const rest = list.filter((x) => x.id !== r.id);
      return CATERING_ACTIVE.includes(r.status) ? [r, ...rest].sort((a, b) => b.id - a.id) : rest;
    });
  }, []);

  const announce = useCallback((o: Order) => {
    const count = o.items.reduce((s, l) => s + l.qty, 0);
    const body = `${o.customer_name} · ${o.area} · ${count} item${count === 1 ? '' : 's'} · ${br(o.total)}`;
    if (soundRef.current) orderChime();
    banner({ tone: 'green', title: `New order #${o.id}`, body, href: '/admin', sticky: true });
    systemNotify({ title: `New order #${o.id}`, body, url: '/admin', tag: `admin-order-${o.id}`, renotify: true });
  }, [banner]);

  const announceCatering = useCallback((r: CateringRequest) => {
    const body = `${r.customer_name} · ${r.package_name} · ${r.people} people · ${r.event_date}`;
    if (soundRef.current) orderChime();
    banner({ tone: 'green', title: `Catering #${r.id}`, body, href: '/admin/catering', sticky: true });
    systemNotify({
      title: `Catering request #${r.id}`,
      body,
      url: '/admin/catering',
      tag: `admin-catering-${r.id}`,
      renotify: true,
    });
  }, [banner]);

  useEffect(() => {
    reload().catch(() => setLoading(false));
    reloadCatering().catch(() => {});
    const es = new EventSource('/api/admin/stream');
    es.onopen = () => {
      setConnected(true);
      reload().catch(() => {});
      reloadCatering().catch(() => {});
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
    es.addEventListener('catering', (e) => {
      const r = JSON.parse((e as MessageEvent).data) as CateringRequest;
      if (!knownCatering.current.has(r.id)) {
        knownCatering.current.add(r.id);
        announceCatering(r);
      }
      upsertCatering(r);
    });
    return () => es.close();
  }, [reload, reloadCatering, upsert, upsertCatering, announce, announceCatering]);

  const fresh = orders.filter((o) => o.status === 'new').length;
  const freshCatering = catering.filter((r) => r.status === 'new').length;
  const alertCount = fresh + freshCatering;

  useEffect(() => {
    if (!alertCount) return;
    const t = setInterval(() => {
      if (soundRef.current) orderChime();
    }, REMIND_MS);
    return () => clearInterval(t);
  }, [alertCount]);

  useEffect(() => {
    document.title = alertCount ? `(${alertCount}) New — Rome` : 'Rome — Kitchen';
  }, [alertCount]);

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
    <Ctx.Provider
      value={{
        orders,
        catering,
        connected,
        loading,
        sound,
        setSound,
        upsert,
        upsertCatering,
        reload,
        reloadCatering,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
