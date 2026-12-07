'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type Cart = Record<number, number>; // itemId → qty
interface CartApi {
  cart: Cart;
  ready: boolean;
  qty: (id: number) => number;
  set: (id: number, qty: number) => void;
  clear: () => void;
}

const Ctx = createContext<CartApi | null>(null);
export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart outside CartProvider');
  return c;
}

const KEY = 'rome_cart';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setCart(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(cart));
  }, [cart, ready]);

  const set = useCallback((id: number, qty: number) => {
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(qty, 30);
      return next;
    });
  }, []);

  const value = useMemo<CartApi>(() => ({
    cart, ready, set,
    qty: (id) => cart[id] ?? 0,
    clear: () => setCart({}),
  }), [cart, ready, set]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
