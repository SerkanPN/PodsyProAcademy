import type { Metadata } from 'next';
import { StudentJoinClient } from '@/components/funnel/StudentJoinClient';
import { getFoundingSeatStats } from '@/lib/seats';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Daftar Student Level (Angkatan Pendiri) | PodsyPro Academy',
  description:
    'Pendaftaran seleksi terbatas 100 pemula pertama dari nol. Akses seumur hidup Rp 1.000.000 termasuk 30+ software, 365-Day Workflow App, komunitas, dan Live Zoom.',
  openGraph: {
    title: 'Daftar Student Level (Angkatan Pendiri) | PodsyPro Academy',
    description:
      'Pendaftaran seleksi terbatas 100 pemula pertama dari nol. Akses seumur hidup Rp 1.000.000 termasuk 30+ software, 365-Day Workflow App, komunitas, dan Live Zoom.',
    type: 'website',
  },
};

export default async function StudentJoinPage() {
  const seatStats = await getFoundingSeatStats();
  return <StudentJoinClient seatStats={seatStats} />;
}
