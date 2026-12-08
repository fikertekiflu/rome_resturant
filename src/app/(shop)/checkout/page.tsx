import { getMenu, getSettings } from '@/lib/db';
import { Checkout } from '@/components/shop/checkout';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const items = (await getMenu()).flatMap((c) => c.items);
  return <Checkout items={items} settings={await getSettings()} />;
}
