'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import {
  ensureUnifiedFontLoaded,
  ensureUnifiedFontsBatchLoaded,
  filterUnifiedFonts,
  getUnifiedFontCssStack,
  UNIFIED_FONT_CATEGORIES,
  UNIFIED_POSTER_FONTS,
  type UnifiedFontCategory,
} from '@/lib/tools/unified-fonts';

interface UnifiedFontPickerProps {
  value: string;
  onChange: (family: string) => void;
  locale?: 'en' | 'tr' | 'id';
  compact?: boolean;
  previewText?: string;
}

const LABELS = {
  en: {
    search: 'Search 190+ fonts...',
    empty: 'No matching fonts found.',
    total: 'fonts',
    All: 'All',
    Sans: 'Sans',
    Serif: 'Serif',
    Display: 'Display',
    Script: 'Script',
    Mono: 'Mono',
  },
  tr: {
    search: '190+ font arasında ara...',
    empty: 'Eşleşen font bulunamadı.',
    total: 'font',
    All: 'Tümü',
    Sans: 'Sans',
    Serif: 'Serif',
    Display: 'Başlık',
    Script: 'El Yazısı',
    Mono: 'Mono',
  },
  id: {
    search: 'Cari 190+ font...',
    empty: 'Font tidak ditemukan.',
    total: 'font',
    All: 'Semua',
    Sans: 'Sans',
    Serif: 'Serif',
    Display: 'Display',
    Script: 'Skrip',
    Mono: 'Mono',
  },
} as const;

export function UnifiedFontPicker({
  value,
  onChange,
  locale = 'en',
  compact = false,
  previewText,
}: UnifiedFontPickerProps) {
  const c = LABELS[locale];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<UnifiedFontCategory>('All');
  const [visibleCount, setVisibleCount] = useState(40);

  const filtered = useMemo(() => filterUnifiedFonts(query, category), [query, category]);
  const visible = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  useEffect(() => {
    setVisibleCount(40);
  }, [query, category]);

  useEffect(() => {
    ensureUnifiedFontsBatchLoaded(visible.map((f) => f.family));
  }, [visible]);

  useEffect(() => {
    if (value) void ensureUnifiedFontLoaded(value);
  }, [value]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={c.search}
            className="w-full rounded-lg border border-white/10 bg-zinc-950 py-1.5 pr-2.5 pl-8 text-xs text-white placeholder:text-zinc-500 focus:border-[#F1641E] focus:outline-none"
          />
        </div>
        <span className="shrink-0 font-mono text-[10px] tabular-nums text-zinc-500">
          {filtered.length}/{UNIFIED_POSTER_FONTS.length}
        </span>
      </div>

      <div className="flex flex-wrap gap-1">
        {UNIFIED_FONT_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                active
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/25 hover:text-white'
              }`}
            >
              {c[cat]}
            </button>
          );
        })}
      </div>

      <div
        className={`overflow-y-auto rounded-lg border border-white/10 bg-zinc-950/90 p-1 ${
          compact ? 'max-h-48' : 'max-h-60'
        }`}
      >
        {visible.length === 0 ? (
          <div className="px-3 py-6 text-center text-[11px] text-zinc-500">{c.empty}</div>
        ) : (
          <div className="space-y-0.5">
            {visible.map((font) => {
              const selected = font.family.toLowerCase() === (value || '').toLowerCase();
              return (
                <button
                  key={font.family}
                  type="button"
                  onClick={() => {
                    void ensureUnifiedFontLoaded(font.family);
                    onChange(font.family);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left transition ${
                    selected
                      ? 'bg-[#F1641E]/20 text-white ring-1 ring-[#F1641E]/60'
                      : 'text-zinc-200 hover:bg-white/5'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate text-sm leading-tight"
                      style={{ fontFamily: getUnifiedFontCssStack(font.family) }}
                    >
                      {previewText || font.family}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                      <span className="truncate">{font.family}</span>
                      <span aria-hidden="true">·</span>
                      <span>{c[font.category]}</span>
                    </div>
                  </div>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#F1641E]" />}
                </button>
              );
            })}

            {filtered.length > visible.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 50)}
                className="mt-1 w-full rounded-md border border-white/10 bg-zinc-900 py-1.5 text-[11px] font-semibold text-zinc-300 transition hover:border-[#F1641E]/50 hover:text-white"
              >
                +{Math.min(50, filtered.length - visible.length)} {c.total}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
