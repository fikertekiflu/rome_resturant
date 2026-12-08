import { getCateringPackages, getMenu, getSettings } from '@/lib/db';
import { Checkout } from '@/components/shop/checkout';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const [menu, packages, settings] = await Promise.all([
    getMenu(),
    getCateringPackages({ availableOnly: true }),
    getSettings(),
  ]);
  return <Checkout items={menu.flatMap((c) => c.items)} packages={packages} settings={settings} />;
}
