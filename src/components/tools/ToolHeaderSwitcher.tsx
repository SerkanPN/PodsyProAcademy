'use client';

import React, { useMemo } from 'react';
import {
  getToolCategory,
  TOOL_CATEGORY_LABELS,
  TOOL_CATEGORY_ORDER,
} from '@/lib/tools/categories';
import type { AppLocale, ToolCategory } from '@/lib/types';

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

export function ToolHeaderSwitcher({
  activeSlug,
  locale,
  tools,
}: ToolHeaderSwitcherProps) {
  const grouped = useMemo(() => {
    const map = new Map<ToolCategory, ToolHeaderSwitcherItem[]>();
    for (const tool of tools) {
      const cat = getToolCategory(tool.slug, tool.category);
      const list = map.get(cat) || [];
      list.push(tool);
      map.set(cat, list);
    }
    return TOOL_CATEGORY_ORDER.filter((cat) => (map.get(cat)?.length || 0) > 0).map(
      (cat) => ({
        cat,
        label: TOOL_CATEGORY_LABELS[cat][locale],
        items: map.get(cat) || [],
      })
    );
  }, [tools, locale]);

  if (tools.length <= 1) return null;

  const placeholder =
    locale === 'tr' ? 'Araç değiştir...' : locale === 'id' ? 'Ganti alat...' : 'Switch tool...';

  return (
    <select
      aria-label={placeholder}
      value={activeSlug}
      onChange={(e) => {
        const nextSlug = e.target.value;
        if (!nextSlug || nextSlug === activeSlug) return;
        const prefix =
          typeof window !== 'undefined' && window.location.pathname.startsWith('/tools/')
            ? '/tools/'
            : '/';
        window.location.href = `${prefix}${encodeURIComponent(nextSlug)}`;
      }}
      className="h-7 max-w-[240px] rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-100 outline-none transition hover:border-[#F1641E] focus:border-[#F1641E]"
    >
      {grouped.map((group) => (
        <optgroup key={group.cat} label={group.label}>
          {group.items.map((tool) => (
            <option key={tool.slug} value={tool.slug}>
              {tool.title}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
