'use client';

import { Wrench } from 'lucide-react';
import type { AppLocale, ToolCategory } from '@/lib/types';

export interface ToolCardItem {
  id: string;
  slug: string;
  icon: string | null;
  category?: ToolCategory;
  categoryLabel?: string;
  title: string;
  description: string;
  allowed: boolean;
  isNative: boolean;
  isEmbedded: boolean;
  isActive: boolean;
  openInWorkspace: boolean;
  href: string;
  upgradeHref: string;
}

export interface ToolsHubCopy {
  empty: string;
  openInternal: string;
  openExternal: string;
  upgrade: string;
  locked: string;
  nativeBadge: string;
  embeddedBadge: string;
  inactiveBadge: string;
  searchPlaceholder: string;
  clearSearch: string;
  favoritesOnly: string;
  noMatches: string;
  noFavorites: string;
  resetFilters: string;
  addFavorite: string;
  removeFavorite: string;
  showingCount: string;
}

export function renderToolIcon(_tool: Pick<ToolCardItem, 'icon' | 'slug' | 'isNative'>) {
  return <Wrench className="h-5 w-5" />;
}

interface ToolsHubClientProps {
  tools: ToolCardItem[];
  copy: ToolsHubCopy;
  locale: AppLocale;
}

export function ToolsHubClient({ copy }: ToolsHubClientProps) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
      {copy.empty}
    </div>
  );
}
