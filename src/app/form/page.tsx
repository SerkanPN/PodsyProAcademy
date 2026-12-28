import type { Metadata } from 'next';
import { EbookFunnelClient } from '@/components/funnel/EbookFunnelClient';

export const metadata: Metadata = {
  title:
    'Panduan Gratis Etsy 2027: Cara Berjualan & Menghasilkan Dolar dari Indonesia | PodsyPro Academy',
  description:
    'Unduh panduan visual 10 halaman gratis dari Digital Art House & PodsyPro Academy. Bongkar 10 mitos Etsy, realita modal di Indonesia, dan dapatkan Kalender Hari Spesial Etsy AS 2027.',
  openGraph: {
    title:
      'Panduan Gratis Etsy 2027: Cara Berjualan & Menghasilkan Dolar dari Indonesia | PodsyPro Academy',
    description:
      'Unduh panduan visual 10 halaman gratis dari Digital Art House & PodsyPro Academy. Bongkar 10 mitos Etsy, realita modal di Indonesia, dan dapatkan Kalender Hari Spesial Etsy AS 2027.',
    type: 'website',
  },
};

export default function EbookFunnelPage() {
  return <EbookFunnelClient />;
}
