import { getSubdomainUrl } from '@/lib/config/domains';
import { normalizeLocale } from '@/lib/i18n/locale';
import type { WorkspaceNavKey, WorkspaceNavUrls } from '@/components/WorkspaceHeaderBar';
import { WorkspaceShellClient } from '@/components/WorkspaceShellClient';
import type { AppLocale, Profile } from '@/lib/types';

interface WorkspaceShellProps {
  active?: WorkspaceNavKey;
  profile: Profile | null;
  locale?: AppLocale;
  banner?: React.ReactNode;
  headerLeft?: React.ReactNode;
  defaultCollapsed?: boolean;
  fullBleed?: boolean;
  darkSurface?: boolean;
  children: React.ReactNode;
}

export function WorkspaceShell({
  active,
  profile,
  locale,
  banner,
  headerLeft,
  defaultCollapsed = false,
  fullBleed = false,
  darkSurface = false,
  children,
}: WorkspaceShellProps) {
  const activeLocale = locale ?? normalizeLocale(profile?.preferred_locale);
  const prefix = activeLocale === 'en' ? '' : `/${activeLocale}`;

  const urls: WorkspaceNavUrls & { admin?: string } = {
    home: getSubdomainUrl('root', prefix || '/'),
    dashboard: getSubdomainUrl('root', `${prefix}/account`),
    etsy: getSubdomainUrl('root', `${prefix}/etsy`),
    assistant: getSubdomainUrl('root', `${prefix}/assistant`),
    leaderboard: getSubdomainUrl('root', `${prefix}/leaderboard`),
    academy: getSubdomainUrl('academy', '/'),
    tools: getSubdomainUrl('tools', '/'),
    community: getSubdomainUrl('community', '/'),
    templates: getSubdomainUrl('templates', '/'),
    partners: getSubdomainUrl('partners', '/'),
    login: getSubdomainUrl('root', `${prefix}/login`),
    admin: getSubdomainUrl('admin', '/'),
  };

  return (
    <WorkspaceShellClient
      active={active}
      profile={profile}
      locale={activeLocale}
      urls={urls}
      switcherMode="app"
      banner={banner}
      headerLeft={headerLeft}
      defaultCollapsed={defaultCollapsed}
      fullBleed={fullBleed}
      darkSurface={darkSurface}
    >
      {children}
    </WorkspaceShellClient>
  );
}
