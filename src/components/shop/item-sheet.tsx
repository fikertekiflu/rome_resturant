'use client';
import { useEffect, useState } from 'react';
import { useCart } from '@/components/cart';
import { Close, Minus, Plus } from '@/components/icons';
import { useToast } from '@/components/toast';
import { br, thumb } from '@/lib/format';
import type { Item } from '@/lib/types';

/** Bottom sheet with the dish photo, details and quantity — the natural way to order on a phone. */
export function ItemSheet({ item, open, onClose }: { item: Item; open: boolean; onClose: () => void }) {
  const { qty: inCart, set } = useCart();
  const toast = useToast();
  const already = inCart(item.id);
  const [qty, setQty] = useState(already || 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);

  const canOrder = open && item.available;

  function confirm() {
    set(item.id, qty);
    toast(already ? `Updated — ${qty} × ${item.name}` : `Added ${qty} × ${item.name}`);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/45 md:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label={item.name}
        className="pb-safe relative max-h-[92vh] w-full max-w-lg animate-rise overflow-y-auto rounded-t-[22px] bg-paper md:rounded-[22px] md:pb-5">
        <button onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-card/90 text-ink shadow-sm">
          <Close className="size-[18px]" />
        </button>

        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb(item.image, 512)} alt={item.name} className="aspect-[4/3] w-full rounded-t-[22px] object-cover" />
        ) : (
          <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-line" />
        )}

        <div className="px-5 pt-5">
          <h2 className="pr-10 font-serif text-[28px] font-medium leading-tight tracking-[-.01em]">{item.name}</h2>
          {item.name_am && <p className="mt-1 font-ethiopic text-muted">{item.name_am}</p>}
          {item.description && <p className="mt-3 text-ink-2">{item.description}</p>}
          <p className="mt-3 text-lg font-semibold tabular-nums">{br(item.price)}</p>

          {!item.available && <p className="mt-4 rounded-[10px] bg-red-soft px-3.5 py-3 text-sm text-red">Sold out for today.</p>}
          {item.available && !open && <p className="mt-4 rounded-[10px] bg-paper-2 px-3.5 py-3 text-sm text-ink-2">We aren’t taking orders right now.</p>}

          {canOrder && (
            <div className="mt-6 flex items-center gap-3 pb-2">
              <div className="flex h-[54px] items-center rounded-[14px] border border-line bg-card">
                <button className="grid h-full w-12 place-items-center" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Fewer"><Minus className="size-4" /></button>
                <output className="w-6 text-center font-semibold tabular-nums">{qty}</output>
                <button className="grid h-full w-12 place-items-center" onClick={() => setQty(Math.min(30, qty + 1))} aria-label="More"><Plus className="size-4" /></button>
              </div>
              <button onClick={confirm} className="btn btn-ink h-[54px] flex-1 rounded-[14px] text-base active:scale-[.98]">
                {already ? 'Update' : 'Add'} · {br(qty * item.price)}
              </button>
            </div>
          )}
          {already > 0 && canOrder && (
            <button onClick={() => { set(item.id, 0); onClose(); }} className="mb-2 w-full py-2 text-sm text-muted">
              Remove from order
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
