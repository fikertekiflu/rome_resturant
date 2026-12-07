import type { Metadata, Viewport } from 'next';
import { Allura, Fraunces, Instrument_Sans, Noto_Sans_Ethiopic } from 'next/font/google';
import { ToastProvider } from '@/components/toast';
import { BannerProvider } from '@/components/banner';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', axes: ['opsz'] });
const instrument = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-instrument' });
const script = Allura({ subsets: ['latin'], weight: '400', variable: '--font-script-src' });
const ethiopic = Noto_Sans_Ethiopic({ subsets: ['ethiopic'], weight: ['400', '500'], variable: '--font-ethiopic-src' });

export const metadata: Metadata = {
  title: 'Rome Cafe & Restaurant — Order for delivery',
  description: 'Breakfast, tibs, burgers, pizza and fresh juice from Rome Cafe & Restaurant, delivered to your door.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Rome', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f5f0e6',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${instrument.variable} ${ethiopic.variable} ${script.variable}`}>
      <body>
        <ToastProvider>
          <BannerProvider>{children}</BannerProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
