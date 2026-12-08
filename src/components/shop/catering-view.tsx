'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Back, Bell, Check, Chevron, Phone, Tray } from '@/components/icons';
import { useToast } from '@/components/toast';
import { Reveal } from './decor';
import { askPermission, permission, systemNotify, type Permission } from '@/lib/notify';
import { api, br, thumb } from '@/lib/format';
import {
  CATERING_CATEGORIES,
  CATERING_CATEGORY_LABELS,
  type CateringCategory,
  type CateringPackage,
  type Payment,
  type ShopSettings,
} from '@/lib/types';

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

type Step = 'browse' | 'details';

export function CateringView({
  packages,
  settings,
}: {
  packages: CateringPackage[];
  settings: ShopSettings;
}) {
  const toast = useToast();
  const [step, setStep] = useState<Step>('browse');
  const [selected, setSelected] = useState<number | 'custom' | null>(null);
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
    () => (typeof selected === 'number' ? packages.find((p) => p.id === selected) ?? null : null),
    [packages, selected]
  );

  const plate = pkg?.image || packages.find((p) => p.image)?.image;

  useEffect(() => {
    if (pkg) setForm((f) => ({ ...f, people: String(pkg.serves) }));
  }, [pkg]);

  const field = (k: keyof Form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [k]: e.target.value }),
  });

  function choose(id: number | 'custom') {
    setSelected(id);
    setStep('details');
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (selected == null) return toast('Pick a package first.', true);
    setSending(true);
    // Ask now, while we still have the tap — same pattern as delivery checkout.
    const allowed = askPermission();
    try {
      const res = await api<{ code: string; id: number }>('/api/catering', {
        method: 'POST',
        body: {
          ...form,
          people: parseInt(form.people, 10) || 0,
          package_id: typeof selected === 'number' ? selected : null,
        },
      });
      const { notes, payment, people, event_date, event_time, ...customer } = form;
      void notes; void payment; void people; void event_date; void event_time;
      localStorage.setItem('rome_customer', JSON.stringify(customer));
      localStorage.setItem('rome_last_catering', res.code);
      if ((await allowed) === 'granted') {
        systemNotify({
          title: `Catering #${res.id} received`,
          body: pkg
            ? `${pkg.name} · ${form.people} people · ${form.event_date}. We’ll call to confirm.`
            : `Custom request · ${form.people} people · ${form.event_date}. We’ll call to confirm.`,
          url: '/catering',
          tag: `catering-${res.code}`,
          renotify: true,
        });
      }
      setDone(res);
      window.scrollTo({ top: 0 });
    } catch (err) {
      toast((err as Error).message, true);
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-paper">
        <TopBar phone={settings.phone} />
        <div className="mx-auto max-w-[440px] px-5 pb-16 pt-10 text-center">
          <div className="mx-auto grid size-[72px] place-items-center rounded-full bg-green text-white shadow-[0_16px_40px_-16px_rgba(31,74,46,.6)]">
            <Check className="size-8" />
          </div>
          <p className="mt-8 font-script text-[36px] leading-none text-green">Received</p>
          <h1 className="mt-2 text-[34px] font-bold tracking-[-.03em]">We’ll call you</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-2">
            Request <span className="font-semibold text-ink">#{done.id}</span>
            {pkg ? ` · ${pkg.name}` : ''} is with the kitchen. Nothing is cooked until we confirm together.
          </p>
          <div className="mt-6 rounded-[20px] border border-line-soft bg-card px-4 py-3.5 text-left text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted">Reference</span>
              <span className="font-semibold tabular-nums">{done.code}</span>
            </div>
            {pkg && (
              <div className="mt-2 flex justify-between gap-3 border-t border-line-soft pt-2">
                <span className="text-muted">Estimate</span>
                <span className="font-semibold tabular-nums">{br(pkg.price)}</span>
              </div>
            )}
          </div>
          <NotifyPrompt />
          <div className="mt-8 flex flex-col gap-2.5">
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className="btn btn-green h-14 rounded-full text-base">
                <Phone className="size-4" /> Call the restaurant
              </a>
            )}
            <Link href="/" className="btn btn-line h-14 rounded-full text-base">
              Back home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper">
      <Hero settings={settings} plate={plate} count={packages.length} />

      {step === 'browse' ? (
        <Browse packages={packages} settings={settings} onChoose={choose} />
      ) : (
        <Details
          pkg={pkg}
          custom={selected === 'custom'}
          form={form}
          field={field}
          setForm={setForm}
          sending={sending}
          settings={settings}
          onBack={() => {
            setStep('browse');
            requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
          }}
          onSubmit={submit}
        />
      )}
    </div>
  );
}

