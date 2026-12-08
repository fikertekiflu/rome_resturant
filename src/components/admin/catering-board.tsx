'use client';
import { useEffect, useState } from 'react';
import { Bell, Camera, Close, Phone, Plus, Tray } from '@/components/icons';
import { shrinkImage } from '@/lib/resize';
import { useToast } from '@/components/toast';
import { askPermission, permission, type Permission } from '@/lib/notify';
import { PageHead } from './shell';
import { useLive } from './live';
import { Switch } from './menu-editor';
import { api, br, clock, minutesAgo, prettyPhone, thumb } from '@/lib/format';
import {
  CATERING_CATEGORIES,
  CATERING_CATEGORY_LABELS,
  type CateringCategory,
  type CateringPackage,
  type CateringRequest,
  type CateringStatus,
} from '@/lib/types';

type View = 'requests' | 'packages';
type ReqTab = 'new' | 'confirmed' | 'done';

const NEXT: Partial<Record<CateringStatus, { to: CateringStatus; label: string }>> = {
  new: { to: 'confirmed', label: 'Confirm with customer' },
  confirmed: { to: 'done', label: 'Mark done' },
};

type Draft = {
  id?: number;
  name: string;
  name_am: string;
  description: string;
  category: CateringCategory;
  serves: string;
  price: string;
  image: string;
  available: boolean;
};

