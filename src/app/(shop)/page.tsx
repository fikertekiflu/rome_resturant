import { getMenu, getSettings } from '@/lib/db';
import { Landing } from '@/components/shop/landing';

export const dynamic = 'force-dynamic';

export default function Home() {
  return <Landing categories={getMenu()} settings={getSettings()} />;
}
