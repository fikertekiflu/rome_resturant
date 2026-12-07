'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { br, thumb } from '@/lib/format';
import type { Item } from '@/lib/types';

interface Chapter {
  am: string;
  label: string;
  title: string;
  text: string;
  main: string;
  accent?: string;
  dish?: Item;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Scroll-driven story. The section is tall; its inner stage sticks to the screen
 * while photo cards move through 3D space as the reader scrolls.
 */
export function Story({ dishes, onOpen }: { dishes: Map<string, Item>; onOpen: (i: Item) => void }) {
  const burger = dishes.get('Rome Special Burger');
  const pizza = dishes.get('Special Pizza');
  const chapters: Chapter[] = [
    {
      am: 'ቡና', label: 'Buna', title: 'It starts with coffee',
      text: 'Green beans roasted until they crackle and shine. In Ethiopia, the day begins with buna.',
      main: '/landing/story/roast.jpg', accent: '/landing/story/beans.jpg', dish: dishes.get('Coffee'),
    },
    {
      am: 'ጀበና', label: 'Jebena', title: 'Poured three times',
      text: 'Abol, tona, bereka — round after round from the clay jebena, with incense drifting through the room.',
      main: '/landing/story/ceremony.jpg', accent: '/landing/story/jebenas.jpg', dish: dishes.get('Coffee'),
    },
    {
      am: 'እንጀራ', label: 'Injera', title: 'Shared from one plate',
      text: 'Soft, sour, made from teff. One big plate in the middle, everyone eats together — with their hands.',
      main: '/landing/story/mesob.jpg', accent: '/landing/story/injera.jpg', dish: dishes.get('Beyaynet'),
    },
    {
      am: 'ጥብስ', label: 'Tibs', title: 'Something sizzling',
      text: 'Beef seared with onion and green chilli, brought to the table hot, with injera to tear and share.',
      main: '/landing/story/tibs.jpg', accent: '/landing/story/incense.jpg', dish: dishes.get('Tibs'),
    },
    {
      am: 'ሮም', label: 'Rome', title: '…and a burger for your cousin',
      text: 'Not everyone at the table wants the same thing. Burgers, pizza and fresh juice come out of the same kitchen.',
      main: burger?.image ? thumb(burger.image, 600) : '/landing/story/tibs.jpg',
      accent: pizza?.image ? thumb(pizza.image, 300) : undefined, dish: burger,
    },
  ];
  const N = chapters.length;

  const section = useRef<HTMLElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const accents = useRef<(HTMLDivElement | null)[]>([]);
  const texts = useRef<(HTMLDivElement | null)[]>([]);
  const ghosts = useRef<(HTMLDivElement | null)[]>([]);
  const bar = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setStill(true);
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = section.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const t = clamp(-r.top / (r.height - window.innerHeight), 0, 1);
      const pos = t * (N - 1);
      if (bar.current) bar.current.style.transform = `scaleX(${t})`;
      setActive(Math.round(pos));
      for (let i = 0; i < N; i++) {
        const d = clamp(pos - i, -1.2, 1.2); // <0 coming up, 0 on stage, >0 leaving
        const card = cards.current[i];
        if (card) {
          const ty = d < 0 ? -d * 75 : -d * 30;
          const rx = d < 0 ? -d * 48 : -d * 22;
          const tz = d < 0 ? d * 260 : -d * 420;
          const ry = d * -10;
          const op = clamp(1 - Math.abs(d) * (d < 0 ? 1.1 : 1.6), 0, 1);
          card.style.transform = `translate3d(0, ${ty}%, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
          card.style.opacity = String(op);
          card.style.zIndex = String(10 - Math.round(Math.abs(d) * 5));
        }
        const acc = accents.current[i];
        if (acc) {
          const ty = d < 0 ? -d * 140 : -d * 90;
          acc.style.transform = `translate3d(0, ${ty}%, 140px) rotate(${6 - d * 14}deg)`;
          acc.style.opacity = String(clamp(1 - Math.abs(d) * 1.8, 0, 1));
        }
        const txt = texts.current[i];
        if (txt) {
          txt.style.opacity = String(clamp(1 - Math.abs(d) * 2.4, 0, 1));
          txt.style.transform = `translate3d(0, ${d * -36}px, 0)`;
          txt.style.pointerEvents = Math.abs(d) < 0.3 ? 'auto' : 'none';
        }
        const g = ghosts.current[i];
        if (g) {
          g.style.opacity = String(clamp(1 - Math.abs(d) * 1.4, 0, 1) * 0.09);
          g.style.transform = `translate3d(${d * -18}%, 0, 0)`;
        }
      }
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(frame); };
  }, [N]);

  // Reduced motion: the same story, as a calm list.
  if (still) {
    return (
      <section className="bg-ink px-6 py-20 text-paper">
        <div className="mx-auto max-w-3xl space-y-14">
          {chapters.map((c) => (
            <div key={c.label} className="grid items-center gap-6 md:grid-cols-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.main} alt="" className="aspect-[4/5] w-full rounded-[28px] object-cover" />
              <ChapterText c={c} onOpen={onOpen} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={section} data-dark className="relative bg-ink text-paper" style={{ height: `${N * 95 + 60}svh` }}>
      <div className="speckle sticky top-0 flex h-[100svh] flex-col overflow-hidden md:grid md:grid-cols-2 md:items-center">
        {/* progress */}
        <div className="absolute inset-x-0 top-0 z-30 h-[3px] bg-paper/10">
          <div ref={bar} className="h-full origin-left bg-mustard" style={{ transform: 'scaleX(0)' }} />
        </div>
        <div className="absolute left-6 top-6 z-30 flex gap-2 md:left-auto md:right-10 md:top-10">
          {chapters.map((c, i) => (
            <span key={c.label} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? 'w-7 bg-mustard' : 'w-1.5 bg-paper/30'}`} />
          ))}
        </div>

        {/* giant Amharic words drifting behind everything */}
        <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
          {chapters.map((c, i) => (
            <div key={c.label} ref={(el) => { ghosts.current[i] = el; }}
              className="absolute whitespace-nowrap font-ethiopic text-[38vw] font-medium leading-none text-paper md:text-[22vw]"
              style={{ opacity: i === 0 ? 0.09 : 0 }}>
              {c.am}
            </div>
          ))}
        </div>

        {/* 3D stage */}
        <div className="relative flex h-[54svh] shrink-0 items-end justify-center pb-2 pt-20 md:order-2 md:h-full md:items-center md:p-0"
          style={{ perspective: '1300px', perspectiveOrigin: '50% 40%' }}>
          <div className="relative h-full w-[64vw] max-w-[360px] md:h-[64vh] md:w-[30vw] md:max-w-[440px]" style={{ transformStyle: 'preserve-3d' }}>
            {chapters.map((c, i) => (
              <div key={c.label} ref={(el) => { cards.current[i] = el; }}
                className="absolute inset-0 will-change-transform" style={{ transformStyle: 'preserve-3d', opacity: i === 0 ? 1 : 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.main} alt={c.title} loading={i < 2 ? 'eager' : 'lazy'}
                  className="size-full rounded-[30px] object-cover shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)] ring-1 ring-paper/10" />
                <div className="absolute inset-0 rounded-[30px] bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
                {c.accent && (
                  <div ref={(el) => { accents.current[i] = el; }}
                    className="absolute -bottom-6 -right-8 w-[42%] will-change-transform md:-right-14" style={{ transformStyle: 'preserve-3d' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.accent} alt="" loading="lazy"
                      className="aspect-[4/5] w-full rounded-[22px] object-cover shadow-[0_30px_50px_-20px_rgba(0,0,0,.85)] ring-4 ring-ink" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* words */}
        <div className="relative z-20 flex-1 px-6 pt-7 md:order-1 md:flex-none md:pt-0 md:h-auto md:pl-[max(2rem,calc((100vw-72rem)/2))] md:pr-6">
          {chapters.map((c, i) => (
            <div key={c.label} ref={(el) => { texts.current[i] = el; }}
              className="absolute inset-x-6 top-7 md:inset-x-auto md:left-[max(2rem,calc((100vw-72rem)/2))] md:right-6 md:top-1/2 md:-translate-y-1/2"
              style={{ opacity: i === 0 ? 1 : 0, pointerEvents: i === 0 ? 'auto' : 'none' }}>
              <ChapterText c={c} n={i} total={N} onOpen={onOpen} last={i === N - 1} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ChapterText({ c, n, total, onOpen, last }: { c: Chapter; n?: number; total?: number; onOpen: (i: Item) => void; last?: boolean }) {
  return (
    <div className="max-w-md">
      <p className="flex items-baseline gap-3 text-[13px] font-semibold uppercase tracking-[.18em] text-paper/50">
        {n !== undefined && <span className="tabular-nums text-mustard">{String(n + 1).padStart(2, '0')}<span className="text-paper/30"> / {String(total).padStart(2, '0')}</span></span>}
        <span><span className="font-ethiopic normal-case tracking-normal">{c.am}</span> · {c.label}</span>
      </p>
      <h3 className="mt-2.5 text-[28px] font-bold leading-[1.05] tracking-[-.03em] md:mt-3 md:text-[52px]">{c.title}</h3>
      <p className="mt-2.5 text-[15px] leading-relaxed text-paper/70 md:mt-5 md:text-lg">{c.text}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3 md:mt-8">
        {c.dish && (
          <button onClick={() => onOpen(c.dish!)}
            className="inline-flex items-center gap-2.5 rounded-full border border-paper/20 bg-paper/5 py-1.5 pl-1.5 pr-4 text-sm backdrop-blur transition hover:bg-paper/10">
            {c.dish.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumb(c.dish.image, 32)} alt="" className="size-8 rounded-full object-cover" />
            )}
            <span className="font-semibold">{c.dish.name}</span>
            <span className="text-mustard">{br(c.dish.price)}</span>
          </button>
        )}
        {last && (
          <Link href="/menu" className="hidden h-11 items-center md:inline-flex rounded-full bg-mustard px-6 text-[13px] font-semibold uppercase tracking-[.14em] text-ink">
            Order now
          </Link>
        )}
      </div>
    </div>
  );
}
