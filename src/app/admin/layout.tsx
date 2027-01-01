import { requireRole } from '@/lib/auth/guards';
import { AdminShellClient } from '@/components/AdminShellClient';
import { getSubdomainUrl } from '@/lib/config/domains';
import { resolveAppLocale } from '@/lib/i18n/server-locale';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole(['admin'], getSubdomainUrl('admin', '/'));
  const locale = await resolveAppLocale(profile.preferred_locale);
  const prefix = locale === 'en' ? '' : `/${locale}`;

  const workspaceLinks = {
    home: getSubdomainUrl('root', prefix || '/'),
    dashboard: getSubdomainUrl('root', `${prefix}/account`),
    academy: getSubdomainUrl('academy', '/'),
    etsy: getSubdomainUrl('root', `${prefix}/etsy`),
  };

  return (
    <AdminShellClient
      profile={profile}
      locale={locale}
      workspaceLinks={workspaceLinks}
    >
      {children}
    </AdminShellClient>
  );
}
