'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Book, Chart, Receipt, Sliders, Tray } from '@/components/icons';
import { LiveProvider, useLive } from './live';

const NAV = [
  { href: '/admin', label: 'Orders', Icon: Receipt },
  { href: '/admin/catering', label: 'Catering', Icon: Tray },
  { href: '/admin/today', label: 'Analytics', Icon: Chart },
  { href: '/admin/menu', label: 'Menu', Icon: Book },
  { href: '/admin/settings', label: 'Settings', Icon: Sliders },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <LiveProvider>
      <div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
        <SideNav />
        <div className="min-w-0 pb-24 md:pb-10">{children}</div>
        <BottomNav />
      </div>
    </LiveProvider>
  );
}

function useNewCount() {
  const { orders, catering } = useLive();
  return {
    orders: orders.filter((o) => o.status === 'new').length,
    catering: catering.filter((r) => r.status === 'new').length,
  };
}

function isOn(path: string, href: string) {
  return href === '/admin' ? path === '/admin' : path.startsWith(href);
}

function BottomNav() {
  const path = usePathname();
  const fresh = useNewCount();
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-paper/95 pt-1.5 backdrop-blur md:hidden">
      {NAV.map(({ href, label, Icon }) => {
        const on = isOn(path, href);
        const badge = href === '/admin' ? fresh.orders : href === '/admin/catering' ? fresh.catering : 0;
        return (
          <Link
            key={href}
            href={href}
            className={`relative flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium ${on ? 'text-ink' : 'text-muted'}`}
          >
            <Icon className={`size-[22px] ${on ? '[stroke-width:2]' : ''}`} />
            {label}
            {badge > 0 && (
              <span className="absolute left-1/2 top-0 ml-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red px-1 text-[11px] font-semibold text-white">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function SideNav() {
  const path = usePathname();
  const fresh = useNewCount();
  const { connected } = useLive();
  return (
    <aside className="sticky top-0 hidden h-screen flex-col border-r border-line px-4 py-8 md:flex">
      <p className="px-3 text-[11px] uppercase tracking-[.14em] text-muted">Kitchen</p>
      <p className="mb-8 px-3 font-serif text-3xl font-medium">
        Rome<span className="ml-0.5 inline-block size-1.5 rounded-full bg-mustard" />
      </p>
      {NAV.map(({ href, label, Icon }) => {
        const badge = href === '/admin' ? fresh.orders : href === '/admin/catering' ? fresh.catering : 0;
        return (
          <Link
            key={href}
            href={href}
            className={`mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
              isOn(path, href) ? 'bg-paper-2 text-ink' : 'text-ink-2 hover:bg-paper-2/60'
            }`}
          >
            <Icon />
            {label}
            {badge > 0 && (
              <span className="ml-auto rounded-full bg-red px-1.5 text-[11px] font-semibold text-white">{badge}</span>
            )}
          </Link>
        );
      })}
      <p className="mt-auto flex items-center gap-2 px-3 text-xs text-muted">
        <span className={`size-1.5 rounded-full ${connected ? 'bg-green' : 'bg-mustard'}`} />
        {connected ? 'Live' : 'Reconnecting…'}
      </p>
    </aside>
  );
}

/** Page title row used by every admin screen. */
export function PageHead({ title, sub, right }: { title: string; sub?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <header className="mx-auto flex max-w-3xl items-end justify-between gap-4 px-5 pb-4 pt-7 md:pt-10">
      <div>
        <h1 className="font-serif text-[30px] font-medium leading-tight tracking-[-.01em]">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </header>
  );
}
