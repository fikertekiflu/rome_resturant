'use client';
import { useEffect, useState } from 'react';
import { Camera, Close, Plus, Tray } from '@/components/icons';
import { shrinkImage } from '@/lib/resize';
import { useToast } from '@/components/toast';
import { PageHead } from './shell';
import { Switch } from './menu-editor';
import { ListRowSkeleton } from './skeleton';
import { api, br, thumb } from '@/lib/format';
import {
  CATERING_CATEGORIES,
  CATERING_CATEGORY_LABELS,
  type CateringCategory,
  type CateringPackage,
} from '@/lib/types';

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
  const [packages, setPackages] = useState<CateringPackage[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const toast = useToast();

  const loadPackages = () =>
    api<{ packages: CateringPackage[] }>('/api/admin/catering/packages').then((d) => setPackages(d.packages));

  useEffect(() => {
    loadPackages().catch(() => setPackages([]));
  }, []);

  return (
    <>
      <PageHead
        title="Agelgel"
        sub="Trays customers add into a normal order"
        right={
          <button
            className="btn btn-ink btn-sm active:scale-95"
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
        }
      />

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
          setPackages((list) => list?.map((x) => (x.id === p.id ? { ...x, available: !x.available } : x)) ?? null);
          try {
            const { package: next } = await api<{ package: CateringPackage }>(
              `/api/admin/catering/packages/${p.id}`,
              { method: 'PATCH', body: { available: !p.available } }
            );
            setPackages((list) => list!.map((x) => (x.id === next.id ? next : x)));
          } catch (err) {
            setPackages((list) => list?.map((x) => (x.id === p.id ? p : x)) ?? null);
            toast((err as Error).message, true);
          }
        }}
      />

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
    <div className="mx-auto max-w-3xl px-5 pt-2">
      {!packages && (
        <div className="space-y-3 py-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <ListRowSkeleton key={i} />
          ))}
        </div>
      )}
      {packages?.length === 0 && (
        <div className="px-6 py-16 text-center text-muted">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-paper-2 text-ink-2">
            <Tray className="size-6" />
          </div>
          <p className="mb-1 font-serif text-xl text-ink">No trays yet</p>
          Add an agelgel package customers can put in their order.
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
                <button className="flex min-w-0 flex-1 items-center gap-3 text-left active:scale-[.99]" onClick={() => onEdit(p)}>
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
          <h2 className="font-serif text-2xl font-medium">{isNew ? 'New tray' : 'Edit tray'}</h2>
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
              <span className="text-sm text-muted">Shows on the agelgel page</span>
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
            <span className="text-sm text-muted">Shown on the agelgel page.</span>
          </span>
          <Switch on={d.available} onChange={() => setD({ ...d, available: !d.available })} label="Available" />
        </div>

        <div className="flex gap-2">
          {!isNew && (
            <button type="button" onClick={remove} className="btn btn-line text-red">
              Delete
            </button>
          )}
          <button className="btn btn-ink flex-1 active:scale-[.98]" disabled={busy}>
            {busy ? 'Saving…' : isNew ? 'Add tray' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
