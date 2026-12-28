import type { Metadata } from 'next';
import { WaitlistFunnelClient } from '@/components/funnel/WaitlistFunnelClient';

export const metadata: Metadata = {
  title:
    'Waitlist High-Class Level — Multi-Marketplace Global & Lokal | PodsyPro Academy',
  description:
    'Daftar tunggu eksklusif High-Class Level untuk desainer dan pelaku e-commerce aktif. Ekspansi multi-marketplace: Amazon, Walmart, eBay, Shopee, Lazada, Tokopedia, AliExpress, Alibaba.',
  openGraph: {
    title:
      'Waitlist High-Class Level — Multi-Marketplace Global & Lokal | PodsyPro Academy',
    description:
      'Daftar tunggu eksklusif High-Class Level untuk desainer dan pelaku e-commerce aktif. Ekspansi multi-marketplace: Amazon, Walmart, eBay, Shopee, Lazada, Tokopedia, AliExpress, Alibaba.',
    type: 'website',
  },
};

export default function HighClassWaitlistPage() {
  return <WaitlistFunnelClient />;
}
