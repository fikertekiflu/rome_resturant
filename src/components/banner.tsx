'use client';
import Link from 'next/link';
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Close } from '@/components/icons';

export interface BannerMsg {
  title: string;
  body?: string;
  href?: string;
  tone?: 'green' | 'ink' | 'mustard';
  sticky?: boolean; // stays until closed
}

const Ctx = createContext<(m: BannerMsg) => void>(() => {});
export const useBanner = () => useContext(Ctx);

const TONES = {
  green: 'bg-green text-white',
  ink: 'bg-ink text-paper',
  mustard: 'bg-mustard text-ink',
};

/** In-app notification that slides down from the top. Works everywhere, no permission needed. */
export function BannerProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<(BannerMsg & { key: number }) | null>(null);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((m: BannerMsg) => {
    clearTimeout(timer.current);
    setMsg({ ...m, key: Date.now() });
    setOpen(true);
    if (!m.sticky) timer.current = setTimeout(() => setOpen(false), 7000);
  }, []);

  const close = () => setOpen(false);
  const inner = msg && (
    <>
      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-current opacity-70" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{msg.title}</span>
        {msg.body && <span className="block text-sm opacity-85">{msg.body}</span>}
      </span>
    </>
  );

  return (
    <Ctx.Provider value={show}>
      {children}
      <div
        aria-live="assertive"
        className={`fixed inset-x-0 top-0 z-[90] px-3 pt-[max(12px,env(safe-area-inset-top))] transition duration-300 ease-out ${
          open ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-full opacity-0'}`}
      >
        {msg && (
          <div key={msg.key} className={`mx-auto flex max-w-[528px] items-start gap-3 rounded-2xl py-3 pl-4 pr-2 shadow-[0_12px_32px_-12px_rgba(29,27,23,.55)] ${TONES[msg.tone ?? 'ink']}`}>
            {msg.href ? (
              <Link href={msg.href} onClick={close} className="flex min-w-0 flex-1 items-start gap-3">{inner}</Link>
            ) : (
              <div className="flex min-w-0 flex-1 items-start gap-3">{inner}</div>
            )}
            <button onClick={close} className="grid size-8 shrink-0 place-items-center rounded-full opacity-70" aria-label="Dismiss">
              <Close className="size-4" />
            </button>
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
