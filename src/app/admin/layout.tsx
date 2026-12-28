import Link from 'next/link';
import { requireRole } from '@/lib/auth/guards';
import { AppHeader } from '@/components/AppHeader';
import { getSubdomainUrl } from '@/lib/config/domains';
import { resolveAppLocale } from '@/lib/i18n/server-locale';
import type { AppLocale } from '@/lib/types';

export const dynamic = 'force-dynamic';

const ADMIN_LINKS_BY_LOCALE: Record<AppLocale, Array<{ href: string; label: string }>> = {
  en: [
    { href: '/', label: 'Overview' },
    { href: '/leads', label: 'Funnel Leads' },
    { href: '/payments', label: 'Payments' },
    { href: '/users', label: 'Students' },
    { href: '/analyses', label: 'Analysis Pool' },
    { href: '/leaderboard', label: 'Top 10 Leaderboard' },
    { href: '/progress', label: 'Progress & Certificates' },
    { href: '/academy', label: 'Academy' },
    { href: '/content', label: 'Templates & Partners' },
    { href: '/tools', label: 'Tools' },
    { href: '/plans', label: 'Plans & Pricing' },
    { href: '/blog', label: 'Blog' },
    { href: '/affiliate', label: 'Affiliate' },
    { href: '/settings', label: 'Settings' },
  ],
  tr: [
    { href: '/', label: 'Genel Bakış' },
    { href: '/leads', label: 'Funnel Başvuruları' },
    { href: '/payments', label: 'Ödemeler' },
    { href: '/users', label: 'Öğrenciler' },
    { href: '/analyses', label: 'Analiz Havuzu' },
    { href: '/leaderboard', label: 'Top 10 Sıralama' },
    { href: '/progress', label: 'İlerleme & Sertifika' },
    { href: '/academy', label: 'Akademi' },
    { href: '/content', label: 'Şablon & Partner' },
    { href: '/tools', label: 'Araçlar' },
    { href: '/plans', label: 'Paket & Fiyat' },
    { href: '/blog', label: 'Blog' },
    { href: '/affiliate', label: 'Affiliate' },
    { href: '/settings', label: 'Ayarlar' },
  ],
  id: [
    { href: '/', label: 'Ringkasan' },
    { href: '/leads', label: 'Lead Funnel' },
    { href: '/payments', label: 'Pembayaran' },
    { href: '/users', label: 'Siswa' },
    { href: '/analyses', label: 'Pool Analisis' },
    { href: '/leaderboard', label: 'Top 10 Peringkat' },
    { href: '/progress', label: 'Progres & Sertifikat' },
    { href: '/academy', label: 'Akademi' },
    { href: '/content', label: 'Template & Mitra' },
    { href: '/tools', label: 'Alat' },
    { href: '/plans', label: 'Paket & Harga' },
    { href: '/blog', label: 'Blog' },
    { href: '/affiliate', label: 'Afiliasi' },
    { href: '/settings', label: 'Pengaturan' },
  ],
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(['admin'], getSubdomainUrl('admin', '/'));
  const locale = await resolveAppLocale(profile.preferred_locale);
  const adminLinks = ADMIN_LINKS_BY_LOCALE[locale];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="admin" profile={profile} locale={locale} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
          {adminLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              {item.label}
            </Link>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}
