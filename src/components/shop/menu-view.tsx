'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCart } from '@/components/cart';
import { Back, Bag, Close, Plus, Scooter, Search } from '@/components/icons';
import { Reveal } from './decor';
import { ItemSheet } from './item-sheet';
import { Stepper } from './stepper';
import { api, br, thumb } from '@/lib/format';
import type { CateringPackage, Category, Item, PublicOrder, ShopSettings } from '@/lib/types';

const pad = (n: number) => String(n).padStart(2, '0');
const isFasting = (i: Item) => /fasting|shiro|beyaynet|vegetable|lentil|misir/i.test(i.name);

export function MenuView({
  categories,
  settings,
  packages = [],
}: {
  categories: Category[];
  settings: ShopSettings;
  packages?: CateringPackage[];
}) {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState(categories[0]?.id);
  const [opened, setOpened] = useState<Item | null>(null);
  const chipsRef = useRef<HTMLElement>(null);

  const all = useMemo(() => categories.flatMap((c) => c.items), [categories]);
  const popular = useMemo(() => all.filter((i) => i.featured && i.image && i.available), [all]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories
      .map((c) => ({ ...c, items: c.items.filter((i) => i.name.toLowerCase().includes(q) || i.name_am.includes(q)) }))
      .filter((c) => c.items.length);
  }, [categories, query]);

  // Arriving from the landing page with /menu#cat-3 → jump to that section.
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
  }, []);

  // Highlight whichever section is near the top of the screen.
  useEffect(() => {
    if (query) return;
    const io = new IntersectionObserver((entries) => {
      const hit = entries.find((e) => e.isIntersecting);
      if (hit) setActiveCat(Number((hit.target as HTMLElement).dataset.section));
    }, { rootMargin: '-150px 0px -60% 0px' });
    document.querySelectorAll('[data-section]').forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [query]);

  // Keep the active chip in view on phones.
  useEffect(() => {
    const nav = chipsRef.current;
    const chip = nav?.querySelector<HTMLElement>(`[data-cat="${activeCat}"]`);
    if (nav && chip) nav.scrollTo({ left: chip.offsetLeft - nav.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' });
  }, [activeCat]);

  const jump = (id: number) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(`cat-${id}`)?.scrollIntoView({ behavior: 'smooth' });
  };

  const searchBox = (
    <label className="flex h-12 items-center gap-2.5 rounded-full border border-line bg-card pl-4 pr-1.5 text-muted transition focus-within:border-ink-2 focus-within:shadow-[0_0_0_4px_rgba(29,27,23,.06)]">
      <Search className="size-[18px] shrink-0" />
      <input
        type="search" value={query} onChange={(e) => setQuery(e.target.value)}
        placeholder="Search tibs, pizza, juice…" autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted"
      />
      {query && (
        <button onClick={() => setQuery('')} aria-label="Clear search" className="grid size-9 shrink-0 place-items-center rounded-full bg-paper-2 text-ink">
          <Close className="size-4" />
        </button>
      )}
    </label>
  );

  return (
    <div className="min-h-screen">
      <Hero settings={settings} dishes={all.length} sections={categories.length} plate={popular[0]?.image || all.find((i) => i.image)?.image} />

      <div className="mx-auto max-w-[1320px] lg:grid lg:grid-cols-[230px_minmax(0,1fr)_360px] lg:gap-10 lg:px-8 xl:gap-14">
        {/* desktop: category sidebar */}
        <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start lg:pt-10">
          {searchBox}
          <p className="mb-3 mt-8 px-3 text-[12px] font-semibold uppercase tracking-[.18em] text-muted">Categories</p>
          <nav className="no-scrollbar max-h-[calc(100vh-170px)] space-y-0.5 overflow-y-auto pb-6">
            {categories.map((c, n) => {
              const on = !query && activeCat === c.id;
              return (
                <a key={c.id} href={`#cat-${c.id}`} onClick={jump(c.id)}
                  className={`group flex items-center gap-3 rounded-full px-3 py-2.5 text-[15px] transition ${
                    on ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-card hover:text-ink'}`}>
                  <span className={`w-5 text-[11px] font-semibold tabular-nums ${on ? 'text-mustard' : 'text-muted'}`}>{pad(n + 1)}</span>
                  <span className="flex-1 truncate font-medium">{c.name}</span>
                  <span className={`text-xs tabular-nums ${on ? 'text-paper/60' : 'text-muted'}`}>{c.items.length}</span>
                </a>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0">
          <ActiveOrder />

          {/* phones & tablets: sticky search + category chips */}
          <div className="sticky top-0 z-10 border-b border-line/70 bg-paper/90 pb-3 pt-3 backdrop-blur-md lg:hidden">
            <div className="px-4 md:px-6">{searchBox}</div>
            {!query && (
              <nav ref={chipsRef} className="no-scrollbar relative mt-3 flex gap-2 overflow-x-auto px-4 md:px-6">
                {categories.map((c) => (
                  <a key={c.id} href={`#cat-${c.id}`} data-cat={c.id} onClick={jump(c.id)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                      activeCat === c.id ? 'bg-ink text-paper' : 'border border-line bg-card text-ink-2'}`}>
                    {c.name}
                  </a>
                ))}
              </nav>
            )}
          </div>

          <main className="px-4 md:px-6 lg:px-0 lg:pt-4">
            {!query && popular.length > 0 && <Popular items={popular} open={settings.is_open} onOpen={setOpened} />}

            {query && (
              <p className="pt-6 text-sm text-muted">
                {shown.reduce((s, c) => s + c.items.length, 0)} result{shown.reduce((s, c) => s + c.items.length, 0) === 1 ? '' : 's'} for “{query}”
              </p>
            )}
            {shown.length === 0 && (
              <div className="py-16 text-center">
                <p className="text-xl font-bold tracking-[-.02em]">Nothing called “{query}”</p>
                <p className="mt-1 text-muted">Try another word — or the Amharic name.</p>
                <button onClick={() => setQuery('')} className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper">Show everything</button>
              </div>
            )}

            {shown.map((c) => {
              const withPhoto = c.items.filter((i) => i.image);
              const plain = c.items.filter((i) => !i.image);
              const n = categories.findIndex((x) => x.id === c.id);
              return (
                <section key={c.id} id={`cat-${c.id}`} data-section={c.id} className="scroll-mt-[150px] pt-10 lg:scroll-mt-6 lg:pt-12">
                  <div className="relative mb-5 flex items-end justify-between gap-4">
                    {c.name_am && (
                      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 bottom-0 select-none overflow-hidden md:-top-9">
                        <span className="absolute right-20 top-0 whitespace-nowrap font-ethiopic text-[60px] font-semibold leading-none text-ink/[.045] md:right-28 md:text-[84px]">
                          {c.name_am}
                        </span>
                      </div>
                    )}
                    <div className="relative">
                      <p className="flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[.18em] text-muted">
                        <span className="tabular-nums text-mustard">{pad(n + 1)}</span>
                        {c.name_am && <span className="font-ethiopic normal-case tracking-normal">{c.name_am}</span>}
                      </p>
                      <h2 className="mt-1 text-[28px] font-bold leading-tight tracking-[-.03em] md:text-[32px]">{c.name}</h2>
                    </div>
                    <div className="relative flex items-center gap-2.5 pb-1.5">
                      {withPhoto.length > 0 && (
                        <span className="flex -space-x-2.5">
                          {withPhoto.slice(0, 3).map((i) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={i.id} src={thumb(i.image, 64)} alt="" className="size-7 rounded-full object-cover ring-2 ring-paper" />
                          ))}
                        </span>
                      )}
                      <span className="text-[13px] text-muted">{c.items.length} item{c.items.length === 1 ? '' : 's'}</span>
                    </div>
                  </div>

                  {withPhoto.length > 0 && (
                    <div className="grid gap-3 md:grid-cols-2 md:gap-4">
                      {withPhoto.map((i, k) => (
                        <Reveal key={i.id} delay={(k % 2) * 90} className="h-full">
                          <PhotoCard item={i} open={settings.is_open} onOpen={() => setOpened(i)} />
                        </Reveal>
                      ))}
                    </div>
                  )}
                  {plain.length > 0 && (
                    <Reveal className={withPhoto.length ? 'mt-3 md:mt-4' : ''}>
                      <div className="rounded-[24px] border border-line-soft bg-card px-4 md:px-6">
                        {plain.map((i) => <PlainRow key={i.id} item={i} open={settings.is_open} onOpen={() => setOpened(i)} />)}
                      </div>
                    </Reveal>
                  )}
                </section>
              );
            })}
          </main>

          <footer className="flex flex-wrap items-center justify-between gap-2 px-4 pb-32 pt-16 text-[13px] text-muted md:px-6 lg:px-0 lg:pb-16">
            <p>Prices in Ethiopian Birr · Rome Cafe &amp; Restaurant</p>
            {settings.phone && <a className="font-medium text-ink-2 underline-offset-4 hover:underline" href={`tel:${settings.phone}`}>Call {settings.phone}</a>}
          </footer>
        </div>

        {/* desktop: live order panel */}
        <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start lg:pt-10">
          <CartPanel categories={categories} packages={packages} settings={settings} />
        </aside>
      </div>

      <CartBar categories={categories} packages={packages} open={settings.is_open} className="lg:hidden" />
      {opened && <ItemSheet item={opened} open={settings.is_open} onClose={() => setOpened(null)} />}
    </div>
  );
}

/* hero ------------------------------------------------------------------- */

function Hero({ settings: s, dishes, sections, plate }: { settings: ShopSettings; dishes: number; sections: number; plate?: string }) {
  const { totalCount: count } = useCart();
  const chip = 'inline-flex items-center gap-2 rounded-full border border-paper/15 bg-paper/[.07] px-3.5 py-1.5 text-[13px] backdrop-blur';

  return (
    <div className="mx-auto max-w-[1320px] md:px-3 md:pt-3 lg:px-8">
      <header className="relative overflow-hidden rounded-b-[32px] bg-ink text-paper md:rounded-[32px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/kitchen.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/75 to-ink/30 md:bg-gradient-to-r md:from-ink md:via-ink/80 md:to-ink/20" />

        {plate && (
          <div aria-hidden className="pointer-events-none absolute -right-14 top-[86px] size-[150px] md:-right-12 md:top-1/2 md:size-[300px] md:-translate-y-1/2 lg:right-[20%] lg:top-[54%] lg:size-[270px]">
            <div className="absolute inset-[-14px] rounded-full border border-dashed border-paper/20 md:inset-[-22px]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(plate, 384)} alt="" className="size-full animate-spin-slow rounded-full object-cover shadow-[0_30px_60px_-20px_rgba(0,0,0,.8)] ring-[6px] ring-paper/90 md:ring-[10px]" />
          </div>
        )}
        <div className="relative px-5 pb-8 pt-4 md:px-10 md:pb-12 md:pt-7">
          <div className="flex items-center justify-between">
            <Link href="/" aria-label="Home" className="grid size-11 place-items-center rounded-full bg-paper/10 backdrop-blur transition hover:bg-paper/20">
              <Back className="size-5" />
            </Link>
            <Link href="/" className="inline-flex items-baseline text-[24px] font-bold tracking-[-.04em]">
              Rome<span className="-ml-0.5 font-script text-[28px] font-normal tracking-normal text-mustard">cafe</span>
            </Link>
            <Link href={count ? '/checkout' : '#'} aria-label="Your order"
              className="relative grid size-11 place-items-center rounded-full bg-paper/10 backdrop-blur transition hover:bg-paper/20 lg:invisible">
              <Bag className="size-5" />
              {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-mustard px-1 text-[11px] font-bold text-ink">{count}</span>}
            </Link>
          </div>

          <div className="mt-10 flex flex-col gap-6 md:mt-14 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-script text-[32px] leading-none text-mustard md:text-[40px]">Fresh from our kitchen</p>
              <h1 className="mt-1 text-[52px] font-bold leading-[.95] tracking-[-.045em] md:text-[84px]">
                The menu<span className="text-mustard">.</span>
              </h1>
              <div className="mt-5 flex flex-wrap gap-2">
                {s.is_open ? (
                  <span className={chip}><span className="size-2 rounded-full bg-[#6fbf7f] shadow-[0_0_0_3px_rgba(111,191,127,.25)]" />Delivering now</span>
                ) : (
                  <span className={chip}><span className="size-2 rounded-full bg-red" />{s.closed_message || 'Closed right now'}</span>
                )}
                <span className={chip}>~{s.eta_minutes} min</span>
                <span className={chip}>{br(s.delivery_fee)} delivery</span>
                <span className={`${chip} max-sm:!hidden`}>Min. {br(s.min_order)}</span>
              </div>
            </div>
            <div className="relative hidden flex-col gap-6 text-right lg:flex">
              {[[dishes, 'dishes & drinks'], [sections, 'categories']].map(([n, label]) => (
                <div key={label}>
                  <p className="text-[44px] font-bold leading-none tracking-[-.04em] tabular-nums">{n}</p>
                  <p className="mt-1 text-[13px] text-paper/60">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}

/* popular strip ---------------------------------------------------------- */

function Popular({ items, open, onOpen }: { items: Item[]; open: boolean; onOpen: (i: Item) => void }) {
  return (
    <section className="pt-8">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="font-script text-[28px] leading-none text-green">Loved here</p>
          <h2 className="mt-1 text-[24px] font-bold tracking-[-.03em]">Popular right now</h2>
        </div>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:-mx-6 md:px-6 lg:mx-0 lg:px-0">
        {items.map((i) => (
          <div key={i.id} onClick={() => onOpen(i)}
            className="group relative w-[200px] shrink-0 cursor-pointer snap-start overflow-hidden rounded-[24px] bg-ink md:w-[230px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(i.image, 240)} alt={i.name} loading="lazy"
              className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/10 to-transparent" />
            <div className="absolute right-3 top-3" onClick={(e) => e.stopPropagation()}><AddControl item={i} open={open} onImage /></div>
            <div className="absolute inset-x-0 bottom-0 p-4 text-paper">
              <p className="font-bold leading-tight">{i.name}</p>
              <p className="mt-0.5 text-sm text-mustard tabular-nums">{br(i.price)}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* items ------------------------------------------------------------------ */

/** The + button, or a stepper once the item is in the cart. */
export function AddControl({ item, open, onImage, outline }: { item: Item; open: boolean; onImage?: boolean; outline?: boolean }) {
  const { qty, set } = useCart();
  const q = qty(item.id);
  if (!item.available) {
    return onImage ? null : <span className="rounded-full bg-red-soft px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-red">Sold out</span>;
  }
  if (!open) return null;
  if (q > 0) return <Stepper qty={q} onChange={(n) => set(item.id, n)} label={item.name} light={onImage} />;
  return (
    <button onClick={(e) => { e.stopPropagation(); set(item.id, 1); }} aria-label={`Add ${item.name}`}
      className={`grid size-9 shrink-0 place-items-center rounded-full transition active:scale-90 ${
        onImage ? 'bg-card text-ink shadow-[0_2px_8px_rgba(29,27,23,.25)] hover:bg-mustard'
        : outline ? 'border-[1.5px] border-ink/70 text-ink hover:border-ink hover:bg-ink hover:text-paper'
        : 'bg-ink text-paper hover:bg-green'}`}>
      <Plus className="size-[18px]" />
    </button>
  );
}

function FastTag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-green-soft px-2 py-px text-[11px] font-semibold text-green">
      <span className="font-ethiopic">ጾም</span> Fasting
    </span>
  );
}

function Price({ item }: { item: Item }) {
  return (
    <span className={`whitespace-nowrap text-[16px] font-bold tabular-nums tracking-[-.01em] ${item.available ? '' : 'text-muted line-through'}`}>
      {item.price}<small className="ml-0.5 text-xs font-medium text-muted">Br</small>
    </span>
  );
}

/** Photo dish: a row on phones, a card with the photo on top from tablets up. */
function PhotoCard({ item, open, onOpen }: { item: Item; open: boolean; onOpen: () => void }) {
  const soldOut = !item.available;
  return (
    <article onClick={onOpen}
      className="group flex h-full cursor-pointer gap-3.5 overflow-hidden rounded-[24px] border border-line-soft bg-card p-2.5 transition duration-300 hover:border-line hover:shadow-[0_18px_40px_-24px_rgba(29,27,23,.35)] md:flex-col md:gap-0 md:p-0 md:hover:-translate-y-0.5">
      <div className="relative size-[108px] shrink-0 overflow-hidden rounded-[18px] md:aspect-[16/11] md:size-auto md:w-full md:rounded-b-none md:rounded-t-[23px] [transform:translateZ(0)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumb(item.image, 460)} alt="" loading="lazy"
          className={`size-full object-cover transition duration-700 group-hover:scale-105 ${soldOut ? 'opacity-50 grayscale' : ''}`} />
        {item.featured && !soldOut && (
          <span className="absolute left-3 top-3 hidden rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink backdrop-blur md:block">Popular</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-1 pr-1 md:p-5">
        <h3 className={`text-[16px] font-bold leading-snug tracking-[-.015em] transition-colors group-hover:text-green md:text-[18px] ${soldOut ? 'text-muted' : ''}`}>{item.name}</h3>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
          {item.name_am && <span className="font-ethiopic">{item.name_am}</span>}
          {isFasting(item) && <FastTag />}
        </p>
        {item.description && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-2">{item.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5 md:pt-4">
          <Price item={item} />
          <div onClick={(e) => e.stopPropagation()}><AddControl item={item} open={open} /></div>
        </div>
      </div>
    </article>
  );
}

/** No photo: printed-menu style with a dotted leader to the price. */
function PlainRow({ item, open, onOpen }: { item: Item; open: boolean; onOpen: () => void }) {
  return (
    <div onClick={onOpen}
      className="group grid cursor-pointer grid-cols-[1fr_auto] items-center gap-4 border-b border-dashed border-line py-4 last:border-b-0">
      <div className="min-w-0">
        <div className="flex items-baseline gap-1.5">
          <span className={`font-semibold transition-colors group-hover:text-green ${item.available ? '' : 'text-muted'}`}>{item.name}</span>
          <span className="leader" />
          <Price item={item} />
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
          {item.name_am && <span className="font-ethiopic">{item.name_am}</span>}
          {isFasting(item) && <FastTag />}
        </div>
        {item.description && <div className="mt-1 text-[13px] text-ink-2">{item.description}</div>}
      </div>
      <div className="flex min-w-9 justify-end" onClick={(e) => e.stopPropagation()}>
        <AddControl item={item} open={open} outline />
      </div>
    </div>
  );
}

/* cart ------------------------------------------------------------------- */

function useCartLines(categories: Category[], packages: CateringPackage[]) {
  const { cart, packages: pkgCart, setPackage } = useCart();
  return useMemo(() => {
    const byId = new Map<number, Item>();
    categories.forEach((c) => c.items.forEach((i) => byId.set(i.id, i)));
    const byPkg = new Map(packages.map((p) => [p.id, p]));
    const lines: { item: Item; qty: number }[] = [];
    const packageLines: { pkg: CateringPackage; qty: number }[] = [];
    let count = 0,
      total = 0;
    for (const [id, q] of Object.entries(cart)) {
      const item = byId.get(Number(id));
      if (!item?.available) continue;
      lines.push({ item, qty: q });
      count += q;
      total += q * item.price;
    }
    for (const [id, q] of Object.entries(pkgCart)) {
      const pkg = byPkg.get(Number(id));
      if (!pkg?.available) continue;
      packageLines.push({ pkg, qty: q });
      count += q;
      total += q * pkg.price;
    }
    return { lines, packageLines, count, total, setPackage };
  }, [cart, pkgCart, categories, packages, setPackage]);
}

/** Desktop side panel: the order, always in view. */
function CartPanel({
  categories,
  packages,
  settings: s,
}: {
  categories: Category[];
  packages: CateringPackage[];
  settings: ShopSettings;
}) {
  const { set, clear } = useCart();
  const { lines, packageLines, count, total, setPackage } = useCartLines(categories, packages);
  const short = Math.max(0, s.min_order - total);
  const pct = Math.min(100, (total / Math.max(1, s.min_order)) * 100);

  return (
    <div className="flex max-h-[calc(100vh-64px)] flex-col overflow-hidden rounded-[28px] border border-line-soft bg-card shadow-[0_24px_60px_-40px_rgba(29,27,23,.45)]">
      <div className="flex items-center justify-between border-b border-line-soft px-6 py-5">
        <div>
          <p className="font-script text-[24px] leading-none text-green">Your</p>
          <h2 className="text-[22px] font-bold leading-tight tracking-[-.02em]">Order</h2>
        </div>
        <div className="flex items-center gap-3">
          {count > 0 && <button onClick={clear} className="text-[13px] text-muted underline-offset-4 hover:text-red hover:underline">Clear</button>}
          <span key={count} className="grid h-7 min-w-7 animate-bump place-items-center rounded-full bg-ink px-2 text-[13px] font-semibold tabular-nums text-paper">{count}</span>
        </div>
      </div>
      <div className="flex items-center gap-3 bg-paper-2/60 px-6 py-3 text-[13px] text-ink-2">
        <Scooter className="size-5 shrink-0 text-green" />
        {s.is_open ? <span>Delivered hot in about <b className="font-semibold text-ink">{s.eta_minutes} min</b></span> : <span>{s.closed_message || 'Closed right now'}</span>}
      </div>

      {lines.length === 0 && packageLines.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="mx-auto grid size-20 place-items-center rounded-full border-[10px] border-paper-2 bg-mustard-soft">
            <Bag className="size-6 text-ink-2" />
          </div>
          <p className="mt-5 font-bold">Your plate is empty</p>
          <p className="mx-auto mt-1 max-w-[220px] text-sm text-muted">Tap + on anything you like and it lands here.</p>
        </div>
      ) : (
        <>
          <ul className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {packageLines.map(({ pkg, qty }) => (
              <li key={`p-${pkg.id}`} className="flex animate-rise items-center gap-3">
                {pkg.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb(pkg.image, 64)} alt="" className="size-12 shrink-0 rounded-[14px] object-cover" />
                ) : (
                  <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-green text-sm text-paper">A</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">{pkg.name}</p>
                  <p className="text-[13px] tabular-nums text-muted">{br(pkg.price * qty)}</p>
                </div>
                <Stepper qty={qty} onChange={(n) => setPackage(pkg.id, n)} label={pkg.name} light />
              </li>
            ))}
            {lines.map(({ item, qty }) => (
              <li key={item.id} className="flex animate-rise items-center gap-3">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb(item.image, 64)} alt="" className="size-12 shrink-0 rounded-[14px] object-cover" />
                ) : (
                  <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-green font-ethiopic text-sm text-paper">{item.name_am?.slice(0, 2) || item.name[0]}</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">{item.name}</p>
                  <p className="text-[13px] tabular-nums text-muted">{br(item.price * qty)}</p>
                </div>
                <Stepper qty={qty} onChange={(n) => set(item.id, n)} label={item.name} light />
              </li>
            ))}
          </ul>

          <div className="border-t border-dashed border-line px-6 pb-6 pt-5">
            <dl className="space-y-1.5 text-[15px]">
              <div className="flex justify-between text-ink-2"><dt>Subtotal</dt><dd className="tabular-nums">{br(total)}</dd></div>
              <div className="flex justify-between text-ink-2"><dt>Delivery</dt><dd className="tabular-nums">{br(s.delivery_fee)}</dd></div>
              <div className="flex justify-between pt-2 text-[18px] font-bold"><dt>Total</dt><dd className="tabular-nums">{br(total + s.delivery_fee)}</dd></div>
            </dl>

            {short > 0 && (
              <div className="mt-4">
                <div className="h-1.5 overflow-hidden rounded-full bg-paper-2">
                  <div className="h-full rounded-full bg-mustard transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-[13px] text-muted">Add {br(short)} more to reach the {br(s.min_order)} minimum.</p>
              </div>
            )}

            {s.is_open ? (
              <Link href="/checkout" aria-disabled={short > 0}
                className={`mt-5 flex h-14 items-center justify-between rounded-full pl-6 pr-2 text-[13px] font-semibold uppercase tracking-[.14em] transition ${
                  short > 0 ? 'pointer-events-none bg-paper-2 text-muted' : 'bg-green text-white hover:bg-[#173a24]'}`}>
                Checkout
                <span className={`rounded-full px-4 py-2.5 text-[14px] normal-case tracking-normal tabular-nums ${short > 0 ? 'bg-card' : 'bg-white/15'}`}>{br(total + s.delivery_fee)}</span>
              </Link>
            ) : (
              <p className="mt-5 rounded-2xl bg-red-soft px-4 py-3 text-sm text-red">{s.closed_message || 'We’re closed right now.'}</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function CartBar({ categories, packages = [], open, fallback, className = '' }: {
  categories: Category[]; packages?: CateringPackage[]; open: boolean; fallback?: React.ReactNode; className?: string;
}) {
  const { count, total } = useCartLines(categories, packages);

  const [bumpKey, setBumpKey] = useState(0);
  const prev = useRef(count);
  useEffect(() => {
    if (count > prev.current) setBumpKey((k) => k + 1);
    prev.current = count;
  }, [count]);

  const wrap = `pb-safe fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-paper from-60% to-transparent px-4 pt-3 ${className}`;
  if (!count || !open) return fallback ? <div className={wrap}>{fallback}</div> : null;
  return (
    <div className={wrap}>
      <Link href="/checkout"
        className="mx-auto flex h-14 max-w-[528px] animate-rise items-center gap-3 rounded-full bg-ink pl-2 pr-2 font-semibold text-paper shadow-[0_14px_34px_-12px_rgba(29,27,23,.6)]">
        <span key={bumpKey} className="grid size-10 animate-bump place-items-center rounded-full bg-mustard text-[15px] tabular-nums text-ink">
          {count}
        </span>
        <span>View order</span>
        <span className="ml-auto rounded-full bg-paper/10 px-4 py-2.5 text-[15px] tabular-nums">{br(total)}</span>
      </Link>
    </div>
  );
}

export function ActiveOrder() {
  const [order, setOrder] = useState<PublicOrder | null>(null);
  useEffect(() => {
    const code = localStorage.getItem('rome_last_order');
    if (!code) return;
    api<{ order: PublicOrder }>(`/api/orders/${code}`)
      .then(({ order }) => {
        if (['delivered', 'cancelled'].includes(order.status)) localStorage.removeItem('rome_last_order');
        else setOrder(order);
      })
      .catch(() => localStorage.removeItem('rome_last_order'));
  }, []);
  if (!order) return null;
  const label = { new: 'Order received', preparing: 'In the kitchen', on_the_way: 'On the way' }[order.status as string];
  return (
    <div className="px-4 pt-4 md:px-6 lg:px-0 lg:pt-10">
      <Link href={`/order/${order.code}`}
        className="flex items-center justify-between gap-3 rounded-full bg-green py-2 pl-5 pr-2 text-sm text-white">
        <span className="flex items-center gap-2.5">
          <span className="size-2 animate-pulse rounded-full bg-mustard" />
          <span><b className="font-semibold">Order #{order.id}</b> · {label}</span>
        </span>
        <span className="whitespace-nowrap rounded-full bg-white/15 px-4 py-2 font-semibold">Track</span>
      </Link>
    </div>
  );
}
