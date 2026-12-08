'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useCart } from '@/components/cart';
import { Bag, Book, Check, Chevron, Close, MenuIcon, Phone, Pin, Plus, Scooter, Wallet } from '@/components/icons';
import { Blob, CountUp, Enter, Marquee, Reveal, Wave, useParallax } from './decor';
import { ItemSheet } from './item-sheet';
import { Story } from './story';
import { CartBar } from './menu-view';
import { Stepper } from './stepper';
import { api, br, thumb } from '@/lib/format';
import type { Category, Item, PublicOrder, ShopSettings } from '@/lib/types';

const PAPER = '#f5f0e6';
const PAPER_2 = '#ede6d8';
const INK = '#1d1b17';

/* shared bits ------------------------------------------------------------ */

const pill = 'inline-flex h-14 items-center justify-center gap-2 rounded-full px-8 text-[13px] font-semibold uppercase tracking-[.14em] transition active:scale-[.98]';

function Kicker({ children, className = 'text-green' }: { children: React.ReactNode; className?: string }) {
  return <p className={`font-script text-[34px] leading-none ${className}`}>{children}</p>;
}

function Heading({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`text-[32px] font-bold leading-[1.08] tracking-[-.03em] md:text-[44px] ${className}`}>{children}</h2>;
}

function Photo({ item, className = '' }: { item?: Item; className?: string }) {
  if (!item?.image) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={thumb(item.image, 640)} alt={item.name} loading="lazy" className={`object-cover ${className}`} />;
}

/* page ------------------------------------------------------------------- */

