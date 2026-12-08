'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useCart } from '@/components/cart';
import { Back, Check, Chevron, Phone, Tray } from '@/components/icons';
import { useToast } from '@/components/toast';
import { Reveal } from './decor';
import { CartBar } from './menu-view';
import { Stepper } from './stepper';
import { thumb } from '@/lib/format';
import {
  CATERING_CATEGORIES,
  CATERING_CATEGORY_LABELS,
  type CateringCategory,
  type CateringPackage,
  type Category,
  type ShopSettings,
} from '@/lib/types';

export function CateringView({
  packages,
  settings,
}: {
  packages: CateringPackage[];
  settings: ShopSettings;
}) {
  const { packageQty, setPackage, totalCount } = useCart();
  const toast = useToast();
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | CateringCategory>('all');
  const plate = packages.find((p) => p.image)?.image;

  const sections = useMemo(
    () =>
      CATERING_CATEGORIES.map((cat) => ({
        cat,
        items: packages.filter((p) => p.category === cat),
      })).filter((s) => s.items.length > 0),
    [packages]
  );
  const shown = filter === 'all' ? sections : sections.filter((s) => s.cat === filter);

  function add(pkg: CateringPackage) {
    const next = packageQty(pkg.id) + 1;
    setPackage(pkg.id, next);
    toast(`${pkg.name} added`);
  }

  return (
    <div className="min-h-screen bg-paper pb-28">
      <Hero settings={settings} plate={plate} count={packages.length} cartCount={totalCount} />

      <div className="mx-auto max-w-[960px] px-4 pt-7 sm:px-6 md:px-8 md:pt-10">
        <section className="mb-7 grid grid-cols-3 gap-2 sm:gap-4">
          {[
            ['01', 'Pick tray', 'Fasting or feast'],
            ['02', 'Add to order', 'Same cart as menu'],
            ['03', 'Checkout', 'We confirm by phone'],
          ].map(([n, title, sub]) => (
            <div key={n} className="rounded-[18px] border border-line-soft bg-card px-3 py-3.5 text-center sm:px-4 sm:text-left">
              <p className="text-[11px] font-semibold tabular-nums tracking-[.14em] text-mustard">{n}</p>
              <p className="mt-1 text-[14px] font-bold tracking-[-.02em]">{title}</p>
              <p className="mt-0.5 hidden text-[12px] text-muted sm:block">{sub}</p>
            </div>
          ))}
        </section>

        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="font-script text-[26px] leading-none text-green sm:text-[30px]">Agelgel</p>
            <h2 className="mt-1 text-[22px] font-bold tracking-[-.03em] sm:text-[26px]">Choose a tray</h2>
          </div>
          <Link href="/menu" className="pb-1 text-[13px] font-semibold text-green">
            Full menu
          </Link>
        </div>

        {packages.length > 0 && (
          <nav className="no-scrollbar sticky top-0 z-10 -mx-4 mb-5 flex gap-2 overflow-x-auto bg-paper/90 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:py-0">
            <Chip on={filter === 'all'} onClick={() => setFilter('all')} label="All" />
            {CATERING_CATEGORIES.map((cat) => {
              const n = packages.filter((p) => p.category === cat).length;
              if (!n) return null;
              return (
                <Chip
                  key={cat}
                  on={filter === cat}
                  onClick={() => setFilter(cat)}
                  label={CATERING_CATEGORY_LABELS[cat].en}
                  am={CATERING_CATEGORY_LABELS[cat].am}
                />
              );
            })}
          </nav>
        )}

        {packages.length === 0 ? (
          <p className="rounded-[22px] border border-dashed border-line bg-card px-5 py-10 text-center text-muted">
            Agelgel trays coming soon — call us or browse the daily menu.
          </p>
        ) : (
          shown.map(({ cat, items }) => (
            <section key={cat} className="mb-8">
              {filter === 'all' && (
                <h3 className="mb-3 text-[18px] font-bold tracking-[-.02em]">
                  {CATERING_CATEGORY_LABELS[cat].en}
                  <span className="ml-2 font-ethiopic text-[14px] font-normal text-muted">
                    {CATERING_CATEGORY_LABELS[cat].am}
                  </span>
                </h3>
              )}
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                {items.map((p, i) => {
                  const q = packageQty(p.id);
                  return (
                    <Reveal key={p.id} delay={(i % 2) * 60}>
                      <article className="flex gap-3.5 overflow-hidden rounded-[22px] border border-line-soft bg-card p-2.5 sm:flex-col sm:gap-0 sm:p-0">
                        <div className="relative size-[100px] shrink-0 overflow-hidden rounded-[16px] sm:aspect-[16/10] sm:size-auto sm:w-full sm:rounded-b-none sm:rounded-t-[21px]">
                          {p.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={thumb(p.image, 460)} alt="" loading="lazy" className="size-full object-cover" />
                          ) : (
                            <div className="grid size-full place-items-center bg-paper-2 text-muted">
                              <Tray className="size-7" />
                            </div>
                          )}
                          <span
                            className={`absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur sm:left-3 sm:top-3 sm:text-[11px] ${
                              p.category === 'fasting' ? 'bg-green-soft text-green' : 'bg-card/92 text-ink'
                            }`}
                          >
                            {CATERING_CATEGORY_LABELS[p.category].en}
                          </span>
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-center py-1 pr-1 sm:p-5">
                          <h3 className="text-[15px] font-bold tracking-[-.015em] sm:text-[17px]">{p.name}</h3>
                          <p className="mt-0.5 text-[12px] text-muted sm:text-[13px]">
                            {p.name_am && <span className="font-ethiopic">{p.name_am} · </span>}~{p.serves} people
                          </p>
                          {p.description && (
                            <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-ink-2 sm:text-[13px]">
                              {p.description}
                            </p>
                          )}
                          <div className="mt-2 flex items-center justify-between gap-2 sm:mt-4">
                            <span className="text-[15px] font-bold tabular-nums sm:text-[16px]">
                              {p.price.toLocaleString('en-US')}
                              <small className="ml-0.5 text-[11px] font-medium text-muted">Br</small>
                            </span>
                            {settings.is_open ? (
                              q > 0 ? (
                                <Stepper qty={q} onChange={(n) => setPackage(p.id, n)} label={p.name} />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => add(p)}
                                  className="btn btn-ink btn-sm active:scale-95"
                                >
                                  Add
                                </button>
                              )
                            ) : (
                              <span className="text-[12px] font-semibold text-red">Closed</span>
                            )}
                          </div>
                        </div>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            </section>
          ))
        )}

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              if (!totalCount) return toast('Add a tray first.', true);
              router.push('/checkout');
            }}
            className="btn btn-green h-14 flex-1 rounded-full text-base active:scale-[.98]"
          >
            {totalCount ? `Checkout · ${totalCount} in order` : 'Add a tray to continue'}
          </button>
          <Link href="/menu" className="btn btn-line h-14 flex-1 rounded-full text-base">
            Also browse menu
          </Link>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pb-8 pt-6 text-[13px] text-muted">
          <p>Agelgel trays go through the same kitchen order board.</p>
          {settings.phone && (
            <a href={`tel:${settings.phone}`} className="font-medium text-ink-2 underline-offset-4 hover:underline">
              Call {settings.phone}
            </a>
          )}
        </footer>
      </div>

      <CartBar
        categories={[] as Category[]}
        packages={packages}
        open={settings.is_open}
        className="lg:hidden"
      />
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
      className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition active:scale-95 ${
        on ? 'bg-ink text-paper' : 'border border-line bg-card text-ink-2'
      }`}
    >
      {label}
      {am && <span className={`ml-1.5 font-ethiopic text-[12px] ${on ? 'text-paper/70' : 'text-muted'}`}>{am}</span>}
    </button>
  );
}

function Hero({
  settings: s,
  plate,
  count,
  cartCount,
}: {
  settings: ShopSettings;
  plate?: string;
  count: number;
  cartCount: number;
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
            className="pointer-events-none absolute -right-16 bottom-[-20px] size-[140px] opacity-90 sm:-right-10 sm:bottom-6 sm:size-[180px] md:right-8 md:top-1/2 md:size-[240px] md:-translate-y-1/2"
          >
            <div className="absolute inset-[-12px] rounded-full border border-dashed border-paper/20" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumb(plate, 320)}
              alt=""
              className="size-full animate-spin-slow rounded-full object-cover ring-[5px] ring-paper/90"
            />
          </div>
        )}
        <div className="relative px-5 pb-9 pt-4 sm:px-8 md:px-10 md:pb-12 md:pt-7">
          <div className="flex items-center justify-between">
            <Link href="/" aria-label="Home" className="grid size-11 place-items-center rounded-full bg-paper/10 active:scale-95">
              <Back className="size-5" />
            </Link>
            <Link href="/" className="inline-flex items-baseline text-[22px] font-bold tracking-[-.04em] sm:text-[24px]">
              Rome<span className="-ml-0.5 font-script text-[26px] font-normal tracking-normal text-mustard sm:text-[28px]">cafe</span>
            </Link>
            <Link
              href={cartCount ? '/checkout' : '/menu'}
              className="relative grid size-11 place-items-center rounded-full bg-paper/10 active:scale-95"
              aria-label="Order"
            >
              <Check className="size-5" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-mustard px-1 text-[11px] font-bold text-ink">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
          <div className="mt-9 max-w-[22rem] sm:mt-12 sm:max-w-md">
            <p className="font-script text-[30px] leading-none text-mustard sm:text-[36px]">For gatherings</p>
            <h1 className="mt-1 text-[42px] font-bold leading-[.96] tracking-[-.045em] sm:text-[56px] md:text-[72px]">
              Agelgel<span className="text-mustard">.</span>
            </h1>
            <p className="mt-3 max-w-[280px] text-[14px] leading-relaxed text-paper/70 sm:text-[15px]">
              Add a tray to your order — same checkout as the daily menu. Kitchen confirms by phone.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className={chip}>
                <Tray className="size-3.5" /> {count} trays
              </span>
              <span className={chip}>Goes to Orders</span>
              {s.phone && (
                <a href={`tel:${s.phone}`} className={`${chip} active:scale-95`}>
                  <Phone className="size-3.5" /> Call
                </a>
              )}
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}
