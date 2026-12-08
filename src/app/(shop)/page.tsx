import { getMenu, getSettings } from '@/lib/db';
import { Landing } from '@/components/shop/landing';

export const dynamic = 'force-dynamic';

export default async function Home() {
  return <Landing categories={await getMenu()} settings={await getSettings()} />;
}
