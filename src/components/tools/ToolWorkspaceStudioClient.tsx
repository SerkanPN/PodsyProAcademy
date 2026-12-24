'use client';

import { useRouter } from 'next/navigation';
import {
  UnifiedPosterStudioShell,
  type UnifiedToolSwitcherItem,
} from '@/components/tools/shared/UnifiedPosterStudioShell';
import type { AppLocale } from '@/lib/types';

interface ToolWorkspaceStudioClientProps {
  activeSlug: string;
  activeTitle: string;
  locale: AppLocale;
  tools: UnifiedToolSwitcherItem[];
  hubHref: string;
}

export function ToolWorkspaceStudioClient({
  activeSlug,
  activeTitle,
  locale,
  tools,
  hubHref,
}: ToolWorkspaceStudioClientProps) {
  const router = useRouter();

  return (
    <div className="p-2 sm:p-3">
      <UnifiedPosterStudioShell
        activeSlug={activeSlug}
        activeTitle={activeTitle}
        locale={locale}
        tools={tools}
        onBackToGrid={() => {
          window.location.href = hubHref;
        }}
        onSelectToolSlug={(nextSlug) => {
          const encoded = encodeURIComponent(nextSlug);
          const prefix =
            typeof window !== 'undefined' && window.location.pathname.startsWith('/tools/')
              ? '/tools/'
              : '/';
          router.push(`${prefix}${encoded}`);
        }}
      />
    </div>
  );
}
