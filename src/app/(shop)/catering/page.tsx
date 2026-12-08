import { getCateringPackages, getSettings } from '@/lib/db';
import { CateringView } from '@/components/shop/catering-view';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Catering — Rome' };

export default async function CateringPage() {
  const [packages, settings] = await Promise.all([
    getCateringPackages({ availableOnly: true }),
    getSettings(),
  ]);
  return <CateringView packages={packages} settings={settings} />;
}
