'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  ExternalLink,
  FileEdit,
  Languages,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
  Wand2,
} from 'lucide-react';
import { COCKPIT_COPY } from './i18n';
import {
  authedFetch,
  normalizeListingDraftForFill,
  validateEtsySeoDraft,
  type EtsyPageContext,
  type ExtensionLocale,
  type FillFormReport,
  type ListingDraftForFill,
  type PassiveSessionStats,
  type SyncProgressState,
} from './types';

interface SuggestedReply {
  style: 'polite_quick' | 'solution_focused' | 'polite_boundary';
  label_local: string;
  reply_en: string;
  back_translation_local: string;
}

interface MessageAnalyzeResult {
  buyer_message_translated: string;
  detected_intent: string;
  urgency: 'low' | 'medium' | 'high';
  order_insight: string;
  policy_tip_local: string;
  suggested_replies: SuggestedReply[];
}

interface DraftTranslateResult {
  reply_en: string;
  back_translation_local: string;
  policy_tip_local: string;
}

interface SavedDesignRow {
  id: string;
  title: string;
  niche: string | null;
  status: string;
  description: string;
  tags: string[];
  price_usd: number;
  quantity: number;
  design_image_url: string | null;
  mockup_image_url: string | null;
  updated_at: string;
}

interface EnrichedListingData {
  listing_id: number;
  title: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  fav_rate: number;
  seo_score: number;
  estimated_monthly_sales: number;
  tags: string[];
  shop_name: string | null;
}

interface SoldScanItem {
  listingId: number;
  salesCount: number;
  title?: string;
}

interface AssistantTabProps {
  locale: ExtensionLocale;
  token: string | null;
  context: EtsyPageContext;
  syncProgress: SyncProgressState;
  passiveStats: PassiveSessionStats;
  lastFormReport: FillFormReport | null;
  lastReplyInsertResult: { ok: boolean; error?: string } | null;
  soldScanResults: SoldScanItem[];
  scanningSold: boolean;
  onStartSync: () => void;
  onInsertReply: (text: string) => void;
  onFillListingForm: (draft: ListingDraftForFill) => void;
  onScanShopSold: (shopName: string, salesUrl?: string | null) => void;
  onQuickSearchTag: (tag: string) => void;
  onOpenAiClone: (title: string, tags: string[]) => void;
  onOpenExternalUrl: (url: string) => void;
}

