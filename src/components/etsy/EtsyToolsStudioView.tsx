'use client';

import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  ExternalLink,
  ImagePlus,
  Lock,
  Palette,
  Play,
  Save,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { ToolCardItem, ToolsHubCopy } from '@/components/tools/ToolsHubClient';
import { NativeToolRunner } from '@/components/tools/NativeToolRunner';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';
import { UNIFIED_COPY } from '@/components/etsy/unified-copy';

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
  const studioWrapperRef = useRef<HTMLDivElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState('');
  const [captureError, setCaptureError] = useState<string | null>(null);

  const activeTool = useMemo(
    () => tools.find((t) => t.slug === selectedToolSlug && t.isNative && t.allowed) || null,
    [tools, selectedToolSlug]
  );

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tools;
    return tools.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q)
    );
  }, [tools, query]);

  function captureBestCanvasDataUrl(): string | null {
    setCaptureError(null);
    const root = studioWrapperRef.current;
    if (!root) {
      setCaptureError(c.captureEmptyError);
      return null;
    }

    const canvases = Array.from(root.querySelectorAll('canvas'));
    let bestCanvas: HTMLCanvasElement | null = null;
    let bestArea = 0;

    for (const canvas of canvases) {
      const area = canvas.width * canvas.height;
      if (area > bestArea && canvas.width > 0 && canvas.height > 0) {
        bestArea = area;
        bestCanvas = canvas;
      }
    }

    if (!bestCanvas) {
      setCaptureError(c.captureEmptyError);
      return null;
    }

    try {
      const dataUrl = bestCanvas.toDataURL('image/png');
      if (!dataUrl || dataUrl.length < 120) {
        setCaptureError(c.captureEmptyError);
        return null;
      }
      return dataUrl;
    } catch {
      setCaptureError(c.captureEmptyError);
      return null;
    }
  }

  function handleCaptureCanvas() {
    const dataUrl = captureBestCanvasDataUrl();
    if (dataUrl) onSendArtworkToMockup(dataUrl);
  }

  function handleSaveCurrentCanvas() {
    if (!onSaveArtwork) return;
    const dataUrl = captureBestCanvasDataUrl();
    if (dataUrl) onSaveArtwork(dataUrl);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCaptureError(null);
        onSendArtworkToMockup(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  if (activeTool) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setCaptureError(null);
                onSelectToolSlug(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-[#212121] hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{c.backToGrid}</span>
            </button>
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold text-[#212121] dark:text-white">
                {activeTool.title}
              </div>
              {activeNiche && (
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {c.nicheBanner} <span className="font-semibold text-[#F1641E]">{activeNiche}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-[#212121] hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>{c.uploadArtworkBtn}</span>
            </button>
            {onSaveArtwork && (
              <button
                type="button"
                onClick={handleSaveCurrentCanvas}
                disabled={savingDesign}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-[#212121] hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-60 dark:border-white/10 dark:text-neutral-200"
              >
                <Save className="h-3.5 w-3.5" />
                <span>
                  {locale === 'tr'
                    ? savingDesign
                      ? 'Kaydediliyor...'
                      : 'Tasarımlarıma Kaydet'
                    : locale === 'id'
                      ? savingDesign
                        ? 'Menyimpan...'
                        : 'Simpan Desain'
                      : savingDesign
                        ? 'Saving...'
                        : 'Save Design'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCaptureCanvas}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#D95314]"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{c.captureCanvasBtn}</span>
            </button>
          </div>
        </div>

        {captureError && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            {captureError}
          </div>
        )}

        <div
          ref={studioWrapperRef}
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

      {/* Quick Search Bar */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={toolsCopy.searchPlaceholder}
          className="w-full rounded-full border border-neutral-200 bg-white py-2.5 pr-4 pl-10 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/10 dark:bg-[#151518] dark:text-white"
        />
      </div>

      {filteredTools.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-400">
          {tools.length === 0 ? toolsCopy.empty : toolsCopy.noMatches}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map((tool) => (
            <div
              key={tool.id}
              className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 transition hover:border-[#F1641E]/60 dark:border-white/10 dark:bg-[#151518]"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
                    {tool.isNative ? <Sparkles className="h-4 w-4" /> : <Wrench className="h-4 w-4" />}
                  </span>
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
                    {tool.isNative ? toolsCopy.nativeBadge : toolsCopy.embeddedBadge}
                  </span>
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
          ))}
        </div>
      )}

      {savedDesignsSlot}
    </div>
  );
}
