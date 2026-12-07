import { getMenu, getSettings } from '@/lib/db';
import { Checkout } from '@/components/shop/checkout';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your order — Rome' };

export default function CheckoutPage() {
  const items = getMenu().flatMap((c) => c.items);
  return <Checkout items={items} settings={getSettings()} />;
}
