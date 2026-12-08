import { getMenu, getSettings } from '@/lib/db';
import { MenuView } from '@/components/shop/menu-view';

export const dynamic = 'force-dynamic';

export default async function MenuPage() {
  return <MenuView categories={await getMenu()} settings={await getSettings()} />;
}