export function CateringBoard() {
  const { catering, connected, upsertCatering } = useLive();
  const [view, setView] = useState<View>('requests');
  const [tab, setTab] = useState<ReqTab>('new');
  const [history, setHistory] = useState<CateringRequest[] | null>(null);
  const [packages, setPackages] = useState<CateringPackage[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const toast = useToast();

  const loadPackages = () =>
    api<{ packages: CateringPackage[] }>('/api/admin/catering/packages').then((d) => setPackages(d.packages));

  useEffect(() => {
    if (view === 'packages') loadPackages().catch(() => setPackages([]));
  }, [view]);

  useEffect(() => {
    if (tab !== 'done') return;
    api<{ requests: CateringRequest[] }>('/api/admin/catering/requests?scope=history')
      .then((d) => setHistory(d.requests))
      .catch(() => setHistory([]));
  }, [tab, catering]);

  const counts = {
    new: catering.filter((r) => r.status === 'new').length,
    confirmed: catering.filter((r) => r.status === 'confirmed').length,
  };
  const list = tab === 'done' ? history ?? [] : catering.filter((r) => r.status === tab);

  async function setStatus(r: CateringRequest, status: CateringStatus, reason?: string) {
    try {
      const { request } = await api<{ request: CateringRequest }>(`/api/admin/catering/requests/${r.id}`, {
        method: 'PATCH',
        body: { status, reason },
      });
      upsertCatering(request);
      if (status === 'done' || status === 'cancelled') {
        setHistory((h) => (h ? [request, ...h.filter((x) => x.id !== request.id)] : [request]));
      }
    } catch (err) {
      toast((err as Error).message, true);
    }
  }

  return (
    <>
      <PageHead
        title="Catering"
        sub={
          <span className="inline-flex items-center gap-1.5 md:hidden">
            <span className={`size-1.5 rounded-full ${connected ? 'bg-green' : 'bg-mustard'}`} />
            {connected ? 'Live' : 'Reconnecting…'}
          </span>
        }
        right={
          <div className="flex items-center gap-2">
            <AlertsButton />
            {view === 'packages' && (
              <button
                className="btn btn-ink btn-sm"
                onClick={() =>
                  setDraft({
                    name: '',
                    name_am: '',
                    description: '',
                    category: 'non_fasting',
                    serves: '10',
                    price: '',
                    image: '',
                    available: true,
                  })
                }
              >
                <Plus className="size-4" /> Add
              </button>
            )}
          </div>
        }
      />

      <div className="sticky top-0 z-20 border-b border-line bg-paper">
        <div className="mx-auto flex max-w-3xl px-3">
          {(
            [
              ['requests', 'Requests', counts.new],
              ['packages', 'Packages', 0],
            ] as const
          ).map(([key, label, n]) => (
            <button
              key={key}
              onClick={() => setView(key)}
              className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-3 text-sm ${
                view === key ? 'border-ink font-semibold text-ink' : 'border-transparent text-muted'
              }`}
            >
              {label}
              {n > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[11px] font-semibold text-white">
                  {n}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {view === 'requests' ? (
        <>
          <div className="sticky top-[49px] z-20 border-b border-line bg-paper/95 backdrop-blur">
            <div className="mx-auto flex max-w-3xl px-3">
              {(
                [
                  ['new', 'New'],
                  ['confirmed', 'Confirmed'],
                  ['done', 'Done'],
                ] as const
              ).map(([key, label]) => {
                const n = key === 'done' ? 0 : counts[key];
                return (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-3 text-sm ${
                      tab === key ? 'border-ink font-semibold text-ink' : 'border-transparent text-muted'
                    }`}
                  >
                    {label}
                    {n > 0 && (
                      <span
                        className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-semibold tabular-nums ${
                          key === 'new' ? 'bg-red text-white' : 'bg-paper-2 text-ink-2'
                        }`}
                      >
                        {n}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mx-auto grid max-w-3xl gap-3 px-4 pt-4 lg:grid-cols-2">
            {tab === 'done' && !history ? (
              <p className="col-span-full py-16 text-center text-muted">Loading…</p>
            ) : list.length === 0 ? (
              <Empty tab={tab} />
            ) : (
              list.map((r) => <RequestTicket key={r.id} request={r} onStatus={setStatus} />)
            )}
          </div>
        </>
      ) : (
        <PackagesPanel
          packages={packages}
          onEdit={(p) =>
            setDraft({
              id: p.id,
              name: p.name,
              name_am: p.name_am,
              description: p.description,
              category: p.category,
              serves: String(p.serves),
              price: String(p.price),
              image: p.image,
              available: p.available,
            })
          }
          onToggle={async (p) => {
            try {
              const { package: next } = await api<{ package: CateringPackage }>(
                `/api/admin/catering/packages/${p.id}`,
                { method: 'PATCH', body: { available: !p.available } }
              );
              setPackages((list) => list!.map((x) => (x.id === next.id ? next : x)));
            } catch (err) {
              toast((err as Error).message, true);
            }
          }}
        />
      )}

      {draft && (
        <PackageSheet
          draft={draft}
          onClose={() => setDraft(null)}
          onSaved={() => {
            setDraft(null);
            loadPackages();
          }}
        />
      )}
    </>
  );
}

function Empty({ tab }: { tab: ReqTab }) {
  const text = {
    new: ['No new catering requests', 'Keep this screen open — you’ll hear a chime when one arrives.'],
    confirmed: ['Nothing confirmed yet', 'Accepted requests show up here until the event is done.'],
    done: ['No finished requests yet', ''],
  }[tab];
  return (
    <div className="col-span-full px-6 py-16 text-center text-muted">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-paper-2 text-ink-2">
        <Tray className="size-6" />
      </div>
      <p className="mb-1 font-serif text-xl text-ink">{text[0]}</p>
      {text[1]}
    </div>
  );
}

function AlertsButton() {
  const { sound, setSound } = useLive();
  const [perm, setPerm] = useState<Permission>('unsupported');
  useEffect(() => setPerm(permission()), []);
  const on = sound && (perm === 'granted' || perm === 'unsupported' || perm === 'denied');

  async function click() {
    if (on) return setSound(false);
    setSound(true);
    setPerm(await askPermission());
  }

  return (
    <button
      onClick={click}
      aria-pressed={on}
      className={`btn btn-sm gap-1.5 ${on ? 'border border-green bg-green-soft text-green' : 'btn-ink'}`}
    >
      <Bell className="size-4" />
      {on ? 'Alerts on' : 'Alerts'}
    </button>
  );
}

function RequestTicket({
  request: r,
  onStatus,
}: {
  request: CateringRequest;
  onStatus: (r: CateringRequest, status: CateringStatus, reason?: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [, tick] = useState(0);
  const next = NEXT[r.status];
  const isNew = r.status === 'new';
  const done = r.status === 'done' || r.status === 'cancelled';

  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  async function move(status: CateringStatus, reason?: string) {
    setBusy(true);
    try {
      await onStatus(r, status, reason);
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    const reason = window.prompt(`Cancel catering #${r.id}? Reason:`, '');
    if (reason !== null) move('cancelled', reason);
  }

  const eventLabel = [r.event_date, r.event_time].filter(Boolean).join(' · ');

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-card ${
        isNew ? 'border-ink shadow-[0_2px_0_var(--color-ink)]' : 'border-line'
      }`}
    >
      <header className="flex items-baseline justify-between gap-3 px-4 pt-3.5">
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-2xl font-medium tabular-nums">#{r.id}</span>
          {isNew && (
            <span className="rounded bg-mustard px-1.5 py-px text-[11px] font-semibold uppercase tracking-wide text-ink">
              New
            </span>
          )}
          {r.status === 'confirmed' && (
            <span className="rounded bg-green-soft px-1.5 py-px text-[11px] font-semibold uppercase tracking-wide text-green">
              Confirmed
            </span>
          )}
          {r.status === 'done' && <span className="text-xs font-medium text-green">Done</span>}
          {r.status === 'cancelled' && <span className="text-xs font-medium text-red">Cancelled</span>}
        </div>
        <span className="text-[13px] text-muted" title={clock(r.created_at)}>
          {done ? clock(r.created_at) : minutesAgo(r.created_at)}
        </span>
      </header>

      <div className="px-4 pb-3 pt-2">
        <p className="font-medium">{r.customer_name}</p>
        <p className="text-sm text-ink-2">
          {r.area}
          <span className="text-muted"> · {r.people} people</span>
        </p>
        <p className="mt-1 text-sm font-medium text-ink">{eventLabel || 'Date TBD'}</p>
        <div className="mt-2.5">
          <a href={`tel:${r.phone}`} className="btn btn-line btn-sm gap-1.5 tabular-nums">
            <Phone className="size-4" />
            {prettyPhone(r.phone)}
          </a>
        </div>
      </div>

      <div className="mx-4 border-t border-dashed border-line py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[.12em] text-muted">Package</p>
            <p className="mt-0.5 font-medium leading-snug">{r.package_name}</p>
          </div>
          {r.package_price > 0 && (
            <span className="shrink-0 text-base font-semibold tabular-nums">{br(r.package_price)}</span>
          )}
        </div>
      </div>

      {r.notes && (
        <p className="mx-4 mb-2 rounded-lg bg-mustard-soft px-3 py-2 text-sm">
          <span className="font-semibold">Note: </span>
          {r.notes}
        </p>
      )}
      {r.status === 'cancelled' && r.cancel_reason && (
        <p className="mx-4 mb-2 text-sm text-red">Reason: {r.cancel_reason}</p>
      )}

      <div className="flex items-center justify-between border-t border-line-soft px-4 py-3 text-sm">
        <span className="text-muted">
          {r.code} · {r.payment === 'telebirr' ? 'telebirr' : 'Cash'}
        </span>
        {r.package_price > 0 && <span className="font-semibold tabular-nums text-ink">{br(r.package_price)}</span>}
      </div>

      {!done && (
        <div className="flex gap-2 px-4 pb-4">
          {next && (
            <button
              onClick={() => move(next.to)}
              disabled={busy}
              className={`btn flex-1 ${isNew ? 'btn-green' : 'btn-ink'}`}
            >
              {busy ? 'Saving…' : next.label}
            </button>
          )}
          {r.status !== 'cancelled' && (
            <button onClick={cancel} disabled={busy} className="btn btn-line px-4 text-red">
              Cancel
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function PackagesPanel({
  packages,
  onEdit,
  onToggle,
}: {
  packages: CateringPackage[] | null;
  onEdit: (p: CateringPackage) => void;
  onToggle: (p: CateringPackage) => void;
}) {
  const groups = CATERING_CATEGORIES.map((cat) => ({
    cat,
    items: (packages ?? []).filter((p) => p.category === cat),
  })).filter((g) => g.items.length);

  return (
    <div className="mx-auto max-w-3xl px-5 pt-4">
      {!packages && <p className="py-16 text-center text-muted">Loading…</p>}
      {packages?.length === 0 && (
        <div className="px-6 py-16 text-center text-muted">
          <p className="mb-1 font-serif text-xl text-ink">No packages yet</p>
          Add an agelgel tray customers can request.
        </div>
      )}
      {groups.map(({ cat, items }) => (
        <section key={cat} className="mb-6">
          <h2 className="mb-2.5 flex items-baseline gap-2 font-serif text-lg font-medium">
            {CATERING_CATEGORY_LABELS[cat].en}
            <span className="font-ethiopic text-sm font-normal text-muted">{CATERING_CATEGORY_LABELS[cat].am}</span>
            <span className="ml-auto text-xs font-sans font-normal text-muted">{items.length}</span>
          </h2>
          <div className="space-y-2.5">
            {items.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 rounded-[16px] border border-line-soft bg-card p-2.5"
              >
                <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onEdit(p)}>
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumb(p.image, 80)}
                      alt=""
                      className={`size-14 shrink-0 rounded-[12px] object-cover ${p.available ? '' : 'opacity-50 grayscale'}`}
                    />
                  ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-[12px] border border-dashed border-line text-muted">
                      <Camera className="size-[18px]" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className={`block truncate font-medium ${p.available ? '' : 'text-muted line-through'}`}>
                      {p.name}
                    </span>
                    <span className="text-sm tabular-nums text-muted">
                      {br(p.price)} · ~{p.serves} people
                    </span>
                  </span>
                </button>
                <Switch on={p.available} onChange={() => onToggle(p)} label={`${p.name} available`} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function PackageSheet({
  draft,
  onClose,
  onSaved,
}: {
  draft: Draft;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [d, setD] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [dropPhoto, setDropPhoto] = useState(false);
  const isNew = !d.id;
  const preview = photo?.url ?? (dropPhoto ? '' : d.image);

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url);
    },
    [photo]
  );

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const blob = await shrinkImage(file);
    setPhoto({ blob, url: URL.createObjectURL(blob) });
    setDropPhoto(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        name: d.name,
        name_am: d.name_am,
        description: d.description,
        category: d.category,
        price: d.price,
        serves: d.serves,
        available: d.available,
      };
      const { package: pkg } = await api<{ package: CateringPackage }>(
        isNew ? '/api/admin/catering/packages' : `/api/admin/catering/packages/${d.id}`,
        { method: isNew ? 'POST' : 'PATCH', body }
      );
      if (photo) {
        const form = new FormData();
        form.append('file', photo.blob, 'photo.jpg');
        const res = await fetch(`/api/admin/catering/packages/${pkg.id}/image`, { method: 'POST', body: form });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Photo upload failed.');
      } else if (dropPhoto && d.image) {
        await api(`/api/admin/catering/packages/${pkg.id}/image`, { method: 'DELETE' });
      }
      toast(isNew ? 'Package added' : 'Saved');
      onSaved();
    } catch (err) {
      toast((err as Error).message, true);
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete “${d.name}”?`)) return;
    try {
      await api(`/api/admin/catering/packages/${d.id}`, { method: 'DELETE' });
      toast('Deleted');
      onSaved();
    } catch (err) {
      toast((err as Error).message, true);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 md:items-center" onClick={onClose}>
      <form
        onSubmit={save}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe max-h-[92vh] w-full max-w-lg animate-rise overflow-y-auto rounded-t-2xl bg-paper px-5 pt-4 md:rounded-2xl md:pb-5"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line md:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-medium">{isNew ? 'New package' : 'Edit package'}</h2>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full text-muted" aria-label="Close">
            <Close />
          </button>
        </div>

        <div className="mb-4">
          {preview ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
              <div className="absolute bottom-2.5 right-2.5 flex gap-2">
                <label className="btn btn-sm cursor-pointer bg-card/95 text-ink shadow-sm">
                  <Camera className="size-4" /> Change
                  <input type="file" accept="image/*" className="sr-only" onChange={pick} />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPhoto(null);
                    setDropPhoto(true);
                  }}
                  className="btn btn-sm bg-card/95 text-red shadow-sm"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <label className="flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-card text-ink-2">
              <Camera className="size-7" />
              <span className="font-medium">Add a photo</span>
              <span className="text-sm text-muted">Shows on the catering page</span>
              <input type="file" accept="image/*" className="sr-only" onChange={pick} />
            </label>
          )}
        </div>

        <label className="mb-3.5 block">
          <span className="label">Name</span>
          <input className="input" required value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
        </label>
        <label className="mb-3.5 block">
          <span className="label">Name in Amharic</span>
          <input className="input font-ethiopic" value={d.name_am} onChange={(e) => setD({ ...d, name_am: e.target.value })} />
        </label>
        <label className="mb-3.5 block">
          <span className="label">Category</span>
          <select
            className="input"
            value={d.category}
            onChange={(e) => setD({ ...d, category: e.target.value as CateringCategory })}
          >
            {CATERING_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATERING_CATEGORY_LABELS[cat].en} ({CATERING_CATEGORY_LABELS[cat].am})
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="mb-3.5 block">
            <span className="label">Price (Br)</span>
            <input
              className="input tabular-nums"
              inputMode="numeric"
              required
              value={d.price}
              onChange={(e) => setD({ ...d, price: e.target.value.replace(/\D/g, '') })}
            />
          </label>
          <label className="mb-3.5 block">
            <span className="label">Serves</span>
            <input
              className="input tabular-nums"
              inputMode="numeric"
              required
              value={d.serves}
              onChange={(e) => setD({ ...d, serves: e.target.value.replace(/\D/g, '') })}
            />
          </label>
        </div>
        <label className="mb-5 block">
          <span className="label">Description</span>
          <textarea
            className="input min-h-16"
            rows={2}
            value={d.description}
            onChange={(e) => setD({ ...d, description: e.target.value })}
          />
        </label>

        <div className="mb-5 flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3">
          <span className="flex-1">
            <span className="block font-medium">Available</span>
            <span className="text-sm text-muted">Shown on the catering page.</span>
          </span>
          <Switch on={d.available} onChange={() => setD({ ...d, available: !d.available })} label="Available" />
        </div>

        <div className="flex gap-2">
          {!isNew && (
            <button type="button" onClick={remove} className="btn btn-line text-red">
              Delete
            </button>
          )}
          <button className="btn btn-ink flex-1" disabled={busy}>
            {busy ? 'Saving…' : isNew ? 'Add package' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