function TopBar({ phone }: { phone?: string }) {
  return (
    <div className="mx-auto max-w-[1320px] md:px-3 md:pt-3 lg:px-8">
      <header className="relative overflow-hidden rounded-b-[28px] bg-ink text-paper md:rounded-[28px]">
        <div className="relative flex items-center justify-between px-4 py-3.5 md:px-8">
          <Link href="/" aria-label="Home" className="grid size-11 place-items-center rounded-full bg-paper/10">
            <Back className="size-5" />
          </Link>
          <Link href="/" className="inline-flex items-baseline text-[22px] font-bold tracking-[-.04em]">
            Rome<span className="-ml-0.5 font-script text-[26px] font-normal tracking-normal text-mustard">cafe</span>
          </Link>
          {phone ? (
            <a href={`tel:${phone}`} aria-label="Call" className="grid size-11 place-items-center rounded-full bg-paper/10">
              <Phone className="size-5" />
            </a>
          ) : (
            <span className="size-11" />
          )}
        </div>
      </header>
    </div>
  );
}

function Hero({
  settings: s,
  plate,
  count,
}: {
  settings: ShopSettings;
  plate?: string;
  count: number;
}) {
  const chip =
    'inline-flex items-center gap-2 rounded-full border border-paper/15 bg-paper/[.07] px-3 py-1.5 text-[12px] backdrop-blur sm:text-[13px]';

  return (
    <div className="mx-auto max-w-[1320px] md:px-3 md:pt-3 lg:px-8">
      <header className="relative overflow-hidden rounded-b-[32px] bg-ink text-paper md:rounded-[32px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/kitchen.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-ink/35" />

        {plate && (
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 bottom-[-20px] size-[140px] opacity-90 sm:-right-10 sm:bottom-6 sm:size-[180px] md:right-8 md:top-1/2 md:size-[240px] md:-translate-y-1/2 md:opacity-100"
          >
            <div className="absolute inset-[-12px] rounded-full border border-dashed border-paper/20" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumb(plate, 320)}
              alt=""
              className="size-full animate-spin-slow rounded-full object-cover shadow-[0_24px_50px_-18px_rgba(0,0,0,.75)] ring-[5px] ring-paper/90"
            />
          </div>
        )}

        <div className="relative px-5 pb-9 pt-4 sm:px-8 md:px-10 md:pb-12 md:pt-7">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              aria-label="Home"
              className="grid size-11 place-items-center rounded-full bg-paper/10 backdrop-blur transition hover:bg-paper/20"
            >
              <Back className="size-5" />
            </Link>
            <Link href="/" className="inline-flex items-baseline text-[22px] font-bold tracking-[-.04em] sm:text-[24px]">
              Rome<span className="-ml-0.5 font-script text-[26px] font-normal tracking-normal text-mustard sm:text-[28px]">cafe</span>
            </Link>
            {s.phone ? (
              <a
                href={`tel:${s.phone}`}
                aria-label="Call"
                className="grid size-11 place-items-center rounded-full bg-paper/10 backdrop-blur transition hover:bg-paper/20"
              >
                <Phone className="size-5" />
              </a>
            ) : (
              <span className="size-11" />
            )}
          </div>

          <div className="mt-9 max-w-[22rem] sm:mt-12 sm:max-w-md md:mt-14">
            <p className="font-script text-[30px] leading-none text-mustard sm:text-[36px]">Agelgel</p>
            <h1 className="mt-1 text-[42px] font-bold leading-[.96] tracking-[-.045em] sm:text-[56px] md:text-[72px]">
              Catering<span className="text-mustard">.</span>
            </h1>
            <p className="mt-3 max-w-[280px] text-[14px] leading-relaxed text-paper/70 sm:max-w-sm sm:text-[15px]">
              Trays for birthdays, meetings and family days. Pick a package — we confirm by phone before cooking.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className={chip}>
                <Tray className="size-3.5" /> {count || 'Custom'} trays
              </span>
              <span className={chip}>Phone confirm</span>
              <span className={`${chip} max-[380px]:!hidden`}>Pay on the day</span>
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}

