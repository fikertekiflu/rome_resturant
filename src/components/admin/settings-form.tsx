'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';
import { PageHead } from './shell';
import { Switch } from './menu-editor';
import { Skeleton } from './skeleton';
import { api } from '@/lib/format';
import type { ShopSettings } from '@/lib/types';

export function SettingsForm() {
  const toast = useToast();
  const router = useRouter();
  const [s, setS] = useState<ShopSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api<{ settings: ShopSettings }>('/api/admin/settings').then((d) => setS(d.settings)); }, []);

  async function toggleOpen() {
    if (!s) return;
    const is_open = !s.is_open;
    setS({ ...s, is_open });
    try {
      await api('/api/admin/settings', { method: 'PATCH', body: { is_open } });
      toast(is_open ? 'Taking orders again' : 'Ordering paused');
    } catch (err) {
      setS({ ...s });
      toast((err as Error).message, true);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!s) return;
    setSaving(true);
    try {
      const { settings } = await api<{ settings: ShopSettings }>('/api/admin/settings', { method: 'PATCH', body: s });
      setS(settings);
      toast('Saved');
    } catch (err) { toast((err as Error).message, true); }
    setSaving(false);
  }

  async function logout() {
    await api('/api/admin/logout', { method: 'POST' });
    router.refresh();
  }

  if (!s) {
    return (
      <>
        <PageHead title="Settings" />
        <div className="mx-auto max-w-3xl space-y-4 px-5">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-3/4 rounded-xl" />
        </div>
      </>
    );
  }

  const num = (k: 'delivery_fee' | 'min_order' | 'eta_minutes') => ({
    value: String(s[k]),
    inputMode: 'numeric' as const,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: Number(e.target.value.replace(/\D/g, '')) || 0 }),
  });

  return (
    <>
      <PageHead title="Settings" />
      <div className="mx-auto max-w-3xl px-5">
        <div className={`flex items-center gap-4 rounded-2xl border p-4 ${s.is_open ? 'border-green bg-green-soft' : 'border-red/40 bg-red-soft'}`}>
          <div className="flex-1">
            <p className="font-semibold">{s.is_open ? 'Taking orders' : 'Ordering paused'}</p>
            <p className="text-sm text-ink-2">
              {s.is_open ? 'Customers can order now. Turn off when the kitchen closes.' : 'Customers see your closed message.'}
            </p>
          </div>
          <Switch on={s.is_open} onChange={toggleOpen} label="Taking orders" />
        </div>

        <form onSubmit={save} className="mt-8">
          <h2 className="mb-3 font-serif text-xl font-medium">Delivery</h2>
          <div className="grid grid-cols-3 gap-3">
            <label className="block"><span className="label">Fee (Br)</span><input className="input tabular-nums" {...num('delivery_fee')} /></label>
            <label className="block"><span className="label">Min. order</span><input className="input tabular-nums" {...num('min_order')} /></label>
            <label className="block"><span className="label">Time (min)</span><input className="input tabular-nums" {...num('eta_minutes')} /></label>
          </div>

          <h2 className="mb-3 mt-8 font-serif text-xl font-medium">Shop</h2>
          <label className="mb-3.5 block"><span className="label">Phone customers can call</span>
            <input className="input" type="tel" placeholder="0911 000 000" value={s.phone} onChange={(e) => setS({ ...s, phone: e.target.value })} /></label>
          <label className="mb-3.5 block"><span className="label">Opening hours <small className="font-normal text-muted">(shown on the home page)</small></span>
            <input className="input" placeholder="Every day, 7:00 – 22:00" value={s.hours} onChange={(e) => setS({ ...s, hours: e.target.value })} /></label>
          <label className="mb-3.5 block"><span className="label">Address</span>
            <input className="input" placeholder="Street, area, landmark" value={s.address} onChange={(e) => setS({ ...s, address: e.target.value })} /></label>
          <label className="mb-5 block"><span className="label">Message when closed</span>
            <textarea className="input min-h-16" rows={2} value={s.closed_message} onChange={(e) => setS({ ...s, closed_message: e.target.value })} /></label>

          <button className="btn btn-ink w-full md:w-auto" disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button>
        </form>

        <div className="mt-12 flex items-center justify-between border-t border-line pt-5 text-sm">
          <a href="/" target="_blank" className="font-medium text-green">View customer site →</a>
          <button onClick={logout} className="font-medium text-muted">Sign out</button>
        </div>
      </div>
    </>
  );
}
