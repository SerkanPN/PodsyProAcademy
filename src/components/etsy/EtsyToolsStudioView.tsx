'use client';

import type { ToolCardItem, ToolsHubCopy } from '@/components/tools/ToolsHubClient';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';

interface EtsyToolsStudioViewProps {
  locale: EtsyCopyLocale;
  tools: ToolCardItem[];
  toolsCopy: ToolsHubCopy;
  activeNiche: string;
  selectedToolSlug: string | null;
  onSelectToolSlug: (slug: string | null) => void;
  onNavigateView: (view: EtsyViewKey) => void;
  onSendArtworkToMockup: (imageDataUrl: string) => void;
  onSaveArtwork?: (imageDataUrl: string) => void;
  savingDesign?: boolean;
  savedDesignsSlot?: React.ReactNode;
}

export function EtsyToolsStudioView({
  locale,
  savedDesignsSlot,
}: EtsyToolsStudioViewProps) {
  const emptyText =
    locale === 'tr'
      ? 'Henüz araç eklenmedi. Bu bölüm sıfırdan kurulacak.'
      : locale === 'id'
      ? 'Belum ada alat. Bagian ini akan dibangun dari awal.'
      : 'No tools added yet. This section will be built from scratch.';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-12 text-center text-sm text-neutral-500 dark:border-white/15 dark:bg-[#151518] dark:text-neutral-400">
        {emptyText}
      </div>
      {savedDesignsSlot}
    </div>
  );
}
