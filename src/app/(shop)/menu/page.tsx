import { getMenu, getSettings } from '@/lib/db';
import { MenuView } from '@/components/shop/menu-view';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Menu — Rome Cafe & Restaurant' };

export default function MenuPage() {
  return <MenuView categories={getMenu()} settings={getSettings()} />;
}
