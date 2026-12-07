'use client';
import { useEffect, useRef, useState } from 'react';

/** Soft wavy edge between sections. `fill` is the colour of the section it melts into. */
export function Wave({ side, fill, className = '' }: { side: 'top' | 'bottom'; fill: string; className?: string }) {
  return (
    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden
      className={`pointer-events-none absolute inset-x-0 z-[1] h-6 w-full md:h-12 ${side === 'top' ? 'top-0' : 'bottom-0 rotate-180'} ${className}`}>
      <path fill={fill} d="M0 0h1440v34c-160 26-340 40-540 26C640 42 420 6 230 16 130 21 55 34 0 46z" />
    </svg>
  );
}

const BLOBS = [
  'M52 4c22-6 43 10 45 33 3 24-9 52-36 57-27 6-55-9-58-36C0 31 22 12 52 4z',
  'M48 2c27 0 47 22 47 46 0 27-22 47-49 47C20 95 4 75 4 50 4 24 23 2 48 2z',
  'M44 6c25-8 52 6 53 34 1 26-19 53-47 54C22 95 1 74 3 48 4 27 21 13 44 6z',
];

/** Organic shape behind an icon. */
export function Blob({ variant = 0, className = '', children }: { variant?: number; className?: string; children?: React.ReactNode }) {
  return (
    <div className={`relative grid place-items-center ${className}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
        <path d={BLOBS[variant % BLOBS.length]} className="fill-current" />
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}

/**
 * Fades content up the first time it scrolls into view.
 * Only content that starts below the screen is ever hidden, so nothing visible
 * disappears while the page's JavaScript is still loading.
 */
export function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'idle' | 'hidden' | 'shown'>('idle');
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen: leave it be
    setState('hidden');
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setState('shown'); io.disconnect(); }
    }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={state === 'shown' ? { transitionDelay: `${delay}ms` } : undefined}
      className={`${state === 'idle' ? '' : 'transition duration-700 ease-out'} ${state === 'hidden' ? 'translate-y-6 opacity-0' : ''} ${className}`}>
      {children}
    </div>
  );
}

/** First-screen entrance done in CSS only — plays even before JavaScript loads. */
export function Enter({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  return <div className={`animate-enter ${className}`} style={{ animationDelay: `${delay}ms` }}>{children}</div>;
}

/** Endless horizontal strip. Content is rendered twice so the loop is seamless. */
export function Marquee({ children, reverse, className = '' }: { children: React.ReactNode; reverse?: boolean; className?: string }) {
  return (
    <div className={`group flex overflow-hidden ${className}`}>
      <div className={`flex w-max shrink-0 group-hover:[animation-play-state:paused] ${reverse ? 'animate-marquee-rev' : 'animate-marquee'}`}>
        <div className="flex shrink-0">{children}</div>
        <div className="flex shrink-0" aria-hidden>{children}</div>
      </div>
    </div>
  );
}

/** Counts up to `to` the first time it is seen. */
export function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(to);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 1400);
        setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref} className="tabular-nums">{n}{suffix}</span>;
}

/** Moves an element at a fraction of the scroll speed for a sense of depth. */
export function useParallax<T extends HTMLElement>(speed = 0.15) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.parentElement!.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(frame); };
  }, [speed]);
  return ref;
}