export function AssistantTab({
  locale,
  token,
  context,
  syncProgress,
  passiveStats,
  lastFormReport,
  lastReplyInsertResult,
  soldScanResults,
  scanningSold,
  onStartSync,
  onInsertReply,
  onFillListingForm,
  onScanShopSold,
  onQuickSearchTag,
  onOpenAiClone,
  onOpenExternalUrl,
}: AssistantTabProps) {
  const t = COCKPIT_COPY[locale];

  // --- Messages Assistant State ---
  const [manualBuyerMsg, setManualBuyerMsg] = useState('');
  const [analyzingMsg, setAnalyzingMsg] = useState(false);
  const [analyzeResult, setAnalyzeResult] = useState<MessageAnalyzeResult | null>(null);
  const [msgError, setMsgError] = useState<string | null>(null);
  const [sellerDraft, setSellerDraft] = useState('');
  const [draftTone, setDraftTone] = useState<'warm' | 'professional' | 'firm_policy'>('warm');
  const [translatingDraft, setTranslatingDraft] = useState(false);
  const [draftResult, setDraftResult] = useState<DraftTranslateResult | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pastedId, setPastedId] = useState<string | null>(null);

  // --- Listing Form Filler State ---
  const [fillerMode, setFillerMode] = useState<'saved' | 'ai'>('saved');
  const [designs, setDesigns] = useState<SavedDesignRow[]>([]);
  const [designsLoading, setDesignsLoading] = useState(false);
  const [designSearch, setDesignSearch] = useState('');
  const [selectedDraft, setSelectedDraft] = useState<ListingDraftForFill | null>(null);
  const [fillingForm, setFillingForm] = useState(false);
  const [aiSeoPrompt, setAiSeoPrompt] = useState('');
  const [aiSeoLoading, setAiSeoLoading] = useState(false);
  const [aiSeoError, setAiSeoError] = useState<string | null>(null);

  // --- Live Research State ---
  const [enrichedListing, setEnrichedListing] = useState<EnrichedListingData | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [prodCost, setProdCost] = useState('5.50');
  const [shipCost, setShipCost] = useState('3.50');
  const [savingItem, setSavingItem] = useState(false);
  const [savedFlag, setSavedFlag] = useState<string | null>(null);

  // Auto-clear filling state when report arrives
  useEffect(() => {
    if (lastFormReport) {
      setFillingForm(false);
    }
  }, [lastFormReport]);

  // Load saved designs when user is on listing_editor
  const loadDesigns = useCallback(async () => {
    setDesignsLoading(true);
    try {
      const res = await authedFetch('/api/etsy/designs?limit=50', token);
      if (res.ok) {
        const json = (await res.json()) as { designs?: SavedDesignRow[] };
        const rows = json.designs || [];
        setDesigns(rows);
        if (rows.length > 0 && !selectedDraft) {
          const first = rows[0];
          const imgs = [first.mockup_image_url, first.design_image_url].filter(
            (x): x is string => Boolean(x)
          );
          setSelectedDraft(
            normalizeListingDraftForFill({
              id: first.id,
              title: first.title || '',
              description: first.description || '',
              tags: Array.isArray(first.tags) ? first.tags : [],
              priceUsd: Number(first.price_usd || 9.99),
              quantity: Number(first.quantity || 99),
              imageUrls: imgs,
            })
          );
        }
      }
    } catch {
      // Ignore transient errors
    } finally {
      setDesignsLoading(false);
    }
  }, [token, selectedDraft]);

  useEffect(() => {
    if (context.pageKind === 'listing_editor') {
      void loadDesigns();
    }
  }, [context.pageKind, loadDesigns]);

  // Lookup enriched listing details when on an Etsy listing page
  useEffect(() => {
    let active = true;
    if (context.pageKind !== 'listing' || !context.listingId) {
      setEnrichedListing(null);
      return;
    }
    setSavedFlag(null);
    setLookupLoading(true);
    void authedFetch(`/api/extension/lookup?listingId=${context.listingId}`, token)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { found?: boolean; listing?: EnrichedListingData } | null) => {
        if (active && json?.found && json.listing) {
          setEnrichedListing(json.listing);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLookupLoading(false);
      });
    return () => {
      active = false;
    };
  }, [context.pageKind, context.listingId, token]);

  // Reset message analysis when conversation changes
  useEffect(() => {
    setAnalyzeResult(null);
    setMsgError(null);
    setPastedId(null);
  }, [context.conversationId, context.buyerMessage]);

  async function handleAnalyzeMessage() {
    const buyerText = (context.buyerMessage || manualBuyerMsg).trim();
    if (!buyerText && (!context.recentThread || context.recentThread.length === 0)) {
      setMsgError(t.messages.emptyNotice);
      return;
    }
    setAnalyzingMsg(true);
    setMsgError(null);
    try {
      const res = await authedFetch('/api/extension/message-assist', token, {
        method: 'POST',
        body: JSON.stringify({
          mode: 'analyze_and_suggest',
          sellerLocale: locale,
          conversationId: context.conversationId || '',
          buyerName: context.buyerName || '',
          buyerMessage: buyerText,
          recentThread: context.recentThread || [],
          orderId: context.linkedOrderId || null,
          listingTitle: context.linkedListingTitle || '',
          tone: draftTone,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        result?: MessageAnalyzeResult;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.result) {
        setMsgError(json.error || 'Could not analyze message');
        return;
      }
      setAnalyzeResult(json.result);
    } catch {
      setMsgError('Network error');
    } finally {
      setAnalyzingMsg(false);
    }
  }

  async function handleTranslateDraft() {
    if (!sellerDraft.trim()) return;
    setTranslatingDraft(true);
    setMsgError(null);
    try {
      const res = await authedFetch('/api/extension/message-assist', token, {
        method: 'POST',
        body: JSON.stringify({
          mode: 'translate_draft',
          sellerLocale: locale,
          conversationId: context.conversationId || '',
          buyerName: context.buyerName || '',
          buyerMessage: (context.buyerMessage || manualBuyerMsg).trim(),
          sellerDraft: sellerDraft.trim(),
          tone: draftTone,
          orderId: context.linkedOrderId || null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        result?: DraftTranslateResult;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.result) {
        setMsgError(json.error || 'Translation failed');
        return;
      }
      setDraftResult(json.result);
    } catch {
      setMsgError('Network error');
    } finally {
      setTranslatingDraft(false);
    }
  }

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard error
    }
  }

  function pasteReply(id: string, text: string) {
    onInsertReply(text);
    setPastedId(id);
    setTimeout(() => setPastedId(null), 2200);
  }

  async function handleGenerateQuickAiSeo() {
    if (!aiSeoPrompt.trim()) return;
    setAiSeoLoading(true);
    setAiSeoError(null);
    try {
      const res = await authedFetch('/api/etsy/ai', token, {
        method: 'POST',
        body: JSON.stringify({
          mode: 'listing',
          locale,
          prompt: aiSeoPrompt.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        result?: {
          optimizedTitle?: string;
          optimizedTags?: string[];
          optimizedDescription?: string;
        };
        error?: string;
      };
      if (!res.ok || !json.ok || !json.result) {
        setAiSeoError(json.error || 'AI generation failed');
        return;
      }
      setSelectedDraft(
        normalizeListingDraftForFill({
          title: json.result.optimizedTitle || aiSeoPrompt.trim(),
          description: json.result.optimizedDescription || '',
          tags: Array.isArray(json.result.optimizedTags) ? json.result.optimizedTags : [],
          priceUsd: 9.99,
          quantity: 99,
          imageUrls: [],
        })
      );
    } catch {
      setAiSeoError('Network error');
    } finally {
      setAiSeoLoading(false);
    }
  }

  async function handleSaveListing() {
    if (!context.listingId) return;
    setSavingItem(true);
    try {
      const res = await authedFetch('/api/extension/sync', token, {
        method: 'POST',
        body: JSON.stringify({
          type: 'listing_scrape',
          listingId: context.listingId,
          title: enrichedListing?.title || context.title || `Listing #${context.listingId}`,
          price: enrichedListing?.price ?? context.price ?? 0,
          currency: enrichedListing?.currency_code || context.currency || 'USD',
          views: enrichedListing?.views ?? context.views ?? 0,
          numFavorers: enrichedListing?.num_favorers ?? context.numFavorers ?? 0,
          tags: enrichedListing?.tags || context.tags || [],
          shopName: enrichedListing?.shop_name || context.shopName || null,
          imageUrl: context.imageUrl || null,
          url: context.url,
          isDigital: Boolean(context.isDigital),
        }),
      });
      if (res.ok) setSavedFlag('listing');
    } finally {
      setSavingItem(false);
    }
  }

  async function handleSaveShop() {
    if (!context.shopName) return;
    setSavingItem(true);
    try {
      const res = await authedFetch('/api/extension/sync', token, {
        method: 'POST',
        body: JSON.stringify({
          type: 'shop_scrape',
          shopName: context.shopName,
          shopId: context.shopId || null,
          totalSales: context.totalSales || 0,
          activeListings: context.activeListings || 0,
          reviewCount: context.reviewCount ?? null,
          reviewAverage: context.reviewAverage ?? null,
          isSalesPublic: Boolean(context.isSalesPublic),
          salesUrl: context.salesUrl || null,
          iconUrl: context.iconUrl || null,
          url: context.url,
        }),
      });
      if (res.ok) setSavedFlag('shop');
    } finally {
      setSavingItem(false);
    }
  }

  async function handleSaveSearchKeyword() {
    if (!context.keyword) return;
    setSavingItem(true);
    try {
      const res = await authedFetch('/api/extension/sync', token, {
        method: 'POST',
        body: JSON.stringify({
          type: 'search_scrape',
          keyword: context.keyword,
          listings: context.searchListings || [],
          addToWatchlist: true,
        }),
      });
      if (res.ok) setSavedFlag('search');
    } finally {
      setSavingItem(false);
    }
  }

  async function handleSaveAdsMetrics() {
    if (!context.adsMetrics) return;
    setSavingItem(true);
    try {
      const res = await authedFetch('/api/extension/sync', token, {
        method: 'POST',
        body: JSON.stringify({
          type: 'ads_scrape',
          shopName: context.sellerShopName || 'My Shop',
          shopId: context.sellerShopId || null,
          spend: context.adsMetrics.spend || 0,
          clicks: context.adsMetrics.clicks || 0,
          views: context.adsMetrics.views || 0,
          ordersFromAds: context.adsMetrics.ordersFromAds || 0,
          revenueFromAds: context.adsMetrics.revenueFromAds || 0,
          roas: context.adsMetrics.roas,
          currency: context.adsMetrics.currency || 'USD',
          url: context.url,
        }),
      });
      if (res.ok) setSavedFlag('ads');
    } finally {
      setSavingItem(false);
    }
  }

  const filteredDesigns = useMemo(() => {
    const q = designSearch.trim().toLowerCase();
    if (!q) return designs;
    return designs.filter(
      (d) =>
        (d.title || '').toLowerCase().includes(q) ||
        (d.niche || '').toLowerCase().includes(q)
    );
  }, [designs, designSearch]);

  const draftValidation = useMemo(() => {
    if (!selectedDraft) return null;
    return validateEtsySeoDraft(selectedDraft);
  }, [selectedDraft]);

  // =========================================================================
  // 1. ETSY MESSAGES ASSISTANT
  // =========================================================================
  if (context.pageKind === 'messages') {
    const activeBuyerText = (context.buyerMessage || '').trim();
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#F1641E]" />
              <h2 className="text-xs font-bold text-[#212121] dark:text-white">
                {t.messages.title}
              </h2>
            </div>
            {context.linkedOrderId && (
              <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-neutral-700 dark:bg-white/10 dark:text-neutral-200">
                #{context.linkedOrderId}
              </span>
            )}
          </div>

          {context.buyerName && (
            <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              {t.messages.buyerLabel}:{' '}
              <span className="font-semibold text-[#212121] dark:text-white">
                {context.buyerName}
              </span>
            </p>
          )}

          {activeBuyerText ? (
            <div className="mt-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 text-xs leading-relaxed text-neutral-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200">
              {activeBuyerText}
            </div>
          ) : (
            <textarea
              value={manualBuyerMsg}
              onChange={(e) => setManualBuyerMsg(e.target.value)}
              rows={3}
              placeholder={t.messages.emptyNotice}
              className="mt-2.5 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs text-[#212121] placeholder:text-neutral-400 focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
            />
          )}

          <button
            type="button"
            disabled={analyzingMsg}
            onClick={() => void handleAnalyzeMessage()}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#F1641E] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-60"
          >
            {analyzingMsg ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Languages className="h-3.5 w-3.5" />
            )}
            {analyzingMsg ? t.messages.analyzing : t.messages.analyzeBtn}
          </button>

          {msgError && (
            <p className="mt-2 text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {msgError}
            </p>
          )}
          {lastReplyInsertResult && !lastReplyInsertResult.ok && (
            <p className="mt-2 text-[11px] font-medium text-amber-600 dark:text-amber-400">
              {t.messages.pasteManualFallback}
            </p>
          )}
        </div>

        {analyzeResult && (
          <div className="space-y-2.5">
            <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  {t.messages.translationTitle}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[#FFF1EB] px-2 py-0.5 text-[10px] font-bold text-[#C94B0F] dark:bg-[#F1641E]/20 dark:text-[#FF9B6B]">
                    {t.messages.intents[analyzeResult.detected_intent] ||
                      analyzeResult.detected_intent}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      analyzeResult.urgency === 'high'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                        : analyzeResult.urgency === 'medium'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                    }`}
                  >
                    {analyzeResult.urgency}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#212121] dark:text-neutral-100">
                {analyzeResult.buyer_message_translated}
              </p>
              {analyzeResult.order_insight && (
                <div className="mt-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-2 text-[11px] text-neutral-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-300">
                  <span className="font-semibold">{t.messages.orderContextTitle}: </span>
                  {analyzeResult.order_insight}
                </div>
              )}
              {analyzeResult.policy_tip_local && (
                <div className="mt-2 flex items-start gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{analyzeResult.policy_tip_local}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="px-0.5 text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                {t.messages.suggestionsTitle}
              </h3>
              {analyzeResult.suggested_replies.map((sug, idx) => {
                const key = `sug_${idx}`;
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-white/10 dark:bg-[#151518]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#F1641E]">
                        {sug.label_local}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void copyText(key, sug.reply_en)}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2 py-1 text-[10px] font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/10"
                        >
                          {copiedId === key ? (
                            <Check className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedId === key ? t.messages.copied : t.messages.copyBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => pasteReply(key, sug.reply_en)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#212121] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-neutral-800 dark:bg-white dark:text-[#111114] dark:hover:bg-neutral-200"
                        >
                          {pastedId === key ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <ClipboardPaste className="h-3 w-3" />
                          )}
                          {pastedId === key ? t.messages.pasted : t.messages.pasteBtn}
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#212121] dark:text-neutral-100">
                      {sug.reply_en}
                    </p>
                    <p className="mt-1.5 border-t border-neutral-100 pt-1.5 text-[11px] text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                      {sug.back_translation_local}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Native Seller Draft -> Natural Etsy English */}
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <h3 className="text-xs font-bold text-[#212121] dark:text-white">
            {t.messages.draftTitle}
          </h3>
          <div className="mt-2 flex gap-1.5">
            {(['warm', 'professional', 'firm_policy'] as const).map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => setDraftTone(tone)}
                className={`flex-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                  draftTone === tone
                    ? 'border-[#F1641E] bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/20 dark:text-[#FF9B6B]'
                    : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/5'
                }`}
              >
                {tone === 'warm'
                  ? t.messages.toneWarm
                  : tone === 'professional'
                    ? t.messages.tonePro
                    : t.messages.toneFirm}
              </button>
            ))}
          </div>

          <textarea
            value={sellerDraft}
            onChange={(e) => setSellerDraft(e.target.value)}
            rows={3}
            placeholder={t.messages.draftPlaceholder}
            className="mt-2 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs text-[#212121] placeholder:text-neutral-400 focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
          />

          <button
            type="button"
            disabled={translatingDraft || !sellerDraft.trim()}
            onClick={() => void handleTranslateDraft()}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#212121] px-3 py-2 text-xs font-bold text-white transition hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-[#111114] dark:hover:bg-neutral-200"
          >
            {translatingDraft ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {translatingDraft ? t.messages.translating : t.messages.translateBtn}
          </button>

          {draftResult && (
            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#212121] dark:text-white">
                {draftResult.reply_en}
              </p>
              <p className="mt-2 text-[11px] text-neutral-600 dark:text-neutral-300">
                <span className="font-semibold">{t.messages.backTranslation}: </span>
                {draftResult.back_translation_local}
              </p>
              {draftResult.policy_tip_local && (
                <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                  <span className="font-semibold">{t.messages.policyTip}: </span>
                  {draftResult.policy_tip_local}
                </p>
              )}
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => pasteReply('draft', draftResult.reply_en)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#D95314]"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  {pastedId === 'draft' ? t.messages.pasted : t.messages.pasteBtn}
                </button>
                <button
                  type="button"
                  onClick={() => void copyText('draft', draftResult.reply_en)}
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-800 dark:border-white/15 dark:bg-transparent dark:text-white"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === 'draft' ? t.messages.copied : t.messages.copyBtn}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="flex items-start gap-1.5 px-1 text-[11px] text-neutral-500 dark:text-neutral-400">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{t.messages.safetyNotice}</span>
        </p>
      </div>
    );
  }

  // =========================================================================
  // 2. ETSY LISTING EDITOR — SMART FORM FILLER
  // =========================================================================
  if (context.pageKind === 'listing_editor') {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileEdit className="h-4 w-4 text-[#F1641E]" />
              <h2 className="text-xs font-bold text-[#212121] dark:text-white">
                {t.filler.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void loadDesigns()}
              className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2 py-1 text-[10px] font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200"
            >
              <RefreshCw className={`h-3 w-3 ${designsLoading ? 'animate-spin' : ''}`} />
              {t.filler.refreshBtn}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            {t.filler.sub}
          </p>

          <div className="mt-2.5 flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 dark:border-white/10 dark:bg-[#0E0E10]">
            <button
              type="button"
              onClick={() => setFillerMode('saved')}
              className={`flex-1 rounded-md py-1.5 text-[11px] font-bold transition ${
                fillerMode === 'saved'
                  ? 'bg-white text-[#212121] shadow-xs dark:bg-[#212126] dark:text-white'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {t.filler.savedDraftsTab} ({designs.length})
            </button>
            <button
              type="button"
              onClick={() => setFillerMode('ai')}
              className={`flex-1 rounded-md py-1.5 text-[11px] font-bold transition ${
                fillerMode === 'ai'
                  ? 'bg-white text-[#212121] shadow-xs dark:bg-[#212126] dark:text-white'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {t.filler.quickAiTab}
            </button>
          </div>

          {fillerMode === 'saved' ? (
            <div className="mt-2.5 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-neutral-400" />
                <input
                  type="text"
                  value={designSearch}
                  onChange={(e) => setDesignSearch(e.target.value)}
                  placeholder={t.filler.searchPlaceholder}
                  className="w-full rounded-lg border border-neutral-200 bg-white py-1.5 pr-2.5 pl-8 text-xs text-[#212121] placeholder:text-neutral-400 focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                />
              </div>

              {designsLoading ? (
                <div className="flex items-center justify-center py-6 text-neutral-400">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : filteredDesigns.length === 0 ? (
                <p className="py-4 text-center text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t.filler.noDrafts}
                </p>
              ) : (
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-0.5">
                  {filteredDesigns.map((d) => {
                    const isSelected = selectedDraft?.id === d.id;
                    const thumb = d.mockup_image_url || d.design_image_url;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          const imgs = [d.mockup_image_url, d.design_image_url].filter(
                            (x): x is string => Boolean(x)
                          );
                          setSelectedDraft(
                            normalizeListingDraftForFill({
                              id: d.id,
                              title: d.title || '',
                              description: d.description || '',
                              tags: Array.isArray(d.tags) ? d.tags : [],
                              priceUsd: Number(d.price_usd || 9.99),
                              quantity: Number(d.quantity || 99),
                              imageUrls: imgs,
                            })
                          );
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition ${
                          isSelected
                            ? 'border-[#F1641E] bg-[#FFF1EB]/60 dark:bg-[#F1641E]/15'
                            : 'border-neutral-200 bg-white hover:bg-neutral-50 dark:border-white/10 dark:bg-[#0E0E10] dark:hover:bg-white/5'
                        }`}
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            className="h-9 w-9 shrink-0 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-neutral-100 text-neutral-400 dark:bg-white/10">
                            <FileEdit className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#212121] dark:text-white">
                            {d.title}
                          </p>
                          <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                            ${Number(d.price_usd || 0).toFixed(2)} · {(d.tags || []).length}/13 tags
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-2.5 space-y-2">
              <textarea
                value={aiSeoPrompt}
                onChange={(e) => setAiSeoPrompt(e.target.value)}
                rows={2}
                placeholder={t.filler.aiPromptPlaceholder}
                className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs text-[#212121] placeholder:text-neutral-400 focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
              <button
                type="button"
                disabled={aiSeoLoading || !aiSeoPrompt.trim()}
                onClick={() => void handleGenerateQuickAiSeo()}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#212121] px-3 py-2 text-xs font-bold text-white hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-[#111114]"
              >
                {aiSeoLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                {aiSeoLoading ? t.filler.aiGenerating : t.filler.aiGenerateBtn}
              </button>
              {aiSeoError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400">{aiSeoError}</p>
              )}
            </div>
          )}

          {/* Wide-screen studio shortcuts */}
          <div className="mt-3 flex gap-2 border-t border-neutral-100 pt-2.5 dark:border-white/10">
            <button
              type="button"
              onClick={() => onOpenExternalUrl('https://tools.podsy.pro')}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-neutral-200 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/5"
            >
              <ExternalLink className="h-3 w-3" />
              {t.filler.studioLink}
            </button>
            <button
              type="button"
              onClick={() => onOpenExternalUrl('https://tools.podsy.pro/ai-mockup')}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-neutral-200 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/5"
            >
              <ExternalLink className="h-3 w-3" />
              {t.filler.mockupLink}
            </button>
          </div>
        </div>

        {/* Selected Draft Preview & Etsy SEO Checklist */}
        {selectedDraft && draftValidation && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
            <h3 className="text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              {t.filler.checklistTitle}
            </h3>

            <div className="mt-2 space-y-2">
              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                    {t.filler.fields.title}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      draftValidation.titleOk ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {draftValidation.titleChars}/100 · {draftValidation.titleWords}/14w
                  </span>
                </div>
                <input
                  type="text"
                  value={selectedDraft.title}
                  onChange={(e) =>
                    setSelectedDraft({ ...selectedDraft, title: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                    {t.filler.fields.price} ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.20"
                    value={selectedDraft.priceUsd}
                    onChange={(e) =>
                      setSelectedDraft({
                        ...selectedDraft,
                        priceUsd: Number(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-mono text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                    {t.filler.fields.quantity}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={selectedDraft.quantity}
                    onChange={(e) =>
                      setSelectedDraft({
                        ...selectedDraft,
                        quantity: Math.max(1, Math.trunc(Number(e.target.value) || 1)),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-mono text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                    {t.filler.fields.tags}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      draftValidation.tagsOk ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {draftValidation.tagCount}/13 (≤20ch)
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {selectedDraft.tags.slice(0, 13).map((tag, i) => (
                    <span
                      key={`${tag}_${i}`}
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                        tag.length > 20
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-white/10 dark:bg-white/5 dark:text-neutral-200'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={fillingForm}
                onClick={() => {
                  setFillingForm(true);
                  onFillListingForm(normalizeListingDraftForFill(selectedDraft));
                }}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#D95314] disabled:opacity-60"
              >
                {fillingForm ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {fillingForm ? t.filler.filling : t.filler.fillBtn}
              </button>
            </div>

            {lastFormReport && (
              <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 dark:border-white/10 dark:bg-white/[0.04]">
                <p className="text-[11px] font-bold text-[#212121] dark:text-white">
                  {t.filler.reportTitle}
                </p>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {lastFormReport.results.map((r) => (
                    <div
                      key={r.field}
                      className="flex items-center gap-1.5 text-[11px]"
                    >
                      {r.ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                      )}
                      <span className="truncate text-neutral-700 dark:text-neutral-200">
                        {t.filler.fields[r.field]}
                        {r.detail ? ` (${r.detail})` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <p className="flex items-start gap-1.5 px-1 text-[11px] text-neutral-500 dark:text-neutral-400">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{t.filler.safetyNotice}</span>
        </p>
      </div>
    );
  }

  // =========================================================================
  // 3. LIVE LISTING INTELLIGENCE
  // =========================================================================
  if (context.pageKind === 'listing') {
    const price = enrichedListing?.price ?? context.price ?? 0;
    const views = enrichedListing?.views ?? context.views ?? 0;
    const favs = enrichedListing?.num_favorers ?? context.numFavorers ?? 0;
    const favRate =
      enrichedListing?.fav_rate ?? (views > 0 ? Math.round((favs / views) * 1000) / 10 : 0);
    const seoScore = enrichedListing?.seo_score ?? 0;
    const estMonthly = enrichedListing?.estimated_monthly_sales ?? 0;
    const tags = (enrichedListing?.tags?.length ? enrichedListing.tags : context.tags) || [];
    const title = enrichedListing?.title || context.title || '';

    const costNum = Math.max(0, Number(prodCost) || 0);
    const shipNum = Math.max(0, Number(shipCost) || 0);
    // Standard Etsy fees: 6.5% transaction + 3% + $0.25 processing + $0.20 listing
    const etsyFees = price * 0.095 + 0.45;
    const netProfit = Math.round((price - costNum - shipNum - etsyFees) * 100) / 100;
    const marginPct = price > 0 ? Math.round((netProfit / price) * 100) : 0;

    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-start gap-2.5">
            {context.imageUrl && (
              <img
                src={context.imageUrl}
                alt=""
                className="h-12 w-12 shrink-0 rounded-lg object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-xs font-bold leading-snug text-[#212121] dark:text-white">
                {title || `Listing #${context.listingId}`}
              </p>
              <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                {enrichedListing?.shop_name || context.shopName || 'Etsy'} · #{context.listingId}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <MetricTile label={t.research.price} value={`$${price.toFixed(2)}`} />
            <MetricTile
              label={t.research.views}
              value={lookupLoading ? '...' : views.toLocaleString()}
            />
            <MetricTile
              label={t.research.favorites}
              value={lookupLoading ? '...' : favs.toLocaleString()}
            />
            <MetricTile label={t.research.favRate} value={`${favRate}%`} />
            <MetricTile label={t.research.seoScore} value={seoScore ? `${seoScore}/100` : '—'} />
            <MetricTile label={t.research.estMonthly} value={estMonthly ? `~${estMonthly}` : '—'} />
          </div>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={savingItem}
              onClick={() => void handleSaveListing()}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] px-3 py-2 text-xs font-bold text-white hover:bg-[#D95314] disabled:opacity-60"
            >
              {savedFlag === 'listing' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Bookmark className="h-3.5 w-3.5" />
              )}
              {savedFlag === 'listing' ? t.research.saved : t.research.saveListing}
            </button>
            <button
              type="button"
              onClick={() => onOpenAiClone(title, tags)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-bold text-[#212121] hover:bg-neutral-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
              {t.research.openInStudio}
            </button>
          </div>
        </div>

        {/* Clickable SEO Tags */}
        {tags.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#212121] dark:text-white">
                <Tag className="h-3.5 w-3.5 text-[#F1641E]" />
                {t.research.tagsTitle} ({tags.length})
              </span>
              <span className="text-[10px] text-neutral-400">{t.research.clickTagHint}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onQuickSearchTag(tag)}
                  className="rounded-md border border-neutral-200 bg-neutral-50 px-2 py-1 text-[11px] font-medium text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Profit Calculator */}
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#212121] dark:text-white">
            <Calculator className="h-3.5 w-3.5 text-[#F1641E]" />
            {t.research.profitCalcTitle}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-semibold text-neutral-500">
                {t.research.costLabel}
              </label>
              <input
                type="number"
                step="0.5"
                value={prodCost}
                onChange={(e) => setProdCost(e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-neutral-200 bg-white px-2 py-1.5 font-mono text-xs text-[#212121] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-neutral-500">
                {t.research.shipLabel}
              </label>
              <input
                type="number"
                step="0.5"
                value={shipCost}
                onChange={(e) => setShipCost(e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-neutral-200 bg-white px-2 py-1.5 font-mono text-xs text-[#212121] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2 dark:bg-white/[0.04]">
            <div>
              <p className="text-[10px] text-neutral-500">{t.research.netProfit}</p>
              <p
                className={`font-mono text-sm font-extrabold ${
                  netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'
                }`}
              >
                ${netProfit.toFixed(2)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-neutral-500">{t.research.margin}</p>
              <p className="font-mono text-sm font-bold text-[#212121] dark:text-white">
                {marginPct}%
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. COMPETITOR SHOP INTELLIGENCE
  // =========================================================================
  if (context.pageKind === 'shop') {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center gap-2.5">
            {context.iconUrl ? (
              <img src={context.iconUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/20">
                <Store className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-extrabold text-[#212121] dark:text-white">
                {context.shopName || 'Etsy Shop'}
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {t.research.shopTitle}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <MetricTile
              label={t.myShop.sales}
              value={(context.totalSales || 0).toLocaleString()}
            />
            <MetricTile
              label={t.myShop.activeListings}
              value={(context.activeListings || 0).toLocaleString()}
            />
            <MetricTile
              label={t.myShop.rating}
              value={context.reviewAverage ? `${context.reviewAverage.toFixed(1)}★` : '—'}
            />
          </div>

          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              disabled={savingItem}
              onClick={() => void handleSaveShop()}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] px-3 py-2 text-xs font-bold text-white hover:bg-[#D95314]"
            >
              {savedFlag === 'shop' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Bookmark className="h-3.5 w-3.5" />
              )}
              {savedFlag === 'shop' ? t.research.saved : t.research.saveShop}
            </button>
            {context.shopName && (
              <button
                type="button"
                disabled={scanningSold}
                onClick={() => onScanShopSold(context.shopName!, context.salesUrl)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-bold text-[#212121] hover:bg-neutral-50 disabled:opacity-60 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              >
                {scanningSold ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5 text-[#F1641E]" />
                )}
                {scanningSold ? t.research.scanningSold : t.research.scanSoldBtn}
              </button>
            )}
          </div>
        </div>

        {soldScanResults.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
            <h3 className="text-xs font-bold text-[#212121] dark:text-white">
              {t.research.topSoldTitle} ({soldScanResults.length})
            </h3>
            <div className="mt-2 max-h-60 space-y-1.5 overflow-y-auto">
              {soldScanResults.slice(0, 15).map((item) => (
                <button
                  key={item.listingId}
                  type="button"
                  onClick={() =>
                    onOpenExternalUrl(`https://www.etsy.com/listing/${item.listingId}`)
                  }
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 text-left text-xs hover:border-[#F1641E] dark:border-white/5 dark:bg-white/[0.04]"
                >
                  <span className="truncate font-medium text-[#212121] dark:text-neutral-100">
                    {item.title || `Listing #${item.listingId}`}
                  </span>
                  <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    {item.salesCount}x
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 5. SEARCH PAGE RADAR
  // =========================================================================
  if (context.pageKind === 'search') {
    const items = context.searchListings || [];
    const prices = items.map((i) => i.price).filter((p) => p > 0);
    const avgPrice =
      prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
    const digitalCount = items.filter((i) => i.isDigital).length;

    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <p className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
            {t.research.searchTitle}
          </p>
          <h2 className="mt-0.5 text-sm font-extrabold text-[#212121] dark:text-white">
            “{context.keyword || 'Etsy'}”
          </h2>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <MetricTile label={t.research.sampleCount} value={String(items.length)} />
            <MetricTile label={t.research.avgPrice} value={`$${avgPrice.toFixed(2)}`} />
            <MetricTile
              label="Digital %"
              value={items.length > 0 ? `${Math.round((digitalCount / items.length) * 100)}%` : '0%'}
            />
          </div>

          <button
            type="button"
            disabled={savingItem}
            onClick={() => void handleSaveSearchKeyword()}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] px-3 py-2 text-xs font-bold text-white hover:bg-[#D95314]"
          >
            {savedFlag === 'search' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            {savedFlag === 'search' ? t.research.saved : t.research.saveKeyword}
          </button>
        </div>

        {items.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-white/10 dark:bg-[#151518]">
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {items.slice(0, 15).map((item) => (
                <button
                  key={item.listingId}
                  type="button"
                  onClick={() =>
                    onOpenExternalUrl(
                      item.url || `https://www.etsy.com/listing/${item.listingId}`
                    )
                  }
                  className="flex w-full items-center gap-2 rounded-lg border border-neutral-100 p-1.5 text-left hover:border-[#F1641E] dark:border-white/5"
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt=""
                      className="h-8 w-8 shrink-0 rounded object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold text-[#212121] dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-neutral-500">
                      ${item.price.toFixed(2)} {item.shopName ? `· ${item.shopName}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 6. SELLER DASHBOARD / ORDERS / ADS / IDLE — CONTROLLED SYNC + PASSIVE STATS
  // =========================================================================
  const progressPct =
    syncProgress.totalSteps && syncProgress.step
      ? Math.min(100, Math.round((syncProgress.step / syncProgress.totalSteps) * 100))
      : 0;

  return (
    <div className="space-y-3">
      {/* Main Controlled Sync Card */}
      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#212121] dark:text-white">
              {t.syncCard.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
              {t.syncCard.sub}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={syncProgress.status === 'running' || syncProgress.status === 'cooldown'}
          onClick={onStartSync}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#D95314] disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${syncProgress.status === 'running' ? 'animate-spin' : ''}`}
          />
          {syncProgress.status === 'running' ? t.syncCard.running : t.syncCard.startBtn}
        </button>

        {syncProgress.status === 'running' && (
          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
              <span>{syncProgress.stepLabel || t.syncCard.running}</span>
              <span className="font-mono">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[#F1641E] transition-all duration-300"
                style={{ width: `${Math.max(10, progressPct)}%` }}
              />
            </div>
          </div>
        )}

        {syncProgress.status === 'done' && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{syncProgress.message || 'Sync complete!'}</span>
          </div>
        )}

        {syncProgress.status === 'cooldown' && (
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">{t.syncCard.cooldownTitle}</p>
              <p className="text-[11px]">{syncProgress.message}</p>
            </div>
          </div>
        )}

        {syncProgress.status === 'error' && syncProgress.message && (
          <p className="mt-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            {syncProgress.message}
          </p>
        )}
      </div>

      {/* Etsy Ads quick card if on Ads page */}
      {context.pageKind === 'seller_ads' && context.adsMetrics && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <h3 className="text-xs font-bold text-[#212121] dark:text-white">
            {t.syncCard.adsTitle}
          </h3>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <MetricTile
              label="Spend"
              value={`$${Number(context.adsMetrics.spend || 0).toFixed(2)}`}
            />
            <MetricTile
              label="Revenue"
              value={`$${Number(context.adsMetrics.revenueFromAds || 0).toFixed(2)}`}
            />
            <MetricTile
              label="Clicks"
              value={String(context.adsMetrics.clicks || 0)}
            />
          </div>
          <button
            type="button"
            disabled={savingItem}
            onClick={() => void handleSaveAdsMetrics()}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#212121] px-3 py-2 text-xs font-bold text-white dark:bg-white dark:text-[#111114]"
          >
            {savedFlag === 'ads' ? t.research.saved : t.syncCard.syncAdsBtn}
          </button>
        </div>
      )}

      {/* Passive Session Capture Counter */}
      <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#212121] dark:text-white">
            {t.syncCard.passiveTitle}
          </span>
          <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-bold text-[#212121] dark:bg-white/10 dark:text-white">
            {passiveStats.totalCaptures}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {Object.entries(passiveStats.byCategory).map(([cat, count]) => (
            <span
              key={cat}
              className="rounded border border-neutral-200 px-2 py-0.5 text-[10px] font-medium text-neutral-600 dark:border-white/10 dark:text-neutral-300"
            >
              {cat}: <strong className="font-mono">{count}</strong>
            </span>
          ))}
        </div>
      </div>

      {/* Quick Etsy Navigation Shortcuts when idle */}
      {context.pageKind === 'idle' && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <h3 className="text-xs font-bold text-[#212121] dark:text-white">
            {t.syncCard.idleTitle}
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            {t.syncCard.idleSub}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onOpenExternalUrl('https://www.etsy.com/your/shops/me/dashboard')}
              className="flex items-center justify-center gap-1 rounded-lg border border-neutral-200 py-2 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] dark:border-white/10 dark:text-neutral-200"
            >
              {t.syncCard.goSeller}
              <ArrowUpRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onOpenExternalUrl('https://www.etsy.com/messages')}
              className="flex items-center justify-center gap-1 rounded-lg border border-neutral-200 py-2 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] dark:border-white/10 dark:text-neutral-200"
            >
              {t.syncCard.goMessages}
              <ArrowUpRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenExternalUrl('https://www.etsy.com/your/shops/me/tools/listings/create')
              }
              className="flex items-center justify-center gap-1 rounded-lg border border-neutral-200 py-2 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] dark:border-white/10 dark:text-neutral-200"
            >
              {t.syncCard.goListing}
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 dark:border-white/5 dark:bg-white/[0.04]">
      <p className="truncate text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
        {label}
      </p>
      <p className="mt-0.5 truncate font-mono text-xs font-extrabold text-[#212121] dark:text-white">
        {value}
      </p>
    </div>
  );
}
