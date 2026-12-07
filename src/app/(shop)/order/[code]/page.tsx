import { Tracker } from '@/components/shop/tracker';

export const metadata = { title: 'Order status — Rome' };

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <Tracker code={code.toUpperCase()} />;
}
