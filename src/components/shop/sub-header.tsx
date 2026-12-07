import Link from 'next/link';
import { Back } from '@/components/icons';

export function SubHeader({ title, back = "/menu" }: { title: string; back?: string }) {
  return (
    <header className="sticky top-0 z-10 grid h-14 grid-cols-[44px_1fr_44px] items-center border-b border-line bg-paper px-2">
      <Link href={back} className="grid size-11 place-items-center" aria-label="Back"><Back /></Link>
      <h1 className="text-center text-base font-semibold">{title}</h1>
      <span />
    </header>
  );
}
