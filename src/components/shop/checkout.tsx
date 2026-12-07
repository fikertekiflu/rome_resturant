'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useCart } from '@/components/cart';
import { Pin } from '@/components/icons';
import { useToast } from '@/components/toast';
import { Stepper } from './stepper';
import { SubHeader } from './sub-header';
import { api, br, thumb } from '@/lib/format';
import { askPermission, systemNotify } from '@/lib/notify';
import type { Item, Payment, ShopSettings } from '@/lib/types';

type Form = { name: string; phone: string; area: string; landmark: string; notes: string; payment: Payment };

export function Checkout({ items, settings }: { items: Item[]; settings: ShopSettings }) {
  const { cart, ready, set, clear } = useCart();
  const toast = useToast();
  const router = useRouter();
  const [form, setForm] = useState<Form>({ name: '', phone: '', area: '', landmark: '', notes: '', payment: 'cash' });
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [sending, setSending] = useState(false);

  // Returning customers don't retype their details.
  useEffect(() => {
    try { setForm((f) => ({ ...f, ...JSON.parse(localStorage.getItem('rome_customer') || '{}') })); } catch {}
  }, []);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ item: byId.get(Number(id))!, qty }))
    .filter((l) => l.item?.available);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.item.price, 0);
  const fee = count ? settings.delivery_fee : 0;
  const short = count > 0 && subtotal < settings.min_order;

  const field = (k: keyof Form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value }),
  });

  function locate() {
    if (!navigator.geolocation) return toast('Location is not available on this phone.', true);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLoc({ lat: p.coords.latitude, lng: p.coords.longitude }); setLocating(false); },
      () => { setLocating(false); toast('Could not get your location. The area name is enough.', true); },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    // Ask now, while we still have the tap — browsers block the prompt later.
    const allowed = askPermission();
    try {
      const { code, id } = await api<{ code: string; id: number }>('/api/orders', {
        method: 'POST',
        body: { ...form, ...loc, items: lines.map((l) => ({ id: l.item.id, qty: l.qty })) },
      });
      const { notes, payment, ...customer } = form;
      void notes; void payment;
      localStorage.setItem('rome_customer', JSON.stringify(customer));
      localStorage.setItem('rome_last_order', code);
      sessionStorage.setItem('rome_just_ordered', code);
      if ((await allowed) === 'granted') {
        systemNotify({
          title: `Order #${id} received`,
          body: `${count} item${count === 1 ? '' : 's'} · ${br(subtotal + fee)}. We'll tell you when it's cooking.`,
          url: `/order/${code}`,
          tag: `order-${code}`,
        });
      }
      clear();
      router.push(`/order/${code}`);
    } catch (err) {
      toast((err as Error).message, true);
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen">
      <SubHeader title="Your order" />
      <div className="mx-auto max-w-[560px] px-5">
        {ready && count === 0 ? (
          <div className="px-6 py-14 text-center text-muted">
            <p className="mb-1 font-serif text-xl text-ink">Your order is empty</p>
            <p className="mb-6">Pick something from the menu first.</p>
            <Link href="/menu" className="btn btn-ink">See the menu</Link>
          </div>
        ) : (
          <>
            <ul className="mt-2">
              {lines.map(({ item, qty }) => (
                <li key={item.id} className={`grid ${item.image ? 'grid-cols-[56px_1fr_auto]' : 'grid-cols-[1fr_auto]'} items-center gap-x-3 gap-y-1 border-b border-line-soft py-3.5`}>
                  {item.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb(item.image, 56)} alt="" className="row-span-2 size-14 rounded-xl object-cover" />
                  )}
                  <span className="font-medium">{item.name}</span>
                  <div className="row-span-2"><Stepper light qty={qty} label={item.name} onChange={(n) => set(item.id, n)} /></div>
                  <span className="text-[13px] tabular-nums text-muted">{qty} × {br(item.price)}</span>
                </li>
              ))}
            </ul>
            <Link href="/menu" className="mb-1.5 mt-3.5 inline-block py-1.5 text-sm font-semibold text-green">+ Add more items</Link>

            <form onSubmit={submit}>
              <h2 className="mb-3.5 mt-7 font-serif text-[21px] font-medium">Delivery details</h2>
              <Field label="Your name"><input className="input" autoComplete="name" required {...field('name')} /></Field>
              <Field label="Phone number">
                <input className="input" type="tel" inputMode="tel" placeholder="09__ ___ ___" autoComplete="tel" required {...field('phone')} />
              </Field>
              <Field label="Area / neighbourhood">
                <input className="input" placeholder="e.g. Bole, near Edna Mall" required {...field('area')} />
              </Field>
              <Field label="Building, floor or landmark" optional>
                <input className="input" placeholder="Blue gate, 2nd floor" {...field('landmark')} />
              </Field>

              <button type="button" onClick={locate}
                className={`-mt-0.5 mb-4 flex w-full items-center gap-2.5 rounded-[10px] border px-3.5 py-3 text-left text-sm ${
                  loc ? 'border-green bg-green-soft text-green' : 'border-dashed border-line text-ink-2'}`}>
                <Pin />
                {loc ? 'Location shared — the rider will find you' : locating ? 'Finding you…' : 'Share my exact location'}
              </button>

              <Field label="Note for the kitchen" optional>
                <textarea className="input min-h-[72px] resize-y" rows={2} placeholder="Less spicy, no onion…" {...field('notes')} />
              </Field>

              <h2 className="mb-3.5 mt-7 font-serif text-[21px] font-medium">Payment</h2>
              <div className="grid gap-2" role="radiogroup">
                {([['cash', 'Cash on delivery'], ['telebirr', 'telebirr on delivery']] as const).map(([v, label]) => (
                  <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-[10px] border bg-card p-3.5 font-medium ${
                    form.payment === v ? 'border-ink' : 'border-line'}`}>
                    <input type="radio" name="payment" value={v} checked={form.payment === v}
                      onChange={() => setForm({ ...form, payment: v })} className="sr-only" />
                    <span className={`size-[18px] shrink-0 rounded-full border-[1.5px] ${form.payment === v ? 'border-[5.5px] border-ink' : 'border-line'}`} />
                    {label}
                  </label>
                ))}
              </div>

              <dl className="mt-6 border-t border-line pt-4 text-ink-2">
                <Row k="Subtotal" v={br(subtotal)} />
                <Row k="Delivery" v={br(fee)} />
                <div className="mt-2 flex justify-between text-lg font-semibold text-ink"><dt>Total</dt><dd className="tabular-nums">{br(subtotal + fee)}</dd></div>
              </dl>
              {short && (
                <p className="mt-2 text-[13px] text-red">
                  Minimum order is {br(settings.min_order)} — add {br(settings.min_order - subtotal)} more.
                </p>
              )}

              <div className="pb-safe sticky bottom-0 mt-2 bg-gradient-to-t from-paper from-75% to-transparent pt-[18px]">
                <button type="submit" disabled={!count || short || sending || !settings.is_open}
                  className="btn btn-green h-[54px] w-full rounded-[14px] text-base">
                  {!settings.is_open ? 'We are closed right now' : sending ? 'Sending…' : `Place order · ${br(subtotal + fee)}`}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, optional, children }: { label: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <label className="mb-3.5 block">
      <span className="label">{label} {optional && <small className="font-normal text-muted">(optional)</small>}</span>
      {children}
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between py-0.5"><dt>{k}</dt><dd className="tabular-nums">{v}</dd></div>;
}
