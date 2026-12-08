'use client';
import { useEffect, useMemo, useState } from 'react';
import { Camera, Close, Plus, Search } from '@/components/icons';
import { shrinkImage } from '@/lib/resize';
import { useToast } from '@/components/toast';
import { PageHead } from './shell';
import { ListRowSkeleton } from './skeleton';
import { api, thumb } from '@/lib/format';
import type { Category, Item } from '@/lib/types';

type Draft = {
  id?: number; name: string; name_am: string; description: string; price: string;
  category_id: number; image: string; featured: boolean;
};

export function MenuEditor() {
  const toast = useToast();
  const [cats, setCats] = useState<Category[] | null>(null);
  const [query, setQuery] = useState('');
  const [onlySoldOut, setOnlySoldOut] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);

  const load = () => api<{ categories: Category[] }>('/api/admin/items').then((d) => setCats(d.categories));
  useEffect(() => { load().catch(() => setCats([])); }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (cats ?? [])
      .map((c) => ({ ...c, items: c.items.filter((i) =>
        (!q || i.name.toLowerCase().includes(q) || i.name_am.includes(q)) && (!onlySoldOut || !i.available)) }))
      .filter((c) => c.items.length || (!q && !onlySoldOut));
  }, [cats, query, onlySoldOut]);

  const soldOut = cats?.reduce((n, c) => n + c.items.filter((i) => !i.available).length, 0) ?? 0;
  const noPhoto = cats?.reduce((n, c) => n + c.items.filter((i) => !i.image).length, 0) ?? 0;

  function patchLocal(item: Item) {
    setCats((cs) => cs!.map((c) => ({ ...c, items: c.items.map((i) => (i.id === item.id ? { ...item, available: !!item.available } : i)) })));
  }

  async function toggle(item: Item) {
    patchLocal({ ...item, available: !item.available }); // feels instant
    try {
      await api(`/api/admin/items/${item.id}`, { method: 'PATCH', body: { available: !item.available } });
    } catch (err) {
      patchLocal(item);
      toast((err as Error).message, true);
    }
  }

  async function addCategory() {
    const name = window.prompt('New category name (e.g. Desserts):');
    if (!name?.trim()) return;
    try {
      await api('/api/admin/categories', { method: 'POST', body: { name } });
      await load();
      toast('Category added');
    } catch (err) { toast((err as Error).message, true); }
  }

  return (
    <>
      <PageHead
        title="Menu"
        sub={cats ? `${cats.reduce((n, c) => n + c.items.length, 0)} items${soldOut ? ` · ${soldOut} sold out` : ''}${noPhoto ? ` · ${noPhoto} without photo` : ''}` : ' '}
        right={cats?.length ? (
          <button className="btn btn-ink btn-sm" onClick={() => setDraft({ name: '', name_am: '', description: '', price: '', category_id: cats[0].id, image: '', featured: false })}>
            <Plus className="size-4" /> Add item
          </button>
        ) : null}
      />

      <div className="sticky top-0 z-20 border-b border-line bg-paper pb-3">
        <div className="mx-auto flex max-w-3xl gap-2 px-5">
          <label className="flex flex-1 items-center gap-2 rounded-[10px] border border-line bg-card px-3 text-muted">
            <Search className="size-[18px]" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find an item"
              className="h-10 flex-1 bg-transparent text-base text-ink outline-none" />
          </label>
          <button onClick={() => setOnlySoldOut((v) => !v)}
            className={`rounded-[10px] border px-3 text-sm font-medium ${onlySoldOut ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink-2'}`}>
            Sold out
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-5">
        {!cats && (
          <div className="space-y-3 py-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <ListRowSkeleton key={i} />
            ))}
          </div>
        )}
        {shown.map((c) => (
          <section key={c.id} className="pt-7">
            <h2 className="mb-1 flex items-baseline justify-between font-serif text-xl font-medium">
              {c.name}
              <span className="font-ethiopic text-sm font-normal text-muted">{c.name_am}</span>
            </h2>
            {c.items.length === 0 && <p className="py-3 text-sm text-muted">No items yet.</p>}
            {c.items.map((i) => (
              <div key={i.id} className="flex items-center gap-3 border-b border-line-soft py-3 last:border-0">
                <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setDraft({ ...i, price: String(i.price) })}>
                  {i.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb(i.image, 48)} alt="" className={`size-12 shrink-0 rounded-lg object-cover ${i.available ? '' : 'opacity-50 grayscale'}`} />
                  ) : (
                    <span className="grid size-12 shrink-0 place-items-center rounded-lg border border-dashed border-line text-muted"><Camera className="size-[18px]" /></span>
                  )}
                  <span className="min-w-0">
                    <span className={`block truncate font-medium ${i.available ? '' : 'text-muted line-through'}`}>{i.name}</span>
                    <span className="text-sm tabular-nums text-muted">{i.price} Br{i.featured && <span className="ml-2 text-mustard">● Home page</span>}</span>
                  </span>
                </button>
                <Switch on={i.available} onChange={() => toggle(i)} label={`${i.name} available`} />
              </div>
            ))}
          </section>
        ))}
        {cats && !query && !onlySoldOut && (
          <button onClick={addCategory} className="mt-8 w-full rounded-[10px] border border-dashed border-line py-3.5 text-sm font-medium text-ink-2">
            + New category
          </button>
        )}
      </div>

      {draft && cats && (
        <ItemSheet draft={draft} cats={cats} onClose={() => setDraft(null)}
          onSaved={() => { setDraft(null); load(); }} />
      )}
    </>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={onChange}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-green' : 'bg-line'}`}>
      <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow-sm transition-[left] ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}

