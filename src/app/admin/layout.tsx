import Link from 'next/link';
import { requireRole } from '@/lib/auth/guards';
import { AppHeader } from '@/components/AppHeader';
import { getSubdomainUrl } from '@/lib/config/domains';

export const dynamic = 'force-dynamic';

const adminLinks = [
  { href: '/', label: 'Genel Bakış' },
  { href: '/payments', label: 'Ödemeler' },
  { href: '/users', label: 'Öğrenciler' },
  { href: '/progress', label: 'İlerleme & Sertifika' },
  { href: '/academy', label: 'Akademi' },
  { href: '/content', label: 'Şablon & Partner' },
  { href: '/tools', label: 'Araçlar' },
  { href: '/plans', label: 'Paket & Fiyat' },
  { href: '/blog', label: 'Blog' },
  { href: '/affiliate', label: 'Affiliate' },
  { href: '/settings', label: 'Ayarlar' },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(['admin'], getSubdomainUrl('admin', '/'));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="admin" profile={profile} />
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
