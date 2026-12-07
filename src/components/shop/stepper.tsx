'use client';
import { Minus, Plus } from '@/components/icons';

export function Stepper({ qty, onChange, light, label }: {
  qty: number; onChange: (q: number) => void; light?: boolean; label: string;
}) {
  return (
    <div className={`flex h-9 items-center rounded-full ${light ? 'border border-line bg-card text-ink' : 'bg-ink text-paper'}`}>
      <button type="button" className="grid h-9 w-[34px] place-items-center" onClick={() => onChange(qty - 1)} aria-label={`Remove one ${label}`}>
        <Minus className="size-4" />
      </button>
      <output className="min-w-4 text-center text-sm font-semibold tabular-nums">{qty}</output>
      <button type="button" className="grid h-9 w-[34px] place-items-center" onClick={() => onChange(qty + 1)} aria-label={`Add one ${label}`}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}
