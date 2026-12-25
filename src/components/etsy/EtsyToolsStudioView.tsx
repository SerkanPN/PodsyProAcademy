'use client';

import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  ExternalLink,
  Loader2,
  Lock,
  Palette,
  Play,
  Save,
  Search,
  Upload,
} from 'lucide-react';
import {
  renderToolIcon,
  type ToolCardItem,
  type ToolsHubCopy,
} from '@/components/tools/ToolsHubClient';
import { NativeToolRunner } from '@/components/tools/NativeToolRunner';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';
import { UNIFIED_COPY } from '@/components/etsy/unified-copy';
import {
  getToolCategory,
  TOOL_ALL_LABELS,
  TOOL_CATEGORY_LABELS,
  TOOL_CATEGORY_ORDER,
} from '@/lib/tools/categories';
import { captureBestMockupJpeg72Dpi } from '@/lib/tools/poster-export';
import type { ToolCategory } from '@/lib/types';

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

const BAR_COPY: Record<
  EtsyCopyLocale,
  { switchTool: string; saveDesign: string; capturing: string }
> = {
  en: {
    switchTool: 'Switch tool',
    saveDesign: 'Save Design',
    capturing: 'Capturing...',
  },
  tr: {
    switchTool: 'Araç değiştir',
    saveDesign: 'Tasarımı Kaydet',
    capturing: 'Yakalanıyor...',
  },
  id: {
    switchTool: 'Ganti alat',
    saveDesign: 'Simpan Desain',
    capturing: 'Mengambil...',
  },
};

