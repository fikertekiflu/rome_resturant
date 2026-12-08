'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Check, Chevron, Phone } from '@/components/icons';
import { useToast } from '@/components/toast';
import { SubHeader } from './sub-header';
import { api, br, thumb } from '@/lib/format';
import type { CateringPackage, Payment, ShopSettings } from '@/lib/types';

const pill =
  'inline-flex h-14 items-center justify-center gap-2 rounded-full px-8 text-[13px] font-semibold uppercase tracking-[.14em] transition active:scale-[.98]';

type Form = {
  name: string;
  phone: string;
  area: string;
  people: string;
  event_date: string;
  event_time: string;
  notes: string;
  payment: Payment;
};

export function CateringView({
  packages,
  settings,
}: {
  packages: CateringPackage[];
  settings: ShopSettings;
}) {
  const toast = useToast();
  const [selected, setSelected] = useState<number | null>(null);
  const [form, setForm] = useState<Form>({
    name: '',
    phone: '',
    area: '',
    people: '',
    event_date: '',
    event_time: '',
    notes: '',
    payment: 'cash',
  });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ code: string; id: number } | null>(null);

  useEffect(() => {
    try {
      setForm((f) => ({ ...f, ...JSON.parse(localStorage.getItem('rome_customer') || '{}') }));
    } catch {}
  }, []);

  const pkg = useMemo(
    () => (selected == null ? null : packages.find((p) => p.id === selected) ?? null),
    [packages, selected]
  );

  useEffect(() => {
    if (pkg) setForm((f) => ({ ...f, people: f.people || String(pkg.serves) }));
  }, [pkg]);

  const field = (k: keyof Form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [k]: e.target.value }),
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api<{ code: string; id: number }>('/api/catering', {
        method: 'POST',
        body: {
          ...form,
          people: parseInt(form.people, 10) || 0,
          package_id: selected,
        },
      });
      const { notes, payment, people, event_date, event_time, ...customer } = form;
      void notes; void payment; void people; void event_date; void event_time;
      localStorage.setItem('rome_customer', JSON.stringify(customer));
      setDone(res);
    } catch (err) {
      toast((err as Error).message, true);
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-paper">
        <SubHeader title="Catering" back="/" />
        <div className="mx-auto max-w-[560px] px-5 py-14 text-center">
          <div className="mx-auto grid size-16 place-items-center rounded-full bg-green text-white">
            <Check className="size-7" />
          </div>
          <h1 className="mt-6 font-serif text-[32px] font-medium tracking-[-.02em]">Request sent</h1>
          <p className="mt-3 text-[17px] leading-relaxed text-ink-2">
            We got your catering request <span className="font-semibold text-ink">#{done.id}</span>
            {pkg ? ` for ${pkg.name}` : ''}. We’ll call you to confirm the menu and timing.
          </p>
          <p className="mt-4 text-sm text-muted">Reference {done.code}</p>
          <div className="mt-9 flex flex-col items-center gap-3">
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className={`${pill} w-full max-w-[280px] bg-green text-white`}>
                <Phone className="size-4" /> Call us
              </a>
            )}
            <Link href="/" className={`${pill} w-full max-w-[280px] bg-card text-ink`}>
              Back home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper pb-28">
      <SubHeader title="Catering" back="/" />

      <section className="mx-auto max-w-[720px] px-5 pt-4">
        <p className="font-script text-[34px] leading-none text-green">Agelgel</p>
        <h1 className="mt-2 text-[32px] font-bold leading-[1.08] tracking-[-.03em] md:text-[40px]">
          Trays for gatherings
        </h1>
        <p className="mt-3 max-w-lg text-[16px] leading-relaxed text-ink-2">
          Order agelgel for birthdays, meetings and family events. Pick a package or tell us what you need —
          we confirm by phone before cooking.
        </p>
      </section>

      <section className="mx-auto mt-8 max-w-[720px] px-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[.14em] text-muted">Packages</h2>
        <div className="mt-3 space-y-3">
          {packages.length === 0 && (
            <p className="rounded-[18px] border border-line bg-card px-5 py-8 text-center text-muted">
              Packages coming soon — send a custom request below, or call us.
            </p>
          )}
          {packages.map((p) => {
            const on = selected === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(on ? null : p.id)}
                className={`flex w-full gap-4 rounded-[20px] border p-3.5 text-left transition ${
                  on ? 'border-green bg-green-soft/40 ring-1 ring-green' : 'border-line bg-card hover:border-ink/20'
                }`}
              >
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumb(p.image, 120)}
                    alt=""
                    className="size-[88px] shrink-0 rounded-[14px] object-cover"
                  />
                ) : (
                  <div className="grid size-[88px] shrink-0 place-items-center rounded-[14px] bg-paper-2 text-sm text-muted">
                    Tray
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold tracking-[-.02em]">{p.name}</p>
                      {p.name_am && <p className="font-ethiopic text-sm text-muted">{p.name_am}</p>}
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{br(p.price)}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-snug text-ink-2">{p.description}</p>
                  <p className="mt-2 text-[12px] font-semibold uppercase tracking-[.12em] text-green">
                    Serves about {p.serves}
                  </p>
                </div>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSelected(null)}
            className={`flex w-full items-center justify-between rounded-[20px] border px-5 py-4 text-left transition ${
              selected == null ? 'border-green bg-green-soft/40 ring-1 ring-green' : 'border-line bg-card'
            }`}
          >
            <div>
              <p className="font-bold">Custom request</p>
              <p className="mt-0.5 text-sm text-ink-2">Tell us headcount and what you’d like on the tray.</p>
            </div>
            <Chevron className="size-4 text-muted" />
          </button>
        </div>
      </section>

      <form id="request" onSubmit={submit} className="mx-auto mt-10 max-w-[560px] space-y-4 px-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[.14em] text-muted">Your details</h2>
        {pkg && (
          <p className="rounded-[14px] bg-paper-2 px-4 py-3 text-sm text-ink-2">
            Selected: <span className="font-semibold text-ink">{pkg.name}</span> · {br(pkg.price)}
          </p>
        )}

        <label className="block">
          <span className="label">Name</span>
          <input required className="input" autoComplete="name" {...field('name')} />
        </label>
        <label className="block">
          <span className="label">Phone</span>
          <input required className="input" inputMode="tel" autoComplete="tel" placeholder="09…" {...field('phone')} />
        </label>
        <label className="block">
          <span className="label">Event area</span>
          <input required className="input" placeholder="Bole, CMC…" {...field('area')} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="label">People</span>
            <input required className="input" inputMode="numeric" {...field('people')} />
          </label>
          <label className="block">
            <span className="label">Event date</span>
            <input required className="input" type="date" {...field('event_date')} />
          </label>
        </div>
        <label className="block">
          <span className="label">Preferred time</span>
          <input className="input" type="time" {...field('event_time')} />
        </label>
        <label className="block">
          <span className="label">Notes for the kitchen</span>
          <textarea
            className="input min-h-[100px] resize-y"
            placeholder="Fasting / non-fasting, spicy level, delivery vs pickup…"
            {...field('notes')}
          />
        </label>

        <div>
          <p className="mb-2 text-sm font-medium">Pay later with</p>
          <div className="grid grid-cols-2 gap-2">
            {(['cash', 'telebirr'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setForm({ ...form, payment: p })}
                className={`h-12 rounded-[12px] border text-sm font-semibold capitalize ${
                  form.payment === p ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink-2'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" disabled={sending} className={`${pill} w-full bg-green text-white disabled:opacity-60`}>
          {sending ? 'Sending…' : 'Send catering request'}
        </button>
        {settings.phone && (
          <p className="pb-2 text-center text-sm text-muted">
            Or call{' '}
            <a href={`tel:${settings.phone}`} className="font-semibold text-ink underline-offset-2 hover:underline">
              {settings.phone}
            </a>
          </p>
        )}
      </form>
    </div>
  );
}
