import type { CSSProperties } from 'react';

export function Skeleton({
  className = '',
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <div className={`animate-pulse rounded-lg bg-line/70 ${className}`} style={style} />;
}

export function OrderTicketSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card p-4">
      <div className="flex justify-between">
        <Skeleton className="h-7 w-16" />
        <Skeleton className="h-4 w-14" />
      </div>
      <Skeleton className="mt-3 h-4 w-40" />
      <Skeleton className="mt-2 h-4 w-56" />
      <div className="mt-4 space-y-2 border-t border-dashed border-line pt-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-[80%]" />
      </div>
      <Skeleton className="mt-4 h-12 w-full rounded-[10px]" />
    </div>
  );
}

export function StatsSkeleton() {
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-[16px] border border-line-soft bg-card p-3.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-3 h-7 w-24" />
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-[20px] border border-line-soft bg-card p-5">
        <Skeleton className="mb-4 h-5 w-32" />
        <div className="flex h-44 items-end gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="flex-1 rounded-t-[4px]" style={{ height: `${30 + ((i * 17) % 60)}%` }} />
          ))}
        </div>
      </div>
      <div className="mt-8 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}

export function ListRowSkeleton() {
  return (
    <div className="flex items-center gap-3 border-b border-line-soft py-3">
      <Skeleton className="size-12 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-2 h-3 w-24" />
      </div>
      <Skeleton className="h-7 w-12 rounded-full" />
    </div>
  );
}