export function EtsyToolsStudioView({
  locale,
  tools,
  toolsCopy,
  activeNiche,
  selectedToolSlug,
  onSelectToolSlug,
  onNavigateView,
  onSendArtworkToMockup,
  onSaveArtwork,
  savingDesign = false,
  savedDesignsSlot,
}: EtsyToolsStudioViewProps) {
  const c = UNIFIED_COPY[locale].toolsStudio;
  const bar = BAR_COPY[locale];
  const studioWrapperRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);

  const activeTool = useMemo(
    () => tools.find((t) => t.slug === selectedToolSlug && t.isNative && t.allowed) || null,
    [tools, selectedToolSlug]
  );

  const switcherGroups = useMemo(() => {
    const map = new Map<ToolCategory, ToolCardItem[]>();
    for (const tool of tools) {
      if (!tool.isNative || !tool.allowed) continue;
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

  const categoryCounts = useMemo(() => {
    const counts = new Map<ToolCategory, number>();
    for (const t of tools) {
      const cat = getToolCategory(t.slug, t.category);
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return counts;
  }, [tools]);

  const availableCategories = useMemo(
    () => TOOL_CATEGORY_ORDER.filter((cat) => (categoryCounts.get(cat) || 0) > 0),
    [categoryCounts]
  );

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((t) => {
      const cat = getToolCategory(t.slug, t.category);
      if (selectedCategory !== 'all' && cat !== selectedCategory) return false;
      if (!q) return true;
      const catLabel = (t.categoryLabel || TOOL_CATEGORY_LABELS[cat][locale]).toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        catLabel.includes(q)
      );
    });
  }, [tools, query, selectedCategory, locale]);

  const handleCaptureCanvas = async () => {
    setCapturing(true);
    setCaptureError(null);
    try {
      const dataUrl = await captureBestMockupJpeg72Dpi(studioWrapperRef.current);
      if (!dataUrl || dataUrl.length < 120) {
        setCaptureError(c.captureEmptyError);
        return;
      }
      onSendArtworkToMockup(dataUrl);
    } catch {
      setCaptureError(c.captureEmptyError);
    } finally {
      setCapturing(false);
    }
  };

  const handleSaveCurrentCanvas = async () => {
    if (!onSaveArtwork) return;
    setCapturing(true);
    setCaptureError(null);
    try {
      const dataUrl = await captureBestMockupJpeg72Dpi(studioWrapperRef.current);
      if (!dataUrl || dataUrl.length < 120) {
        setCaptureError(c.captureEmptyError);
        return;
      }
      onSaveArtwork(dataUrl);
    } catch {
      setCaptureError(c.captureEmptyError);
    } finally {
      setCapturing(false);
    }
  };

  const handleDirectUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        setCaptureError(null);
        onSendArtworkToMockup(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  if (activeTool) {
    return (
      <div className="space-y-3">
        {/* Compact Single Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 shadow-sm dark:border-white/10 dark:bg-[#151518]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCaptureError(null);
                onSelectToolSlug(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{c.backToGrid}</span>
            </button>

            <span className="hidden text-xs font-bold text-[#212121] sm:inline dark:text-white">
              {activeTool.title}
            </span>

            {switcherGroups.length > 0 && (
              <select
                aria-label={bar.switchTool}
                value={activeTool.slug}
                onChange={(e) => {
                  const nextSlug = e.target.value;
                  if (nextSlug && nextSlug !== activeTool.slug) {
                    setCaptureError(null);
                    onSelectToolSlug(nextSlug);
                  }
                }}
                className="h-8 max-w-[240px] rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-800 outline-none transition hover:border-[#F1641E] focus:border-[#F1641E] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
              >
                {switcherGroups.map((group) => (
                  <optgroup key={group.cat} label={group.label}>
                    {group.items.map((tool) => (
                      <option key={tool.slug} value={tool.slug}>
                        {tool.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleDirectUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{c.uploadArtworkBtn}</span>
            </button>

            {onSaveArtwork && (
              <button
                type="button"
                disabled={capturing || savingDesign}
                onClick={handleSaveCurrentCanvas}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-800 transition hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-60 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100"
              >
                {savingDesign ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">{bar.saveDesign}</span>
              </button>
            )}

            <button
              type="button"
              disabled={capturing}
              onClick={handleCaptureCanvas}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1641E] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-60"
            >
              {capturing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              <span>{capturing ? bar.capturing : c.captureCanvasBtn}</span>
            </button>
          </div>
        </div>

        {captureError && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            {captureError}
          </div>
        )}

        {/* Native Full-Width Tool Live Canvas */}
        <div
          ref={studioWrapperRef}
          data-tool-studio-root="1"
          className="overflow-hidden rounded-xl border border-neutral-200 bg-[#0D0D0F] dark:border-white/10"
        >
          <NativeToolRunner slug={activeTool.slug} locale={locale} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
            <Palette className="h-6 w-6 text-[#F1641E]" />
            <span>{c.title}</span>
          </h1>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{c.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeNiche ? (
            <span className="rounded-lg border border-[#F1641E]/30 bg-[#FFF1EB] px-3 py-1.5 text-xs font-semibold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
              {c.nicheBanner} {activeNiche}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateView('keyword-analysis')}
              className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-[#212121] hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
            >
              {c.pickNicheBtn}
            </button>
          )}
        </div>
      </div>

      {/* Quick Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={toolsCopy.searchPlaceholder}
            className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 pr-4 pl-10 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/10 dark:bg-[#151518] dark:text-white"
          />
        </div>

        <div
          role="tablist"
          aria-label="Studio categories"
          className="flex items-center gap-1.5 overflow-x-auto border-b border-neutral-200 pb-3 dark:border-white/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              selectedCategory === 'all'
                ? 'bg-[#F1641E] text-white'
                : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-300 dark:hover:text-white'
            }`}
          >
            <span>{TOOL_ALL_LABELS[locale]}</span>
            <span className="font-mono text-[11px] tabular-nums opacity-80">{tools.length}</span>
          </button>

          {availableCategories.map((cat) => {
            const count = categoryCounts.get(cat) || 0;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#F1641E] text-white'
                    : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-300 dark:hover:text-white'
                }`}
              >
                <span>{TOOL_CATEGORY_LABELS[cat][locale]}</span>
                <span className="font-mono text-[11px] tabular-nums opacity-80">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredTools.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-400">
          {tools.length === 0 ? toolsCopy.empty : toolsCopy.noMatches}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map((tool) => {
            const cat = getToolCategory(tool.slug, tool.category);
            const catLabel = tool.categoryLabel || TOOL_CATEGORY_LABELS[cat][locale];
            return (
            <div
              key={tool.id}
              className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 transition hover:border-[#F1641E]/60 dark:border-white/10 dark:bg-[#151518]"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
                    {renderToolIcon(tool)}
                  </span>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    <span>{catLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tool.isNative ? toolsCopy.nativeBadge : toolsCopy.embeddedBadge}</span>
                  </div>
                </div>
                <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
                  {tool.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-neutral-500 dark:text-neutral-400">
                  {tool.description}
                </p>
              </div>

              <div className="mt-4">
                {!tool.allowed ? (
                  <a
                    href={tool.upgradeHref}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-neutral-200 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-300"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>{toolsCopy.upgrade}</span>
                  </a>
                ) : tool.isNative ? (
                  <button
                    type="button"
                    onClick={() => onSelectToolSlug(tool.slug)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#F1641E] py-2 text-xs font-bold text-white transition hover:bg-[#D95314]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{toolsCopy.openInternal}</span>
                  </button>
                ) : (
                  <a
                    href={tool.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#212121] py-2 text-xs font-bold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-[#111113]"
                  >
                    <span>{toolsCopy.openExternal}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
            );
          })}
        </div>
      )}

      {savedDesignsSlot}
    </div>
  );
}
