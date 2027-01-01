'use client';

import { useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Rocket,
  Save,
  Sparkles,
  Store,
  Upload,
} from 'lucide-react';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey, PipelineDraft } from '@/components/etsy/EtsyShellTypes';
import { UNIFIED_COPY } from '@/components/etsy/unified-copy';

interface EtsyListingPublishViewProps {
  locale: EtsyCopyLocale;
  returnRoute: 'account' | 'etsy';
  isConnected: boolean;
  etsyApiConfigured: boolean;
  draft: PipelineDraft;
  onUpdateDraft: (patch: Partial<PipelineDraft>) => void;
  onNavigateView: (view: EtsyViewKey) => void;
  onSaveDraft?: () => void;
  savingDraft?: boolean;
}

export function EtsyListingPublishView({
  locale,
  returnRoute,
  isConnected,
  etsyApiConfigured,
  draft,
  onUpdateDraft,
  onNavigateView,
  onSaveDraft,
  savingDraft = false,
}: EtsyListingPublishViewProps) {
  const c = UNIFIED_COPY[locale].listingStudio;
  const uploadCoverRef = useRef<HTMLInputElement | null>(null);

  const [generatingSeo, setGeneratingSeo] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [needsWriteScope, setNeedsWriteScope] = useState(false);

  const tagsString = draft.tags.join(', ');

  async function handleGenerateSeo() {
    setGeneratingSeo(true);
    setAiError(null);
    try {
      const promptSeed = draft.niche || draft.title || 'minimalist printable wall art';
      const res = await fetch('/api/etsy/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'listing',
          locale,
          prompt: promptSeed,
          title: draft.title || promptSeed,
          tags: draft.tags,
          description: draft.description,
        }),
      });

      const json = (await res.json()) as {
        result?: {
          optimized_title?: string;
          tags?: string[];
          description?: string;
        };
        error?: string;
      };

      if (!res.ok || !json.result) {
        setAiError(json.error || 'Could not generate listing SEO.');
      } else {
        onUpdateDraft({
          title: (json.result.optimized_title || draft.title || promptSeed).slice(0, 140),
          tags: Array.isArray(json.result.tags)
            ? json.result.tags.map((t) => String(t).slice(0, 20)).slice(0, 13)
            : draft.tags,
          description: json.result.description || draft.description,
        });
      }
    } catch {
      setAiError('Network error while generating Etsy SEO.');
    } finally {
      setGeneratingSeo(false);
    }
  }

  async function handlePublish() {
    setPublishing(true);
    setPublishError(null);
    setNeedsWriteScope(false);

    try {
      const res = await fetch('/api/etsy/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: draft.title.trim(),
          description: draft.description.trim(),
          price: Number(draft.priceUsd) || 9.9,
          quantity: Math.max(1, Math.round(Number(draft.quantity) || 99)),
          tags: draft.tags.filter(Boolean).slice(0, 13),
          listing_type: draft.listingType,
          mockupImageBase64: draft.mockupImageDataUrl || undefined,
          designImageBase64: draft.designImageDataUrl || undefined,
          design_id: draft.designId || undefined,
          niche: draft.niche || undefined,
          tool_slug: draft.selectedToolSlug || undefined,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        listing_id?: number;
        etsy_edit_url?: string;
        manager_url?: string;
        url?: string;
        saved_design_id?: string | null;
        code?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.listing_id) {
        if (json.code === 'NEEDS_WRITE_SCOPE' || json.code === 'NEEDS_REAUTH') {
          setNeedsWriteScope(true);
        }
        setPublishError(json.error || 'Could not publish listing to Etsy.');
      } else {
        onUpdateDraft({
          publishedListingId: json.listing_id,
          publishedUrl: json.etsy_edit_url || json.manager_url || json.url || null,
          ...(json.saved_design_id ? { designId: json.saved_design_id } : {}),
        });
      }
    } catch {
      setPublishError('Network error publishing to Etsy.');
    } finally {
      setPublishing(false);
    }
  }

  function handleUploadCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateDraft({ mockupImageDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
            <Rocket className="h-6 w-6 text-[#F1641E]" />
            <span>{c.title}</span>
          </h1>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{c.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSaveDraft && (
            <button
              type="button"
              onClick={onSaveDraft}
              disabled={savingDraft}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-xs font-bold text-[#212121] transition hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-60 dark:border-white/15 dark:bg-[#151518] dark:text-white"
            >
              <Save className="h-3.5 w-3.5" />
              <span>
                {locale === 'tr'
                  ? savingDraft
                    ? 'Kaydediliyor...'
                    : draft.designId
                      ? 'Taslağı Güncelle'
                      : 'Taslağı Kaydet'
                  : locale === 'id'
                    ? savingDraft
                      ? 'Menyimpan...'
                      : draft.designId
                        ? 'Perbarui Draf'
                        : 'Simpan Draf'
                    : savingDraft
                      ? 'Saving...'
                      : draft.designId
                        ? 'Update Draft'
                        : 'Save Draft'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={handleGenerateSeo}
            disabled={generatingSeo}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#212121] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-neutral-800 disabled:opacity-60 dark:bg-white dark:text-[#111113]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
            <span>{generatingSeo ? c.generatingAiBtn : c.generateWithAiBtn}</span>
          </button>
        </div>
      </div>

      {aiError && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {aiError}
        </div>
      )}

      {draft.publishedListingId && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-300 bg-emerald-50 p-5 sm:flex-row sm:items-center dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <div className="font-display text-sm font-bold text-emerald-950 dark:text-emerald-100">
                {c.publishedTitle} (#{draft.publishedListingId})
              </div>
              <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
                {c.syncShopHint}
              </p>
            </div>
          </div>
          {draft.publishedUrl && (
            <a
              href={draft.publishedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <span>{c.viewOnEtsyBtn}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: SEO Form & Pricing */}
        <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 lg:col-span-7 dark:border-white/10 dark:bg-[#151518]">
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                {c.listingTitleLabel}
              </label>
              <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                {draft.title.length}/140
              </span>
            </div>
            <input
              type="text"
              maxLength={140}
              value={draft.title}
              onChange={(e) => onUpdateDraft({ title: e.target.value })}
              placeholder={draft.niche || 'Minimalist Botanical Wall Art Printable Set...'}
              className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                {c.tagsLabel}
              </label>
              <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                {draft.tags.filter(Boolean).length}/13
              </span>
            </div>
            <input
              type="text"
              value={tagsString}
              onChange={(e) =>
                onUpdateDraft({
                  tags: e.target.value
                    .split(',')
                    .map((s) => s.trim().slice(0, 20))
                    .slice(0, 13),
                })
              }
              placeholder="wall art, printable poster, minimalist decor..."
              className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
            />
            {draft.tags.filter(Boolean).length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {draft.tags.filter(Boolean).map((tag, idx) => (
                  <span
                    key={`${tag}-${idx}`}
                    className="rounded-md border border-neutral-200 bg-[#F5F5F5] px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              {c.descriptionLabel}
            </label>
            <textarea
              rows={7}
              value={draft.description}
              onChange={(e) => onUpdateDraft({ description: e.target.value })}
              placeholder="Full SEO description for Etsy buyers..."
              className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs leading-relaxed text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                {c.priceLabel}
              </label>
              <input
                type="number"
                min={0.2}
                step={0.1}
                value={draft.priceUsd}
                onChange={(e) =>
                  onUpdateDraft({ priceUsd: Math.max(0.2, Number(e.target.value) || 0.2) })
                }
                className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 font-mono text-xs font-bold text-[#212121] tabular-nums dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                {c.quantityLabel}
              </label>
              <input
                type="number"
                min={1}
                max={999}
                value={draft.quantity}
                onChange={(e) =>
                  onUpdateDraft({ quantity: Math.max(1, Number(e.target.value) || 1) })
                }
                className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 font-mono text-xs font-bold text-[#212121] tabular-nums dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                {c.typeLabel}
              </label>
              <select
                value={draft.listingType}
                onChange={(e) =>
                  onUpdateDraft({
                    listingType: e.target.value === 'physical' ? 'physical' : 'download',
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 py-2 text-xs font-semibold text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
              >
                <option value="download">{c.typeDigital}</option>
                <option value="physical">{c.typePhysical}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right: Primary Photo Preview & Publish Action */}
        <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 lg:col-span-5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#212121] dark:text-white">
              {c.mockupPreviewTitle}
            </h2>
            <input
              ref={uploadCoverRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleUploadCover}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => uploadCoverRef.current?.click()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F1641E] hover:underline"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload</span>
            </button>
          </div>

          {draft.mockupImageDataUrl ? (
            <img
              src={draft.mockupImageDataUrl}
              alt="Primary Etsy mockup"
              className="aspect-[4/3] w-full rounded-xl border border-neutral-200 object-cover dark:border-white/10"
            />
          ) : (
            <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-[#F5F5F5] p-6 text-center dark:border-white/15 dark:bg-white/[0.03]">
              <ImagePlus className="mb-2 h-8 w-8 text-neutral-400" />
              <p className="text-xs text-neutral-500 dark:text-neutral-400">{c.noMockupNotice}</p>
              <button
                type="button"
                onClick={() => onNavigateView('ai-mockup')}
                className="mt-3 rounded-full border border-neutral-300 bg-white px-4 py-1.5 text-xs font-semibold text-[#212121] hover:border-[#F1641E] dark:border-white/15 dark:bg-[#151518] dark:text-white"
              >
                {c.goToMockupBtn}
              </button>
            </div>
          )}

          {publishError && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              {publishError}
            </div>
          )}

          {needsWriteScope && (
            <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <p className="font-medium">{c.reauthWriteBtn}</p>
              <div className="flex flex-wrap gap-2">
                <a
                  href="https://www.etsy.com/your/shops/me/tools/listings/create"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#D95314]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{c.viewOnEtsyBtn}</span>
                </a>
                <button
                  type="button"
                  onClick={() => onNavigateView('chrome-extension')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-amber-400 px-3.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-400/40 dark:text-amber-100 dark:hover:bg-amber-500/20"
                >
                  <Store className="h-3.5 w-3.5" />
                  <span>Chrome Extension</span>
                </button>
              </div>
            </div>
          )}

          {!isConnected ? (
            <button
              type="button"
              onClick={() => onNavigateView('chrome-extension')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F1641E] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#D95314]"
            >
              <Store className="h-4 w-4" />
              <span>{c.connectFirstBtn}</span>
            </button>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={handlePublish}
                disabled={publishing || !draft.title.trim() || draft.description.trim().length < 20}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F1641E] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-50"
              >
                <Rocket className="h-4 w-4" />
                <span>{publishing ? c.publishingBtn : c.publishBtn}</span>
              </button>
              <a
                href="https://www.etsy.com/your/shops/me/tools/listings/create"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{c.viewOnEtsyBtn}</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