function ItemSheet({ draft, cats, onClose, onSaved }: {
  draft: Draft; cats: Category[]; onClose: () => void; onSaved: () => void;
}) {
  const toast = useToast();
  const [d, setD] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [dropPhoto, setDropPhoto] = useState(false);
  const isNew = !d.id;
  const preview = photo?.url ?? (dropPhoto ? '' : d.image);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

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
      const body = { name: d.name, name_am: d.name_am, description: d.description, price: d.price, category_id: d.category_id, featured: d.featured };
      const { item } = await api<{ item: Item }>(isNew ? '/api/admin/items' : `/api/admin/items/${d.id}`, {
        method: isNew ? 'POST' : 'PATCH',
        body,
      });
      if (isNew && d.featured) await api(`/api/admin/items/${item.id}`, { method: 'PATCH', body: { featured: true } });
      if (photo) {
        const form = new FormData();
        form.append('file', photo.blob, 'photo.jpg');
        const res = await fetch(`/api/admin/items/${item.id}/image`, { method: 'POST', body: form });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Photo upload failed.');
      } else if (dropPhoto && d.image) {
        await api(`/api/admin/items/${item.id}/image`, { method: 'DELETE' });
      }
      toast(isNew ? 'Item added' : 'Saved');
      onSaved();
    } catch (err) {
      toast((err as Error).message, true);
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete “${d.name}” from the menu? Past orders keep their record.`)) return;
    try {
      await api(`/api/admin/items/${d.id}`, { method: 'DELETE' });
      toast('Deleted');
      onSaved();
    } catch (err) { toast((err as Error).message, true); }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 md:items-center" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()}
        className="pb-safe max-h-[92vh] w-full max-w-lg animate-rise overflow-y-auto rounded-t-2xl bg-paper px-5 pt-4 md:rounded-2xl md:pb-5">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line md:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-medium">{isNew ? 'New item' : 'Edit item'}</h2>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full text-muted" aria-label="Close"><Close /></button>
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
                <button type="button" onClick={() => { setPhoto(null); setDropPhoto(true); }}
                  className="btn btn-sm bg-card/95 text-red shadow-sm">Remove</button>
              </div>
            </div>
          ) : (
            <label className="flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-card text-ink-2">
              <Camera className="size-7" />
              <span className="font-medium">Add a photo</span>
              <span className="text-sm text-muted">Take one now or pick from your gallery</span>
              <input type="file" accept="image/*" className="sr-only" onChange={pick} />
            </label>
          )}
        </div>

        <label className="mb-3.5 block"><span className="label">Name</span>
          <input className="input" required value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></label>
        <label className="mb-3.5 block"><span className="label">Name in Amharic</span>
          <input className="input font-ethiopic" value={d.name_am} onChange={(e) => setD({ ...d, name_am: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="mb-3.5 block"><span className="label">Price (Br)</span>
            <input className="input tabular-nums" inputMode="numeric" required value={d.price}
              onChange={(e) => setD({ ...d, price: e.target.value.replace(/\D/g, '') })} /></label>
          <label className="mb-3.5 block"><span className="label">Category</span>
            <select className="input" value={d.category_id} onChange={(e) => setD({ ...d, category_id: Number(e.target.value) })}>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></label>
        </div>
        <label className="mb-5 block"><span className="label">Short description <small className="font-normal text-muted">(optional)</small></span>
          <textarea className="input min-h-16" rows={2} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></label>

        <div className="mb-5 flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3">
          <span className="flex-1">
            <span className="block font-medium">Show on home page</span>
            <span className="text-sm text-muted">Listed under “House favourites”.</span>
          </span>
          <Switch on={d.featured} onChange={() => setD({ ...d, featured: !d.featured })} label="Show on home page" />
        </div>

        <div className="flex gap-2">
          {!isNew && <button type="button" onClick={remove} className="btn btn-line text-red">Delete</button>}
          <button className="btn btn-ink flex-1" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Add to menu' : 'Save changes'}</button>
        </div>
      </form>
    </div>
  );
}
