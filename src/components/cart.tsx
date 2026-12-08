'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type QtyMap = Record<number, number>;
type CartState = { items: QtyMap; packages: QtyMap };

interface CartApi {
  items: QtyMap;
  packages: QtyMap;
  ready: boolean;
  /** @deprecated use items — kept so older call sites keep working */
  cart: QtyMap;
  qty: (id: number) => number;
  packageQty: (id: number) => number;
  set: (id: number, qty: number) => void;
  setPackage: (id: number, qty: number) => void;
  clear: () => void;
  itemCount: number;
  packageCount: number;
  totalCount: number;
}

const Ctx = createContext<CartApi | null>(null);
export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart outside CartProvider');
  return c;
}

const KEY = 'rome_cart';

function parseCart(raw: string): CartState {
  try {
    const v = JSON.parse(raw);
    if (v && typeof v === 'object' && ('items' in v || 'packages' in v)) {
      return { items: (v.items as QtyMap) || {}, packages: (v.packages as QtyMap) || {} };
    }
    if (v && typeof v === 'object') return { items: v as QtyMap, packages: {} };
  } catch {}
  return { items: {}, packages: {} };
}

function clamp(map: QtyMap, id: number, qty: number): QtyMap {
  const next = { ...map };
  if (qty <= 0) delete next[id];
  else next[id] = Math.min(qty, 30);
  return next;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CartState>({ items: {}, packages: {} });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setState(parseCart(localStorage.getItem(KEY) || '{}'));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const set = useCallback((id: number, qty: number) => {
    setState((s) => ({ ...s, items: clamp(s.items, id, qty) }));
  }, []);

  const setPackage = useCallback((id: number, qty: number) => {
    setState((s) => ({ ...s, packages: clamp(s.packages, id, qty) }));
  }, []);

  const value = useMemo<CartApi>(() => {
    const itemCount = Object.values(state.items).reduce((a, b) => a + b, 0);
    const packageCount = Object.values(state.packages).reduce((a, b) => a + b, 0);
    return {
      items: state.items,
      packages: state.packages,
      cart: state.items,
      ready,
      set,
      setPackage,
      qty: (id) => state.items[id] ?? 0,
      packageQty: (id) => state.packages[id] ?? 0,
      clear: () => setState({ items: {}, packages: {} }),
      itemCount,
      packageCount,
      totalCount: itemCount + packageCount,
    };
  }, [state, ready, set, setPackage]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