export function Landing({ categories, settings }: { categories: Category[]; settings: ShopSettings }) {
  const [opened, setOpened] = useState<Item | null>(null);

  const all = useMemo(() => categories.flatMap((c) => c.items), [categories]);
  const byName = useMemo(() => new Map(all.map((i) => [i.name, i])), [all]);
  const photos = useMemo(() => {
    const withImg = all.filter((i) => i.image && i.available);
    return [...withImg.filter((i) => i.featured), ...withImg.filter((i) => !i.featured)];
  }, [all]);
  const featured = all.filter((i) => i.featured && i.available).slice(0, 6);
  const plans = categories.filter((c) => c.items.length).slice(0, 3);
  const fasting = all.filter((i) => /fasting|shiro|beyaynet/i.test(i.name) && i.available).slice(0, 4);
  const fastingCat = fasting[0]?.category_id;

  return (
    <div className="min-h-screen overflow-x-clip bg-paper">
      <TopBar settings={settings} />

      {/* ── hero ─────────────────────────────────────────── */}
      <section className="relative bg-paper-2 pb-24 pt-28 md:pb-36 md:pt-40">
        <HeroPlates photos={photos} />
        <div className="relative z-[2] mx-auto max-w-3xl px-6 text-center">
          <Enter>
            <h1 className="text-[44px] font-bold leading-[1.02] tracking-[-.035em] md:text-[76px]">
              Fresh from our kitchen
              <span className="mt-1 block font-script text-[58px] font-normal leading-[.9] tracking-normal text-green md:text-[96px]">to your door</span>
            </h1>
          </Enter>
          <Enter delay={150}>
            <p className="mx-auto mt-6 max-w-md text-[17px] leading-relaxed text-ink-2 md:text-lg">
              Chechebsa in the morning, tibs at lunch, pizza and fresh juice all day.
              Order in a minute — pay when it arrives.
            </p>
          </Enter>
          <Enter delay={300}>
            <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link href="/menu" className={`${pill} w-full max-w-[280px] bg-green text-white shadow-[0_10px_30px_-12px_rgba(31,74,46,.7)] sm:w-auto`}>
                Order now
              </Link>
              <a href="#how" className={`${pill} w-full max-w-[280px] bg-card text-ink sm:w-auto`}>How it works</a>
            </div>
            <OpenStatus settings={settings} />
          </Enter>
        </div>
        <Wave side="bottom" fill={PAPER} />
      </section>

      <ActiveOrderPill />

      {/* ── moving ribbon ────────────────────────────────── */}
      <div className="relative z-[3] -mt-2 py-6">
        <div className="-mx-4 -rotate-2 bg-ink py-3.5 text-paper shadow-[0_18px_40px_-24px_rgba(29,27,23,.6)]">
          <Marquee>
            {all.filter((i) => i.available).slice(0, 18).map((i) => (
              <span key={i.id} className="flex items-center gap-6 pr-6 text-[15px] font-semibold uppercase tracking-[.16em]">
                {i.name}<span className="size-1.5 rounded-full bg-mustard" />
              </span>
            ))}
          </Marquee>
        </div>
      </div>

      {/* ── how it works ─────────────────────────────────── */}
      <section id="how" className="scroll-mt-20 px-6 py-16 md:py-24">
        <div className="mx-auto grid max-w-5xl gap-14 md:grid-cols-3 md:gap-10">
          {[
            { Icon: Book, title: 'Choose your meal', text: 'Breakfast, traditional dishes, burgers, pizza and juice — all on one menu.' },
            { Icon: Pin, title: 'Tell us where', text: 'Your name, phone and area. Share your location and the rider finds you faster.' },
            { Icon: Wallet, title: 'Pay on arrival', text: `Cash or telebirr at your door. Usually there in about ${settings.eta_minutes} minutes.` },
          ].map(({ Icon, title, text }, n) => (
            <Reveal key={title} delay={n * 100} className="text-center">
              <Blob variant={n} className="mx-auto size-[104px] text-paper-2">
                <Icon className="size-7 text-green" />
              </Blob>
              <h3 className="mt-6 text-[21px] font-bold tracking-[-.02em]">{title}</h3>
              <p className="mx-auto mt-2 max-w-[300px] leading-relaxed text-ink-2">{text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── green band ───────────────────────────────────── */}
      <section data-dark className="speckle relative bg-green py-24 text-white md:py-32">
        <Wave side="top" fill={PAPER} />
        <div className="relative z-[2] mx-auto grid max-w-5xl items-center gap-12 px-6 md:grid-cols-2">
          <Reveal>
            <Kicker className="text-mustard">Our menu</Kicker>
            <Heading className="mt-2">{all.length >= 20 ? `Over ${Math.floor(all.length / 10) * 10}` : all.length} dishes, made in one kitchen.</Heading>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-white/80">
              From chechebsa with honey to Rome’s own special burger, fasting combos to fresh avocado juice.
              Every price is on the menu — no surprises at the door.
            </p>
            <Link href="/menu" className={`${pill} mt-8 bg-mustard text-ink`}>View our menu</Link>
          </Reveal>
          {photos[0] && (
            <Reveal delay={150}>
              <Photo item={photos[0]} className="aspect-square w-full rounded-full shadow-[0_30px_60px_-25px_rgba(0,0,0,.6)] ring-[10px] ring-white/10" />
            </Reveal>
          )}
        </div>
        <Wave side="bottom" fill={INK} />
      </section>

      {/* ── story (3D, scroll-driven) ───────────────────── */}
      <Story dishes={byName} onOpen={setOpened} />
      <div className="relative h-12 bg-paper md:h-16"><Wave side="top" fill={INK} /></div>

      {/* ── the process ──────────────────────────────────── */}
      <section className="px-6 py-16 md:py-24">
        <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-2">
          <Reveal className="relative mx-auto w-full max-w-[460px]">
            <Blob variant={1} className="absolute -inset-5 text-paper-2" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/kitchen.jpg" alt="Flatbread cooking on a hot griddle" loading="lazy"
              className="relative aspect-[4/5] w-full rounded-[36px] object-cover shadow-[0_30px_60px_-30px_rgba(29,27,23,.55)]" />
            <div className="absolute -bottom-5 left-4 animate-float rounded-2xl bg-card px-5 py-3.5 shadow-[0_18px_40px_-18px_rgba(29,27,23,.45)] md:-left-6">
              <p className="text-[12px] font-semibold uppercase tracking-[.14em] text-muted">Delivered in</p>
              <p className="text-2xl font-bold tracking-[-.02em]">~{settings.eta_minutes} min</p>
            </div>
            <div className="absolute -right-2 top-6 animate-float rounded-full bg-mustard px-4 py-2 text-sm font-semibold text-ink shadow-lg [animation-delay:1.5s] md:-right-6">
              Cash or telebirr
            </div>
          </Reveal>
          <Reveal delay={120}>
            <Kicker>Simple</Kicker>
            <Heading className="mt-2">From our stove to your table</Heading>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-ink-2">
              No account, no app to install. Order from your phone and follow every step until the rider knocks.
            </p>
            <ul className="mt-7 space-y-4">
              {[
                [Book, 'Choose your meals'],
                [Check, 'We confirm and start cooking'],
                [Scooter, 'A rider brings it to you'],
                [Wallet, 'Pay cash or telebirr'],
              ].map(([Icon, label]) => {
                const I = Icon as typeof Book;
                return (
                  <li key={label as string} className="flex items-center gap-4 font-semibold">
                    <I className="size-5 text-green" />{label as string}
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ── numbers ──────────────────────────────────────── */}
      <section className="px-6 pb-20 md:pb-28">
        <div className="mx-auto grid max-w-5xl grid-cols-3 divide-x divide-line rounded-[26px] border border-line bg-card py-7 text-center md:py-10">
          {[
            [<CountUp key="a" to={all.length} />, 'dishes'],
            [<CountUp key="b" to={categories.filter((c) => c.items.length).length} />, 'categories'],
            [<CountUp key="c" to={settings.eta_minutes} suffix="′" />, 'avg. delivery'],
          ].map(([value, label], n) => (
            <Reveal key={n} delay={n * 100} className="px-2">
              <p className="text-[34px] font-bold leading-none tracking-[-.03em] md:text-[52px]">{value}</p>
              <p className="mt-2 text-[13px] font-medium uppercase tracking-[.12em] text-muted">{label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── category cards (the "plans") ─────────────────── */}
      <section className="px-6 pb-20 md:pb-28">
        <Reveal className="mx-auto max-w-xl text-center">
          <Kicker>Start here</Kicker>
          <Heading className="mt-2">Something for every hour</Heading>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-2">Breakfast from early morning, proper meals at lunch and dinner.</p>
        </Reveal>
        <div className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-3">
          {plans.map((c, n) => {
            const from = Math.min(...c.items.map((i) => i.price));
            const img = c.items.slice(0, 5).find((i) => i.image); // signature dishes only
            const tone = [
              { price: 'text-green', btn: 'bg-green text-white' },
              { price: 'text-[#a87b12]', btn: 'bg-mustard text-ink' },
              { price: 'text-ink', btn: 'bg-ink text-paper' },
            ][n % 3];
            return (
              <Reveal key={c.id} delay={n * 100}>
                <article className="overflow-hidden rounded-[22px] border border-line bg-card text-center">
                  <div className="relative">
                    {img ? (
                      <Photo item={img} className="aspect-[16/10] w-full" />
                    ) : (
                      <div className="speckle grid aspect-[16/10] w-full place-items-center bg-green">
                        <span className="font-ethiopic text-[34px] text-mustard">{c.name_am}</span>
                      </div>
                    )}
                    <span className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 rounded-full border border-line bg-card px-3.5 py-1 text-[13px] font-medium">
                      {c.items.length} dishes
                    </span>
                  </div>
                  <div className="px-6 pb-7 pt-8">
                    <p className={`text-[30px] font-bold tracking-[-.02em] ${tone.price}`}>
                      <span className="mr-1.5 text-base font-medium text-muted">from</span>{from} Br
                    </p>
                    <h3 className="mt-3 text-lg font-bold">{c.name}</h3>
                    <p className="mx-auto mt-1.5 max-w-[260px] text-[15px] leading-relaxed text-ink-2">
                      {c.items.slice(0, 3).map((i) => i.name).join(', ')} and more.
                    </p>
                    <Link href={`/menu#cat-${c.id}`} className={`${pill} mt-6 h-12 px-7 ${tone.btn}`}>See {c.name.split(' ')[0]}</Link>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ── gallery ──────────────────────────────────────── */}
      {photos.length >= 6 && (
        <section className="pb-20 md:pb-28">
          <Reveal className="mx-auto max-w-xl px-6 text-center">
            <Kicker>Hungry yet?</Kicker>
            <Heading className="mt-2">From our kitchen</Heading>
          </Reveal>
          <div className="mt-10 space-y-4">
            <Marquee>
              {photos.slice(0, Math.ceil(photos.length / 2)).map((p) => <GalleryTile key={p.id} item={p} onOpen={() => setOpened(p)} />)}
            </Marquee>
            <Marquee reverse>
              {photos.slice(Math.ceil(photos.length / 2)).map((p) => <GalleryTile key={p.id} item={p} onOpen={() => setOpened(p)} />)}
            </Marquee>
          </div>
        </section>
      )}

      {/* ── image / dark band ────────────────────────────── */}
      <section data-dark className="relative overflow-hidden bg-ink py-28 text-center text-paper md:py-40">
        <Wave side="top" fill={PAPER} />
        {photos[2] ? (
          <>
            <ParallaxPhoto item={photos.find((p) => /pizza/i.test(p.name)) ?? photos[2]} />
            <div className="absolute inset-0 bg-ink/60" />
          </>
        ) : (
          <div className="speckle absolute inset-0" />
        )}
        <Reveal className="relative z-[2] mx-auto max-w-2xl px-6">
          <p className="text-[40px] font-bold leading-[1.05] tracking-[-.035em] md:text-[64px]">Hungry already?</p>
          <p className="font-script text-[56px] leading-[.95] text-mustard md:text-[88px]">order in a minute.</p>
          <Link href="/menu" className={`${pill} mt-9 bg-mustard text-ink`}>Start your order</Link>
        </Reveal>
        <Wave side="bottom" fill={PAPER} />
      </section>

      {/* ── featured dishes ──────────────────────────────── */}
      {featured.length > 0 && (
        <section className="px-6 py-16 md:py-24">
          <Reveal className="mx-auto max-w-xl text-center">
            <Kicker>Favourites</Kicker>
            <Heading className="mt-2">Explore our menu</Heading>
            <p className="mt-4 text-[17px] leading-relaxed text-ink-2">The dishes people order again and again.</p>
          </Reveal>
          <div className="mx-auto mt-12 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((i, n) => (
              <Reveal key={i.id} delay={(n % 3) * 90}>
                <DishCard item={i} open={settings.is_open} onOpen={() => setOpened(i)} />
              </Reveal>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/menu" className={`${pill} border border-ink text-ink`}>Full menu</Link>
          </div>
        </section>
      )}

      {/* ── fasting promo ────────────────────────────────── */}
      {fasting.length >= 2 && (
        <section className="px-6 pb-16 md:pb-24">
          <Reveal className="speckle relative mx-auto grid max-w-5xl overflow-hidden rounded-[26px] bg-mustard md:grid-cols-2">
            {fasting.find((i) => i.image) ? (
              <Photo item={fasting.find((i) => i.image)} className="aspect-[16/9] w-full md:aspect-auto md:h-full" />
            ) : (
              <div className="hidden md:block" />
            )}
            <div className="px-7 py-10 md:px-12 md:py-14">
              <Kicker className="text-ink/70">Fasting days</Kicker>
              <p className="mt-2 text-[30px] font-bold leading-[1.08] tracking-[-.03em] text-ink md:text-[38px]">Fasting? We’ve got your plate covered.</p>
              <ul className="mt-5 space-y-1.5 text-ink/85">
                {fasting.map((i) => (
                  <li key={i.id} className="flex items-baseline gap-2">
                    <span className="font-medium">{i.name}</span>
                    <span className="flex-1 border-b border-dotted border-ink/30" />
                    <span className="font-semibold tabular-nums">{i.price} Br</span>
                  </li>
                ))}
              </ul>
              <Link href={`/menu#cat-${fastingCat}`} className={`${pill} mt-8 bg-card text-ink`}>See fasting dishes</Link>
            </div>
          </Reveal>
        </section>
      )}

      {/* ── faq ──────────────────────────────────────────── */}
      <Faq settings={settings} hasFasting={fasting.length > 0} />

      {/* ── contact band ─────────────────────────────────── */}
      <section data-dark className="speckle relative bg-green px-6 py-24 text-center text-white md:py-32">
        <Wave side="top" fill={PAPER_2} />
        <Reveal className="relative z-[2] mx-auto max-w-xl">
          <p className="text-[38px] font-bold leading-[1.05] tracking-[-.035em] md:text-[56px]">
            {settings.phone ? 'Rather order' : 'Ready when'}
            <span className="block font-script text-[58px] font-normal leading-[.95] tracking-normal text-mustard md:text-[80px]">{settings.phone ? 'by phone?' : 'you are.'}</span>
          </p>
          <div className="mt-5 space-y-1 text-white/80">
            {settings.hours && <p>{settings.hours}</p>}
            {settings.address && <p>{settings.address}</p>}
            <p>Delivery {br(settings.delivery_fee)} · minimum order {br(settings.min_order)}</p>
          </div>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className={`${pill} w-full max-w-[280px] bg-card text-ink sm:w-auto`}>
                <Phone className="size-4" /> {settings.phone}
              </a>
            )}
            <Link href="/menu" className={`${pill} w-full max-w-[280px] bg-mustard text-ink sm:w-auto`}>Order online</Link>
          </div>
        </Reveal>
        <Wave side="bottom" fill={INK} />
      </section>

      {/* ── footer ───────────────────────────────────────── */}
      <Footer settings={settings} />

      <CartBar categories={categories} open={settings.is_open}
        fallback={
          <Link href="/menu" className="mx-auto flex h-14 max-w-[528px] items-center justify-center rounded-full bg-green text-[13px] font-semibold uppercase tracking-[.14em] text-white shadow-[0_10px_30px_-12px_rgba(31,74,46,.8)] md:hidden">
            Order now
          </Link>
        } />
      {opened && <ItemSheet item={opened} open={settings.is_open} onClose={() => setOpened(null)} />}
    </div>
  );
}

/* pieces ----------------------------------------------------------------- */

function Logo({ light }: { light?: boolean }) {
  return (
    <span className={`inline-flex items-baseline text-[26px] font-bold tracking-[-.04em] ${light ? 'text-paper' : 'text-ink'}`}>
      Rome<span className="-ml-0.5 font-script text-[30px] font-normal tracking-normal text-mustard">cafe</span>
    </span>
  );
}

function TopBar({ settings }: { settings: ShopSettings }) {
  const { cart } = useCart();
  const count = Object.values(cart).reduce((s, q) => s + q, 0);
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 24);
      // Over a dark or green section? Switch the bar to light-on-dark.
      setDark([...document.querySelectorAll('[data-dark]')].some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= 36 && r.bottom >= 36;
      }));
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-30 transition-colors duration-300 ${
      dark && !menu ? 'dark-bar border-b border-paper/10 bg-ink/70 text-paper backdrop-blur-md'
        : scrolled || menu ? 'border-b border-line/70 bg-paper/90 backdrop-blur-md' : 'bg-transparent'}`}>
      <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-3 px-5">
        <Link href="/" aria-label="Rome — home"><Logo light={dark && !menu} /></Link>
        <nav className="ml-10 hidden items-center gap-8 text-[13px] font-semibold uppercase tracking-[.14em] md:flex">
          <Link href="/menu" className="hover:text-green">Menu</Link>
          <Link href="/catering" className="hover:text-green">Catering</Link>
          <a href="#how" className="hover:text-green">How it works</a>
          <a href="#faq" className="hover:text-green">Questions</a>
        </nav>
        <Link href={count ? '/checkout' : '/menu'} className="ml-auto flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[.14em]">
          <Bag className="size-5" />
          <span className="hidden sm:inline">Order</span>
          <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs tabular-nums ${count ? 'bg-mustard text-ink' : dark && !menu ? 'bg-paper/10 text-paper' : 'bg-card text-ink-2'}`}>{count}</span>
        </Link>
        <button onClick={() => setMenu((m) => !m)} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}
          className={`grid size-11 place-items-center rounded-full md:hidden ${dark && !menu ? 'bg-paper/10' : 'bg-card'}`}>
          {menu ? <Close className="size-5" /> : <MenuIcon className="size-5" />}
        </button>
      </div>
      {menu && (
        <nav className="animate-rise border-t border-line/70 px-5 pb-6 pt-2 md:hidden" onClick={() => setMenu(false)}>
          {[['/menu', 'Menu'], ['/catering', 'Catering'], ['#how', 'How it works'], ['#faq', 'Questions']].map(([href, label]) => (
            <a key={href} href={href} className="flex items-center justify-between border-b border-line-soft py-4 text-lg font-bold tracking-[-.02em]">
              {label}<Chevron className="size-4 text-muted" />
            </a>
          ))}
          {settings.phone && (
            <a href={`tel:${settings.phone}`} className={`${pill} mt-5 w-full bg-green text-white`}><Phone className="size-4" />Call {settings.phone}</a>
          )}
        </nav>
      )}
    </header>
  );
}

/** Round "plates" peeking in from the corners, like a table seen from above. */
function HeroPlates({ photos }: { photos: Item[] }) {
  const spots = [
    'left-[-96px] top-[-84px] size-[160px] md:left-[-60px] md:top-[40px] md:size-[300px]',
    'right-[-78px] top-[34px] size-[130px] md:right-[-40px] md:top-[-30px] md:size-[280px]',
    'bottom-[-60px] left-[-96px] size-[170px] md:bottom-[30px] md:left-[8%] md:size-[200px]',
    'bottom-[10px] right-[-90px] hidden size-[200px] md:block md:right-[-30px] md:size-[260px]',
  ];
  const ref = useParallax<HTMLDivElement>(-0.12);
  if (photos.length >= 2) {
    return (
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div ref={ref} className="absolute inset-0 will-change-transform">
          {photos.slice(0, 4).map((p, n) => (
            <div key={p.id} className={`absolute animate-float ${spots[n]}`} style={{ animationDelay: `${n * -1.7}s` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb(p.image, 300)} alt="" className={`size-full animate-spin-slow rounded-full object-cover shadow-[0_24px_50px_-20px_rgba(29,27,23,.5)] ring-8 ring-card ${n % 2 ? '[animation-direction:reverse]' : ''}`} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  // No photos yet: two faint plate rings, kept clear of the text.
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -right-24 -top-20 size-[240px] rounded-full border-[18px] border-card/70 md:-right-10 md:size-[380px] md:border-[26px]">
        <div className="absolute inset-6 rounded-full bg-mustard-soft/70" />
      </div>
      <div className="absolute -bottom-28 -left-28 size-[260px] rounded-full border-[18px] border-card/70 md:-left-12 md:bottom-0 md:size-[340px] md:border-[24px]">
        <div className="absolute inset-6 rounded-full bg-green-soft/80" />
      </div>
    </div>
  );
}

function GalleryTile({ item, onOpen }: { item: Item; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="group/tile relative mr-4 h-[180px] w-[150px] shrink-0 overflow-hidden rounded-[26px] md:h-[260px] md:w-[220px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(item.image, 220)} alt={item.name} className="size-full object-cover transition duration-700 group-hover/tile:scale-110" />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent px-3.5 pb-3 pt-10 text-left text-[13px] font-semibold text-white">
        {item.name}<span className="block font-normal text-white/75">{br(item.price)}</span>
      </span>
    </button>
  );
}

function ParallaxPhoto({ item }: { item: Item }) {
  const ref = useParallax<HTMLDivElement>(0.18);
  return (
    <div ref={ref} className="absolute -inset-y-[18%] inset-x-0 will-change-transform">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(item.image, 960)} alt="" loading="lazy" className="size-full object-cover" />
    </div>
  );
}

function OpenStatus({ settings: s }: { settings: ShopSettings }) {
  return (
    <p className="mt-7 inline-flex items-center gap-2 rounded-full bg-card/70 px-4 py-2 text-sm text-ink-2">
      <span className={`size-2 rounded-full ${s.is_open ? 'bg-green' : 'bg-red'}`} />
      {s.is_open ? <>Delivering now · about {s.eta_minutes} min · {br(s.delivery_fee)} delivery</> : s.closed_message}
    </p>
  );
}

function DishCard({ item, open, onOpen }: { item: Item; open: boolean; onOpen: () => void }) {
  const { qty, set } = useCart();
  const q = qty(item.id);
  return (
    <article onClick={onOpen} className="group h-full cursor-pointer overflow-hidden rounded-[22px] border border-line bg-card text-center transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(29,27,23,.35)]">
      {item.image ? (
        <div className="overflow-hidden bg-paper-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb(item.image, 400)} alt={item.name} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        </div>
      ) : (
        <div className="grid h-24 w-full place-items-center bg-paper-2">
          <span className="px-6 font-ethiopic text-[24px] leading-snug text-ink/70">{item.name_am || item.name}</span>
        </div>
      )}
      <div className="px-6 pb-7 pt-6">
        <h3 className="text-lg font-bold tracking-[-.01em]">{item.name}</h3>
        <p className="mt-1.5 text-[22px] font-bold tabular-nums text-green">{br(item.price)}</p>
        {item.description ? (
          <p className="mx-auto mt-2 line-clamp-2 max-w-[280px] text-[15px] leading-relaxed text-ink-2">{item.description}</p>
        ) : item.name_am && item.image ? (
          <p className="mt-1.5 font-ethiopic text-[15px] text-muted">{item.name_am}</p>
        ) : null}
        <div className="mt-5 flex justify-center" onClick={(e) => e.stopPropagation()}>
          {!open ? null : q > 0 ? (
            <Stepper qty={q} onChange={(n) => set(item.id, n)} label={item.name} />
          ) : (
            <button onClick={() => set(item.id, 1)}
              className="h-11 rounded-full bg-paper-2 px-7 text-[13px] font-semibold uppercase tracking-[.14em] transition hover:bg-line active:scale-[.98]">
              Add to order
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function ActiveOrderPill() {
  const [order, setOrder] = useState<PublicOrder | null>(null);
  useEffect(() => {
    const code = localStorage.getItem('rome_last_order');
    if (!code) return;
    api<{ order: PublicOrder }>(`/api/orders/${code}`)
      .then(({ order }) => { if (!['delivered', 'cancelled'].includes(order.status)) setOrder(order); })
      .catch(() => {});
  }, []);
  if (!order) return null;
  const label = { new: 'Order received', preparing: 'In the kitchen', on_the_way: 'On the way' }[order.status as string];
  return (
    <div className="relative z-[3] -mt-6 px-6">
      <Link href={`/order/${order.code}`}
        className="mx-auto flex max-w-md items-center justify-between gap-3 rounded-full bg-ink py-3 pl-5 pr-4 text-sm text-paper shadow-[0_14px_30px_-14px_rgba(29,27,23,.6)]">
        <span className="flex items-center gap-2"><span className="size-2 animate-pulse rounded-full bg-mustard" /><b className="font-semibold">Order #{order.id}</b> · {label}</span>
        <span className="font-semibold text-mustard">Track →</span>
      </Link>
    </div>
  );
}

function faqs(s: ShopSettings, hasFasting: boolean): [string, string][] {
  const list: [string, string][] = [
    ['How long does delivery take?', `Usually about ${s.eta_minutes} minutes from when we accept your order. Busy hours can take a little longer — your order page always shows where it is.`],
    ['How much is delivery?', `Delivery is ${br(s.delivery_fee)}. The minimum order is ${br(s.min_order)}. You see the full total before you order.`],
    ['How do I pay?', 'Cash or telebirr when the food reaches you. Nothing is charged online.'],
    ['Can I follow my order?', 'Yes. After ordering you get a page that updates by itself — received, in the kitchen, on the way, delivered — and you can turn on notifications.'],
  ];
  if (hasFasting) list.push(['Do you have fasting food?', 'Yes — fasting combo, shiro, beyaynet, fasting firfir and more are on the menu.']);
  if (s.phone) list.push(['Can I order by phone?', `Of course. Call ${s.phone} and we’ll take it from there.`]);
  return list;
}

/* faq -------------------------------------------------------------------- */

function Faq({ settings, hasFasting }: { settings: ShopSettings; hasFasting: boolean }) {
  const list = faqs(settings, hasFasting);
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="relative scroll-mt-20 bg-paper-2 px-6 py-24 md:py-32">
      <Wave side="top" fill={PAPER} />
      <div className="relative z-[2] mx-auto grid max-w-6xl gap-12 lg:grid-cols-[.85fr_1.15fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <Kicker>Questions</Kicker>
            <Heading className="mt-2">Good to know<br className="hidden lg:block" /> before you order</Heading>
            <p className="mt-4 max-w-sm leading-relaxed text-ink-2">
              The short answers to what people ask us most — delivery, paying, fasting food and timing.
            </p>
          </Reveal>

          <Reveal delay={120} className="mt-8 hidden lg:block">
            <div className="relative overflow-hidden rounded-[28px] bg-ink text-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/story/pour.jpg" alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-55" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/10" />
              <div className="relative flex min-h-[300px] flex-col justify-end p-7">
                <p className="font-script text-[30px] leading-none text-mustard">Still wondering?</p>
                <p className="mt-2 max-w-[260px] text-[15px] leading-relaxed text-paper/75">
                  {settings.phone ? 'Give us a ring — a real person at the counter will answer.' : 'Have a look at the full menu, prices and photos included.'}
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {settings.phone && (
                    <a href={`tel:${settings.phone}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 text-sm font-semibold text-ink transition hover:bg-white">
                      <Phone className="size-4" /> Call us
                    </a>
                  )}
                  <Link href="/menu" className="inline-flex h-11 items-center rounded-full border border-paper/25 px-5 text-sm font-semibold transition hover:bg-paper/10">
                    See the menu
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        <ol className="divide-y divide-ink/10 border-y border-ink/10">
          {list.map(([q, a], n) => {
            const on = open === n;
            return (
              <li key={q}><Reveal delay={n * 50}>
                <h3>
                  <button onClick={() => setOpen(on ? null : n)} aria-expanded={on} aria-controls={`faq-${n}`}
                    className="group flex w-full items-start gap-4 py-6 text-left md:gap-6 md:py-7">
                    <span className={`mt-1 w-7 shrink-0 text-[13px] font-semibold tabular-nums transition-colors ${on ? 'text-mustard' : 'text-muted'}`}>
                      {String(n + 1).padStart(2, '0')}
                    </span>
                    <span className={`flex-1 text-[18px] font-bold leading-snug tracking-[-.015em] transition-colors md:text-[21px] ${on ? 'text-green' : 'group-hover:text-green'}`}>
                      {q}
                    </span>
                    <span className={`grid size-9 shrink-0 place-items-center rounded-full border transition-all duration-300 ${
                      on ? 'rotate-45 border-green bg-green text-white' : 'border-ink/15 text-ink group-hover:border-green group-hover:text-green'}`}>
                      <Plus className="size-4" />
                    </span>
                  </button>
                </h3>
                <div id={`faq-${n}`} role="region"
                  className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.2,.7,.2,1)] ${on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <div className="overflow-hidden">
                    <p className="max-w-xl pb-7 pl-11 pr-12 leading-relaxed text-ink-2 md:pl-[52px] md:text-[17px]">{a}</p>
                  </div>
                </div>
              </Reveal></li>
            );
          })}
        </ol>

        {/* mobile help strip */}
        <Reveal className="lg:hidden">
          <div className="flex items-center gap-4 rounded-[24px] bg-ink p-3 pr-5 text-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/story/pour.jpg" alt="" loading="lazy" className="size-16 shrink-0 rounded-[16px] object-cover" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">Still wondering?</p>
              <p className="text-[13px] text-paper/60">{settings.phone ? 'A real person will answer.' : 'Everything is on the menu.'}</p>
            </div>
            {settings.phone ? (
              <a href={`tel:${settings.phone}`} aria-label="Call us" className="grid size-11 shrink-0 place-items-center rounded-full bg-mustard text-ink">
                <Phone className="size-5" />
              </a>
            ) : (
              <Link href="/menu" aria-label="Menu" className="grid size-11 shrink-0 place-items-center rounded-full bg-mustard text-ink">
                <Chevron className="size-5" />
              </Link>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* footer ----------------------------------------------------------------- */

function Footer({ settings: s }: { settings: ShopSettings }) {
  const year = new Date().getFullYear();
  const head = 'mb-4 text-[12px] font-semibold uppercase tracking-[.18em] text-paper/40';
  const link = 'text-paper/75 transition hover:text-paper';

  return (
    <footer data-dark className="relative overflow-hidden bg-ink text-paper">
      <div className="relative z-[2] mx-auto max-w-6xl px-6 pt-16 md:pt-24">
        {/* top row */}
        <div className="flex flex-col gap-8 border-b border-paper/10 pb-12 md:flex-row md:items-end md:justify-between md:pb-16">
          <div>
            <Logo light />
            <p className="mt-5 max-w-sm text-[22px] font-bold leading-[1.15] tracking-[-.02em] md:text-[28px]">
              Coffee, injera and burgers —<span className="font-script text-[1.35em] font-normal tracking-normal text-mustard"> brought to your door.</span>
            </p>
          </div>
          <Link href="/menu" className={`${pill} group self-start bg-mustard text-ink md:self-auto`}>
            Start an order
            <span className="grid size-7 place-items-center rounded-full bg-ink text-paper transition-transform group-hover:translate-x-1">
              <Chevron className="size-3.5" />
            </span>
          </Link>
        </div>

        {/* columns */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-4 md:py-16">
          <div>
            <p className={head}>Explore</p>
            <ul className="space-y-3 text-[15px]">
              <li><Link href="/menu" className={link}>Full menu</Link></li>
              <li><Link href="/catering" className={link}>Catering</Link></li>
              <li><a href="#how" className={link}>How it works</a></li>
              <li><a href="#faq" className={link}>Questions</a></li>
            </ul>
          </div>
          <div>
            <p className={head}>Delivery</p>
            <ul className="space-y-3 text-[15px] text-paper/75">
              <li>Fee {br(s.delivery_fee)}</li>
              <li>Minimum {br(s.min_order)}</li>
              {s.eta_minutes > 0 && <li>About {s.eta_minutes} min</li>}
            </ul>
          </div>
          <div className="col-span-2 md:col-span-1">
            <p className={head}>Visit</p>
            <ul className="space-y-3 text-[15px] text-paper/75">
              {s.address && <li className="flex gap-2.5"><Pin className="mt-0.5 size-4 shrink-0 text-mustard" />{s.address}</li>}
              {s.hours && <li>{s.hours}</li>}
              {s.phone && <li><a href={`tel:${s.phone}`} className={`${link} inline-flex items-center gap-2.5`}><Phone className="size-4 text-mustard" />{s.phone}</a></li>}
              <li className="flex items-center gap-2">
                <span className={`size-2 rounded-full ${s.is_open ? 'bg-[#6fbf7f] shadow-[0_0_0_4px_rgba(111,191,127,.15)]' : 'bg-red'}`} />
                {s.is_open ? 'Open for orders now' : 'Closed right now'}
              </li>
            </ul>
          </div>
          <div className="col-span-2 md:col-span-1">
            <p className={head}>Pay with</p>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-paper/15 px-3.5 py-2 text-sm text-paper/80"><Wallet className="size-4 text-mustard" />Cash</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-paper/15 px-3.5 py-2 text-sm text-paper/80"><Phone className="size-4 text-mustard" />telebirr</span>
            </div>
            <p className="mt-4 text-[13px] leading-relaxed text-paper/45">Pay the rider when your food arrives.</p>
          </div>
        </div>

        {/* bottom bar */}
        <div className="flex flex-col-reverse gap-4 border-t border-paper/10 py-7 text-[13px] text-paper/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Rome Cafe &amp; Restaurant · <span className="font-ethiopic">ሮም ካፌ</span></p>
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group inline-flex items-center gap-2 self-start text-paper/60 transition hover:text-paper sm:self-auto">
            Back to top
            <span className="grid size-8 place-items-center rounded-full border border-paper/20 transition group-hover:-translate-y-0.5 group-hover:border-paper/50">
              <Chevron className="size-3.5 -rotate-90" />
            </span>
          </button>
        </div>
      </div>

      {/* giant wordmark */}
      <div aria-hidden className="pointer-events-none relative -mt-2 select-none overflow-hidden pb-28 md:pb-0">
        <p className="translate-y-[18%] text-center text-[34vw] font-bold leading-[.8] tracking-[-.06em] text-paper/[.05] md:text-[26vw]">
          Rome
        </p>
      </div>
    </footer>
  );
}
