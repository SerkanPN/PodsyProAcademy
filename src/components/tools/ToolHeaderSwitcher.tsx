'use client';

import type { AppLocale } from '@/lib/types';

export interface ToolHeaderSwitcherItem {
  slug: string;
  title: string;
  category?: string;
  categoryLabel?: string;
}

interface ToolHeaderSwitcherProps {
  activeSlug: string;
  locale: AppLocale;
  tools: ToolHeaderSwitcherItem[];
}

export function ToolHeaderSwitcher(_props: ToolHeaderSwitcherProps) {
  return null;
}