function Browse({
  packages,
  settings,
  onChoose,
}: {
  packages: CateringPackage[];
  settings: ShopSettings;
  onChoose: (id: number | 'custom') => void;
}) {
  const [filter, setFilter] = useState<'all' | CateringCategory>('all');

  const sections = useMemo(() => {
    return CATERING_CATEGORIES.map((cat) => ({
      cat,
      items: packages.filter((p) => p.category === cat),
    })).filter((s) => s.items.length > 0);
  }, [packages]);

  const shown = filter === 'all' ? sections : sections.filter((s) => s.cat === filter);

  return (
    <div className="mx-auto max-w-[960px] px-4 pb-16 pt-7 sm:px-6 md:px-8 md:pt-10">
      <section className="mb-7 grid grid-cols-3 gap-2 sm:mb-9 sm:gap-4">
        {[
          ['01', 'Choose', 'A tray or custom'],
          ['02', 'Tell us', 'Date & people'],
          ['03', 'We call', 'Confirm & cook'],
        ].map(([n, title, sub]) => (
          <div
            key={n}
            className="rounded-[18px] border border-line-soft bg-card px-3 py-3.5 text-center sm:px-4 sm:py-4 sm:text-left"
          >
            <p className="text-[11px] font-semibold tabular-nums tracking-[.14em] text-mustard">{n}</p>
            <p className="mt-1 text-[14px] font-bold tracking-[-.02em] sm:text-[15px]">{title}</p>
            <p className="mt-0.5 hidden text-[12px] leading-snug text-muted sm:block">{sub}</p>
          </div>
        ))}
      </section>

      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="font-script text-[26px] leading-none text-green sm:text-[30px]">Packages</p>
          <h2 className="mt-1 text-[22px] font-bold tracking-[-.03em] sm:text-[26px]">Pick a tray</h2>
        </div>
        <span className="pb-1 text-[12px] text-muted sm:text-[13px]">{packages.length} options</span>
      </div>

      {packages.length > 0 && (
        <nav className="no-scrollbar sticky top-0 z-10 -mx-4 mb-5 flex gap-2 overflow-x-auto bg-paper/90 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:px-0 sm:py-0 sm:pb-1">
          <Chip on={filter === 'all'} onClick={() => setFilter('all')} label="All" />
          {CATERING_CATEGORIES.map((cat) => {
            const n = packages.filter((p) => p.category === cat).length;
            if (!n) return null;
            const label = CATERING_CATEGORY_LABELS[cat];
            return (
              <Chip
                key={cat}
                on={filter === cat}
                onClick={() => setFilter(cat)}
                label={label.en}
                am={label.am}
              />
            );
          })}
        </nav>
      )}

      {packages.length === 0 ? (
        <p className="mb-4 rounded-[22px] border border-dashed border-line bg-card px-5 py-10 text-center text-muted">
          No packages listed yet — send a custom request.
        </p>
      ) : shown.length === 0 ? (
        <p className="mb-4 rounded-[22px] border border-line bg-card px-5 py-10 text-center text-muted">
          Nothing in this category yet.
        </p>
      ) : (
        shown.map(({ cat, items }) => (
          <section key={cat} className="mb-8">
            {filter === 'all' && (
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h3 className="text-[18px] font-bold tracking-[-.02em]">
                  {CATERING_CATEGORY_LABELS[cat].en}
                  <span className="ml-2 font-ethiopic text-[14px] font-normal text-muted">
                    {CATERING_CATEGORY_LABELS[cat].am}
                  </span>
                </h3>
                <span className="text-[12px] text-muted">{items.length}</span>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              {items.map((p, i) => (
                <Reveal key={p.id} delay={(i % 2) * 70}>
                  <PackageCard pkg={p} onSelect={() => onChoose(p.id)} />
                </Reveal>
              ))}
            </div>
          </section>
        ))
      )}

      <button
        type="button"
        onClick={() => onChoose('custom')}
        className="group mt-1 flex w-full items-center gap-4 rounded-[22px] border border-dashed border-line bg-card p-4 text-left transition hover:border-ink/25 sm:p-5"
      >
        <span className="grid size-14 shrink-0 place-items-center rounded-[16px] bg-paper-2 text-green sm:size-16">
          <Tray className="size-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold tracking-[-.02em] sm:text-[18px]">Custom request</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-ink-2 sm:text-[14px]">
            Fasting, non-fasting or a mix — tell us what you need.
          </span>
        </span>
        <Chevron className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-ink" />
      </button>

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-6 text-[13px] text-muted">
        <p>Rome Cafe &amp; Restaurant · Catering</p>
        {settings.phone && (
          <a href={`tel:${settings.phone}`} className="font-medium text-ink-2 underline-offset-4 hover:underline">
            Call {settings.phone}
          </a>
        )}
      </footer>
    </div>
  );
}

function Chip({
  on,
  onClick,
  label,
  am,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  am?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
        on ? 'bg-ink text-paper' : 'border border-line bg-card text-ink-2'
      }`}
    >
      {label}
      {am && <span className={`ml-1.5 font-ethiopic text-[12px] ${on ? 'text-paper/70' : 'text-muted'}`}>{am}</span>}
    </button>
  );
}

function PackageCard({ pkg: p, onSelect }: { pkg: CateringPackage; onSelect: () => void }) {
  const cat = CATERING_CATEGORY_LABELS[p.category];
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-full gap-3.5 overflow-hidden rounded-[22px] border border-line-soft bg-card p-2.5 text-left transition duration-300 hover:border-line hover:shadow-[0_18px_40px_-24px_rgba(29,27,23,.35)] active:scale-[.99] sm:flex-col sm:gap-0 sm:p-0 sm:hover:-translate-y-0.5"
    >
      <div className="relative size-[100px] shrink-0 overflow-hidden rounded-[16px] sm:aspect-[16/10] sm:size-auto sm:w-full sm:rounded-b-none sm:rounded-t-[21px]">
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb(p.image, 460)}
            alt=""
            loading="lazy"
            className="size-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid size-full place-items-center bg-paper-2 text-muted">
            <Tray className="size-7" />
          </div>
        )}
        <span
          className={`absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[11px] ${
            p.category === 'fasting' ? 'bg-green-soft text-green' : 'bg-card/92 text-ink'
          }`}
        >
          {cat.en}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center py-1 pr-1 sm:p-5">
        <h3 className="text-[15px] font-bold leading-snug tracking-[-.015em] transition-colors group-hover:text-green sm:text-[17px]">
          {p.name}
        </h3>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted sm:text-[13px]">
          {p.name_am && <span className="font-ethiopic">{p.name_am}</span>}
          <span>~{p.serves} people</span>
        </p>
        {p.description && (
          <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-ink-2 sm:text-[13px]">{p.description}</p>
        )}
        <div className="mt-2 flex items-center justify-between gap-2 sm:mt-4">
          <span className="text-[15px] font-bold tabular-nums tracking-[-.01em] sm:text-[16px]">
            {p.price.toLocaleString('en-US')}
            <small className="ml-0.5 text-[11px] font-medium text-muted">Br</small>
          </span>
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-green">
            Select <Chevron className="size-3.5" />
          </span>
        </div>
      </div>
    </button>
  );
}

function NotifyPrompt() {
  const [perm, setPerm] = useState<Permission>('unsupported');
  useEffect(() => setPerm(permission()), []);
  if (perm === 'unsupported' || perm === 'denied') return null;
  if (perm === 'granted') {
    return (
      <p className="mt-5 flex items-center justify-center gap-2 text-sm text-green">
        <Bell className="size-4" /> Notifications on — we’ll ping this phone when useful.
      </p>
    );
  }
  return (
    <button
      type="button"
      onClick={async () => setPerm(await askPermission())}
      className="mt-5 flex w-full items-center gap-3 rounded-[12px] border border-line bg-card px-4 py-3.5 text-left"
    >
      <Bell className="size-5 shrink-0 text-green" />
      <span className="flex-1">
        <span className="block font-medium">Notify me</span>
        <span className="block text-sm text-muted">Get a message when the kitchen confirms your tray.</span>
      </span>
      <span className="text-sm font-semibold text-green">Turn on</span>
    </button>
  );
}

function Details({
  pkg,
  custom,
  form,
  field,
  setForm,
  sending,
  settings,
  onBack,
  onSubmit,
}: {
  pkg: CateringPackage | null;
  custom: boolean;
  form: Form;
  field: (k: keyof Form) => {
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  };
  setForm: React.Dispatch<React.SetStateAction<Form>>;
  sending: boolean;
  settings: ShopSettings;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div className="mx-auto max-w-[560px] px-4 pb-28 pt-5 sm:px-6 md:pb-16 md:pt-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 transition hover:text-ink"
      >
        <Back className="size-4" /> All packages
      </button>

      <div className="mb-6 overflow-hidden rounded-[22px] border border-line-soft bg-card">
        {pkg ? (
          <div className="flex gap-3.5 p-3">
            {pkg.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumb(pkg.image, 120)} alt="" className="size-[72px] shrink-0 rounded-[14px] object-cover" />
            ) : (
              <div className="grid size-[72px] shrink-0 place-items-center rounded-[14px] bg-paper-2 text-muted">
                <Tray className="size-5" />
              </div>
            )}
            <div className="min-w-0 flex-1 self-center">
              <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-muted">Selected</p>
              <p className="mt-0.5 truncate text-[16px] font-bold tracking-[-.02em]">{pkg.name}</p>
              <p className="text-sm text-muted">
                ~{pkg.serves} people · {br(pkg.price)}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex gap-3.5 p-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-paper-2 text-green">
              <Tray className="size-5" />
            </span>
            <div className="self-center">
              <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-muted">Selected</p>
              <p className="mt-0.5 text-[16px] font-bold tracking-[-.02em]">Custom request</p>
              <p className="text-sm text-muted">Describe the tray in your notes</p>
            </div>
          </div>
        )}
      </div>

      <p className="font-script text-[28px] leading-none text-green">Event details</p>
      <h2 className="mt-1 text-[24px] font-bold tracking-[-.03em]">Who, where, when</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
        We use this to call you back. Final price is confirmed on that call.
      </p>

      <form onSubmit={onSubmit} className="mt-6">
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
        <Field label="Event area">
          <input className="input" placeholder="e.g. Bole, near Edna Mall" required {...field('area')} />
        </Field>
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
        <Field label="Note for the kitchen" optional={!custom}>
          <textarea
            className="input min-h-[96px] resize-y"
            rows={3}
            required={custom}
            placeholder={
              custom
                ? 'What should be on the tray? Fasting / non-fasting, allergies…'
                : 'Fasting options, spicy level, delivery vs pickup…'
            }
            {...field('notes')}
          />
        </Field>

        <h3 className="mb-3 mt-7 font-serif text-[20px] font-medium">Pay on the day</h3>
        <div className="grid gap-2" role="radiogroup">
          {(
            [
              ['cash', 'Cash'],
              ['telebirr', 'telebirr'],
            ] as const
          ).map(([v, label]) => (
            <label
              key={v}
              className={`flex cursor-pointer items-center gap-3 rounded-[12px] border bg-card p-3.5 font-medium ${
                form.payment === v ? 'border-ink' : 'border-line'
              }`}
            >
              <input
                type="radio"
                name="payment"
                value={v}
                checked={form.payment === v}
                onChange={() => setForm((f) => ({ ...f, payment: v }))}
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

        {pkg && (
          <div className="mt-6 flex items-baseline justify-between border-t border-line pt-4">
            <span className="text-ink-2">Estimate</span>
            <span className="text-[20px] font-bold tabular-nums tracking-[-.02em]">{br(pkg.price)}</span>
          </div>
        )}

        <div className="pb-safe sticky bottom-0 z-20 -mx-4 mt-5 border-t border-line/60 bg-paper/95 px-4 pt-3 backdrop-blur-md md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:pt-6 md:backdrop-blur-none">
          <button type="submit" disabled={sending} className="btn btn-green h-[54px] w-full rounded-[14px] text-base">
            {sending ? 'Sending…' : pkg ? `Request · ${br(pkg.price)}` : 'Send custom request'}
          </button>
          {settings.phone && (
            <p className="mt-2.5 hidden text-center text-sm text-muted md:block">
              Or call{' '}
              <a href={`tel:${settings.phone}`} className="font-semibold text-ink underline-offset-2 hover:underline">
                {settings.phone}
              </a>
            </p>
          )}
        </div>
      </form>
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
