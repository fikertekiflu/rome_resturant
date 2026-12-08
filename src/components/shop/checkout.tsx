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
import type { CateringPackage, Item, Payment, ShopSettings } from '@/lib/types';

type Form = {
  name: string;
  phone: string;
  area: string;
  landmark: string;
  notes: string;
  payment: Payment;
  people: string;
  event_date: string;
  event_time: string;
};

export function Checkout({
  items,
  packages,
  settings,
}: {
  items: Item[];
  packages: CateringPackage[];
  settings: ShopSettings;
}) {
  const { items: cartItems, packages: cartPackages, ready, set, setPackage, clear, totalCount } = useCart();
  const toast = useToast();
  const router = useRouter();
  const [form, setForm] = useState<Form>({
    name: '',
    phone: '',
    area: '',
    landmark: '',
    notes: '',
    payment: 'cash',
    people: '',
    event_date: '',
    event_time: '',
  });
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    try {
      setForm((f) => ({ ...f, ...JSON.parse(localStorage.getItem('rome_customer') || '{}') }));
    } catch {}
  }, []);

  const byItem = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const byPkg = useMemo(() => new Map(packages.map((p) => [p.id, p])), [packages]);

  const foodLines = Object.entries(cartItems)
    .map(([id, qty]) => ({ item: byItem.get(Number(id))!, qty }))
    .filter((l) => l.item?.available);
  const packageLines = Object.entries(cartPackages)
    .map(([id, qty]) => ({ pkg: byPkg.get(Number(id))!, qty }))
    .filter((l) => l.pkg?.available);

  const hasAgelgel = packageLines.length > 0;
  const count = foodLines.reduce((s, l) => s + l.qty, 0) + packageLines.reduce((s, l) => s + l.qty, 0);
  const subtotal =
    foodLines.reduce((s, l) => s + l.qty * l.item.price, 0) +
    packageLines.reduce((s, l) => s + l.qty * l.pkg.price, 0);
  const fee = count ? settings.delivery_fee : 0;
  const short = count > 0 && subtotal < settings.min_order;

  useEffect(() => {
    if (hasAgelgel && packageLines[0] && !form.people) {
      setForm((f) => ({ ...f, people: String(packageLines[0].pkg.serves) }));
    }
  }, [hasAgelgel, packageLines, form.people]);

  const field = (k: keyof Form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [k]: e.target.value }),
  });

  function locate() {
    if (!navigator.geolocation) return toast('Location is not available on this phone.', true);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLoc({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
        toast('Could not get your location. The area name is enough.', true);
      },
      { enableHighAccuracy: true, timeout: 12_000 }
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    const allowed = askPermission();
    try {
      const { code, id } = await api<{ code: string; id: number }>('/api/orders', {
        method: 'POST',
        body: {
          ...form,
          ...loc,
          people: parseInt(form.people, 10) || 0,
          items: foodLines.map((l) => ({ id: l.item.id, qty: l.qty })),
          packages: packageLines.map((l) => ({ id: l.pkg.id, qty: l.qty })),
        },
      });
      const { notes, payment, people, event_date, event_time, ...customer } = form;
      void notes; void payment; void people; void event_date; void event_time;
      localStorage.setItem('rome_customer', JSON.stringify(customer));
      localStorage.setItem('rome_last_order', code);
      sessionStorage.setItem('rome_just_ordered', code);
      if ((await allowed) === 'granted') {
        systemNotify({
          title: `Order #${id} received`,
          body: hasAgelgel
            ? `Agelgel · ${form.people} people · ${br(subtotal + fee)}`
            : `${count} item${count === 1 ? '' : 's'} · ${br(subtotal + fee)}. We'll tell you when it's cooking.`,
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
        {ready && totalCount === 0 ? (
          <div className="px-6 py-14 text-center text-muted">
            <p className="mb-1 font-serif text-xl text-ink">Your order is empty</p>
            <p className="mb-6">Pick something from the menu or an agelgel tray.</p>
            <div className="flex flex-col items-center gap-2">
              <Link href="/menu" className="btn btn-ink">
                See the menu
              </Link>
              <Link href="/catering" className="btn btn-line">
                Agelgel trays
              </Link>
            </div>
          </div>
        ) : (
          <>
            <ul className="mt-2">
              {packageLines.map(({ pkg, qty }) => (
                <li
                  key={`p-${pkg.id}`}
                  className={`grid ${pkg.image ? 'grid-cols-[56px_1fr_auto]' : 'grid-cols-[1fr_auto]'} items-center gap-x-3 gap-y-1 border-b border-line-soft py-3.5`}
                >
                  {pkg.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb(pkg.image, 56)} alt="" className="row-span-2 size-14 rounded-xl object-cover" />
                  )}
                  <span className="font-medium">
                    {pkg.name}
                    <span className="ml-2 rounded-full bg-green-soft px-2 py-px text-[10px] font-semibold uppercase tracking-wide text-green">
                      Agelgel
                    </span>
                  </span>
                  <div className="row-span-2">
                    <Stepper light qty={qty} label={pkg.name} onChange={(n) => setPackage(pkg.id, n)} />
                  </div>
                  <span className="text-[13px] tabular-nums text-muted">
                    {qty} × {br(pkg.price)}
                  </span>
                </li>
              ))}
              {foodLines.map(({ item, qty }) => (
                <li
                  key={item.id}
                  className={`grid ${item.image ? 'grid-cols-[56px_1fr_auto]' : 'grid-cols-[1fr_auto]'} items-center gap-x-3 gap-y-1 border-b border-line-soft py-3.5`}
                >
                  {item.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb(item.image, 56)} alt="" className="row-span-2 size-14 rounded-xl object-cover" />
                  )}
                  <span className="font-medium">{item.name}</span>
                  <div className="row-span-2">
                    <Stepper light qty={qty} label={item.name} onChange={(n) => set(item.id, n)} />
                  </div>
                  <span className="text-[13px] tabular-nums text-muted">
                    {qty} × {br(item.price)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-green">
              <Link href="/menu">+ Menu</Link>
              <Link href="/catering">+ Agelgel</Link>
            </div>

            <form onSubmit={submit}>
              <h2 className="mb-3.5 mt-7 font-serif text-[21px] font-medium">Delivery details</h2>
              <Field label="Your name">
                <input className="input" autoComplete="name" required {...field('name')} />
              </Field>
              <Field label="Phone number">
                <input
                  className="input"
                  type="tel"
                  inputMode="tel"
                  placeholder="09__ ___ ___"
                  autoComplete="tel"
                  required
                  {...field('phone')}
                />
              </Field>
              <Field label="Area / neighbourhood">
                <input className="input" placeholder="e.g. Bole, near Edna Mall" required {...field('area')} />
              </Field>
              <Field label="Building, floor or landmark" optional>
                <input className="input" placeholder="Blue gate, 2nd floor" {...field('landmark')} />
              </Field>

              <button
                type="button"
                onClick={locate}
                className={`-mt-0.5 mb-4 flex w-full items-center gap-2.5 rounded-[10px] border px-3.5 py-3 text-left text-sm transition active:scale-[.99] ${
                  loc ? 'border-green bg-green-soft text-green' : 'border-dashed border-line text-ink-2'
                }`}
              >
                <Pin />
                {loc ? 'Location shared — the rider will find you' : locating ? 'Finding you…' : 'Share my exact location'}
              </button>

              {hasAgelgel && (
                <>
                  <h2 className="mb-3.5 mt-7 font-serif text-[21px] font-medium">Agelgel event</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="People">
                      <input className="input tabular-nums" inputMode="numeric" required {...field('people')} />
                    </Field>
                    <Field label="Event date">
                      <input className="input" type="date" required {...field('event_date')} />
                    </Field>
                  </div>
                  <Field label="Preferred time" optional>
                    <input className="input" type="time" {...field('event_time')} />
                  </Field>
                </>
              )}

              <Field label="Note for the kitchen" optional>
                <textarea
                  className="input min-h-[72px] resize-y"
                  rows={2}
                  placeholder={hasAgelgel ? 'Fasting notes, delivery vs pickup…' : 'Less spicy, no onion…'}
                  {...field('notes')}
                />
              </Field>

              <h2 className="mb-3.5 mt-7 font-serif text-[21px] font-medium">Payment</h2>
              <div className="grid gap-2" role="radiogroup">
                {(
                  [
                    ['cash', 'Cash on delivery'],
                    ['telebirr', 'telebirr on delivery'],
                  ] as const
                ).map(([v, label]) => (
                  <label
                    key={v}
                    className={`flex cursor-pointer items-center gap-3 rounded-[10px] border bg-card p-3.5 font-medium transition active:scale-[.99] ${
                      form.payment === v ? 'border-ink' : 'border-line'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={v}
                      checked={form.payment === v}
                      onChange={() => setForm({ ...form, payment: v })}
                      className="sr-only"
                    />
                    <span
                      className={`size-[18px] shrink-0 rounded-full border-[1.5px] ${
                        form.payment === v ? 'border-[5.5px] border-ink' : 'border-line'
                      }`}
                    />
                    {label}
                  </label>
                ))}
              </div>

              <dl className="mt-6 border-t border-line pt-4 text-ink-2">
                <Row k="Subtotal" v={br(subtotal)} />
                <Row k="Delivery" v={br(fee)} />
                <div className="mt-2 flex justify-between text-lg font-semibold text-ink">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{br(subtotal + fee)}</dd>
                </div>
              </dl>
              {short && (
                <p className="mt-2 text-[13px] text-red">
                  Minimum order is {br(settings.min_order)} — add {br(settings.min_order - subtotal)} more.
                </p>
              )}

              <div className="pb-safe sticky bottom-0 mt-2 bg-gradient-to-t from-paper from-75% to-transparent pt-[18px]">
                <button
                  type="submit"
                  disabled={!count || short || sending || !settings.is_open}
                  className="btn btn-green h-[54px] w-full rounded-[14px] text-base"
                >
                  {!settings.is_open
                    ? 'We are closed right now'
                    : sending
                      ? 'Sending…'
                      : `Place order · ${br(subtotal + fee)}`}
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
      <span className="label">
        {label} {optional && <small className="font-normal text-muted">(optional)</small>}
      </span>
      {children}
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between py-0.5">
      <dt>{k}</dt>
      <dd className="tabular-nums">{v}</dd>
    </div>
  );
}
