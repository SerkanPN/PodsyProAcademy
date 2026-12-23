'use client';

import { usePathname } from '@/i18n/navigation';
import {
  WorkspaceHeaderBar,
  type WorkspaceNavUrls,
} from '@/components/WorkspaceHeaderBar';
import type { AppLocale, Profile } from '@/lib/types';

interface LocaleHeaderShellProps {
  profile: Profile | null;
  locale: AppLocale;
  workspaceUrls: WorkspaceNavUrls;
  marketingHeader: React.ReactNode;
}

export function LocaleHeaderShell({
  profile,
  locale,
  workspaceUrls,
  marketingHeader,
}: LocaleHeaderShellProps) {
  const pathname = usePathname() || '/';

  const isWorkspaceRoute =
    pathname === '/account' ||
    pathname.startsWith('/account/') ||
    pathname === '/etsy' ||
    pathname.startsWith('/etsy/') ||
    pathname === '/assistant' ||
    pathname.startsWith('/assistant/') ||
    pathname === '/leaderboard' ||
    pathname.startsWith('/leaderboard/');

  const isPaidMember =
    Boolean(profile) &&
    (profile!.role === 'admin' ||
      (profile!.role !== 'free' &&
        profile!.account_status !== 'suspended' &&
        profile!.account_status !== 'pending_payment'));

  if (isWorkspaceRoute && isPaidMember) {
    const active = pathname.startsWith('/etsy')
      ? 'etsy'
      : pathname.startsWith('/assistant')
        ? 'assistant'
        : pathname.startsWith('/leaderboard')
          ? 'leaderboard'
          : 'dashboard';
    return (
      <WorkspaceHeaderBar
        active={active}
        profile={profile}
        locale={locale}
        urls={workspaceUrls}
        switcherMode="marketing"
      />
    );
  }

  return <>{marketingHeader}</>;
}
