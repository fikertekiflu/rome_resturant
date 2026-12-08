import { getCateringPackages, getMenu, getSettings } from '@/lib/db';
import { MenuView } from '@/components/shop/menu-view';

export const dynamic = 'force-dynamic';

export default async function MenuPage() {
  const [categories, packages, settings] = await Promise.all([
    getMenu(),
    getCateringPackages({ availableOnly: true }),
    getSettings(),
  ]);
  return <MenuView categories={categories} packages={packages} settings={settings} />;
}
