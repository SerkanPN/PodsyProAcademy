import { getSubdomainUrl } from '@/lib/config/domains';
import { normalizeLocale } from '@/lib/i18n/locale';
import {
  WorkspaceHeaderBar,
  type WorkspaceNavKey,
  type WorkspaceNavUrls,
} from '@/components/WorkspaceHeaderBar';
import type { AppLocale, Profile } from '@/lib/types';

interface AppHeaderProps {
  active?: WorkspaceNavKey;
  profile: Profile | null;
  locale?: AppLocale;
}

export function AppHeader({ active, profile, locale }: AppHeaderProps) {
  const activeLocale = locale ?? normalizeLocale(profile?.preferred_locale);
  const prefix = activeLocale === 'en' ? '' : `/${activeLocale}`;

  const urls: WorkspaceNavUrls = {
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
  };

  return (
    <WorkspaceHeaderBar
      active={active}
      profile={profile}
      locale={activeLocale}
      urls={urls}
      switcherMode="app"
    />
  );
}
