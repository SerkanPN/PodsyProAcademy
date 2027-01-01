'use client';

import type { WorkspaceNavUrls } from '@/components/WorkspaceHeaderBar';
import type { AppLocale, Profile } from '@/lib/types';

interface LocaleHeaderShellProps {
  profile: Profile | null;
  locale: AppLocale;
  workspaceUrls: WorkspaceNavUrls;
  marketingHeader: React.ReactNode;
}

export function LocaleHeaderShell({
  marketingHeader,
}: LocaleHeaderShellProps) {
  return <>{marketingHeader}</>;
}
