'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Heart,
  Image as ImageIcon,
  Key,
  List,
  Package,
  PieChart,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Target,
  Trash2,
  TrendingUp,
  Unplug,
  User,
} from 'lucide-react';
import type { EtsySuiteWorkspaceData } from '@/lib/etsy/server';
import type { UnifiedWorkspaceData } from '@/lib/workspace/hub.server';
import { formatMoneyFromUsd, getIntlLocale, type GeoPricing } from '@/lib/geo';
import { computeNextUncompletedDay } from '@/lib/assistant/progress';
import type {
  EtsyAiHistoryItem,
  EtsyFavoriteItem,
  EtsyPodProviderItem,
} from '@/lib/types';
import { ETSY_COPY, type EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import { UNIFIED_COPY } from '@/components/etsy/unified-copy';
import { EtsyProfitCalculator } from '@/components/etsy/EtsyProfitCalculator';
import { EtsySidebar } from '@/components/etsy/EtsySidebar';
import { EtsyHeader } from '@/components/etsy/EtsyHeader';
import { EtsyDashboardView } from '@/components/etsy/EtsyDashboardView';
import { EtsyAiResultView } from '@/components/etsy/EtsyAiResultView';
import { EtsyToolsStudioView } from '@/components/etsy/EtsyToolsStudioView';
import { EtsyMockupComposer } from '@/components/etsy/EtsyMockupComposer';
import { EtsyListingPublishView } from '@/components/etsy/EtsyListingPublishView';
import { EtsyAcademySections } from '@/components/etsy/EtsyAcademySections';
import { AccountDashboardClient } from '@/components/AccountDashboardClient';
import type {
  AiModeKey,
  EtsySearchListing,
  EtsySearchShop,
  EtsyViewKey,
  PipelineDraft,
} from '@/components/etsy/EtsyShellTypes';

interface EtsySuiteClientProps {
  initialWorkspace: EtsySuiteWorkspaceData;
  unifiedData?: UnifiedWorkspaceData;
  locale: EtsyCopyLocale;
  geoPricing: GeoPricing;
  academyUrl: string;
  homeUrl?: string;
  returnRoute?: 'account' | 'etsy';
  initialView?: EtsyViewKey;
  connectedNotice?: boolean;
  oauthError?: string | null;
}

const ITEMS_PER_PAGE = 12;

const TREND_PRESETS = [
  'minimalist botanical wall art',
  'retro sweatshirt png',
  'digital wedding invitation',
  'printable weekly planner',
  'personalized teacher mug',
  'boho nursery poster',
];

export function EtsySuiteClient({
  initialWorkspace,
  unifiedData,
  locale,
  geoPricing,
  academyUrl,
  homeUrl = '/',
  returnRoute = 'etsy',
  initialView = 'dashboard',
  connectedNotice = false,
  oauthError = null,
}: EtsySuiteClientProps) {
  const c = ETSY_COPY[locale];
  const uc = UNIFIED_COPY[locale];
  const intlLocale = getIntlLocale(locale);

  const [workspace, setWorkspace] = useState<EtsySuiteWorkspaceData>(initialWorkspace);
  const [activeView, setActiveView] = useState<EtsyViewKey>(initialView);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mockupSubTab, setMockupSubTab] = useState<'composer' | 'ai'>('composer');
  const [pipelineDraft, setPipelineDraft] = useState<PipelineDraft>({
    niche: '',
    selectedToolSlug: null,
    designImageDataUrl: null,
    mockupImageDataUrl: null,
    title: '',
    tags: [],
    description: '',
    priceUsd: 9.9,
    quantity: 99,
    listingType: 'download',
    publishedListingId: null,
    publishedUrl: null,
  });

  function updatePipelineDraft(patch: Partial<PipelineDraft>) {
    setPipelineDraft((prev) => ({ ...prev, ...patch }));
  }

  function useNicheInPipeline(opts: {
    niche: string;
    title?: string;
    tags?: string[];
    description?: string;
    priceUsd?: number;
  }) {
    updatePipelineDraft({
      niche: opts.niche,
      title: opts.title ?? pipelineDraft.title,
      tags: opts.tags ?? pipelineDraft.tags,
      description: opts.description ?? pipelineDraft.description,
      priceUsd: opts.priceUsd ?? pipelineDraft.priceUsd,
    });
    setAiPrompt(opts.niche);
    if (opts.title) setAiTitle(opts.title);
    if (opts.tags) setAiTagsText(opts.tags.join(', '));
    setActiveView('tools-studio');
  }

  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(
    connectedNotice
      ? { tone: 'success', text: c.banners.connectedToast }
      : oauthError
        ? { tone: 'error', text: oauthError }
        : null
  );

  // Shop Sync State
  const [syncing, setSyncing] = useState(false);

  // Shared Search & Listings State
  const [searchQuery, setSearchQuery] = useState('');
  const [productType, setProductType] = useState<'all' | 'digital' | 'physical'>('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<
    'relevant' | 'views' | 'favorites' | 'price_asc' | 'price_desc'
  >('relevant');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchListings, setSearchListings] = useState<EtsySearchListing[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  // Shop Analysis State
  const [shopLookupQuery, setShopLookupQuery] = useState('');
  const [shopResult, setShopResult] = useState<EtsySearchShop | null>(null);
  const [shopListings, setShopListings] = useState<EtsySearchListing[]>([]);
  const [shopSearching, setShopSearching] = useState(false);
  const [shopError, setShopError] = useState<string | null>(null);

  // Listing Analysis + Profit Calculator State
  const [listingLookupInput, setListingLookupInput] = useState('');
  const [selectedListing, setSelectedListing] = useState<EtsySearchListing | null>(null);
  const [listingLoading, setListingLoading] = useState(false);
  const [listingError, setListingError] = useState<string | null>(null);

  // Favorites Folder Tab State
  const [favFolderTab, setFavFolderTab] = useState<'keyword' | 'listing' | 'shop'>('keyword');

  // AI Studio State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiTitle, setAiTitle] = useState('');
  const [aiTagsText, setAiTagsText] = useState('');
  const [aiDescription, setAiDescription] = useState('');
  const [aiShopName, setAiShopName] = useState('');
  const [aiShopTitle, setAiShopTitle] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<Record<string, unknown> | null>(
    initialWorkspace.aiHistory[0]?.result_json || null
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // POD Providers State
  const [podProvider, setPodProvider] = useState<'printify' | 'printful' | 'gelato' | 'custom'>(
    'printify'
  );
  const [podLabel, setPodLabel] = useState('');
  const [podApiKey, setPodApiKey] = useState('');
  const [podSaving, setPodSaving] = useState(false);

  const fmtInt = (n: number) =>
    new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 0 }).format(n);
  const fmtMoney = (usd: number) =>
    formatMoneyFromUsd(usd, geoPricing.currency, geoPricing.rate, locale);
  const fmtDate = (iso: string | null) => {
    if (!iso) return c.shop.never;
    try {
      return new Intl.DateTimeFormat(intlLocale, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const favoriteKeySet = new Set(workspace.favorites.map((f) => `${f.item_type}:${f.item_key}`));
  const conn = workspace.connection;

  function activeAiModeForView(view: EtsyViewKey): AiModeKey {
    if (view === 'ai-idea') return 'idea';
    if (view === 'ai-clone') return 'clone';
    if (view === 'ai-report') return 'report';
    if (view === 'shop-analysis') return 'shop';
    if (view === 'keyword-analysis' || view === 'trend-analysis') return 'keyword';
    return 'listing';
  }

  async function refreshStatus() {
    const res = await fetch('/api/etsy/status', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as EtsySuiteWorkspaceData;
      setWorkspace(data);
    }
  }

  async function handleSyncShop() {
    setSyncing(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/etsy/sync-shop', { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatusMessage({ tone: 'error', text: data.error || 'Sync failed' });
      } else {
        await refreshStatus();
        setStatusMessage({ tone: 'success', text: c.banners.connectedToast });
      }
    } catch {
      setStatusMessage({ tone: 'error', text: 'Network error while syncing shop.' });
    } finally {
      setSyncing(false);
    }
  }

  async function handleDisconnect() {
    setStatusMessage(null);
    try {
      const res = await fetch('/api/etsy/disconnect', { method: 'DELETE' });
      if (res.ok) {
        await refreshStatus();
      }
    } catch {
      setStatusMessage({ tone: 'error', text: 'Could not disconnect shop.' });
    }
  }

  async function runKeywordSearch(
    overrideQuery?: string,
    targetView: EtsyViewKey = 'keyword-analysis'
  ) {
    const q = (overrideQuery ?? searchQuery).trim();
    if (!q) return;
    setSearchQuery(q);
    setActiveView(targetView);
    setSearching(true);
    setSearchError(null);
    setCurrentPage(1);

    try {
      const params = new URLSearchParams({
        q,
        type: 'all',
        product_type: productType,
        sort: sortBy,
      });
      if (minPrice.trim()) params.set('min_price', minPrice.trim());
      if (maxPrice.trim()) params.set('max_price', maxPrice.trim());

      const res = await fetch(`/api/etsy/search?${params.toString()}`, { cache: 'no-store' });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        listings?: EtsySearchListing[];
      };

      if (!res.ok) {
        setSearchError(
          data.error === 'ETSY_API_KEY_MISSING'
            ? c.banners.etsyApi
            : data.error || data.message || 'Search failed'
        );
        setSearchListings([]);
      } else {
        setSearchListings(data.listings || []);
      }
    } catch {
      setSearchError('Network error during Etsy search.');
    } finally {
      setSearching(false);
    }
  }

  async function runShopLookup(overrideShop?: string) {
    const q = (overrideShop ?? shopLookupQuery).trim();
    if (!q) return;
    setShopLookupQuery(q);
    setActiveView('shop-analysis');
    setShopSearching(true);
    setShopError(null);

    try {
      const res = await fetch(`/api/etsy/search?q=${encodeURIComponent(q)}&type=shop`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as {
        error?: string;
        shop?: EtsySearchShop | null;
        listings?: EtsySearchListing[];
      };
      if (!res.ok) {
        setShopError(data.error === 'ETSY_API_KEY_MISSING' ? c.banners.etsyApi : data.error || 'Failed');
        setShopResult(null);
        setShopListings([]);
      } else {
        setShopResult(data.shop || null);
        setShopListings(data.listings || []);
      }
    } catch {
      setShopError('Network error inspecting shop.');
    } finally {
      setShopSearching(false);
    }
  }

  async function runListingLookup(idOrUrl: string) {
    const clean = idOrUrl.trim();
    if (!clean) return;
    setListingLookupInput(clean);
    setActiveView('listing-analysis');
    setListingLoading(true);
    setListingError(null);

    try {
      const res = await fetch(`/api/etsy/search?q=${encodeURIComponent(clean)}&type=all`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as {
        error?: string;
        listings?: EtsySearchListing[];
      };
      if (!res.ok) {
        setListingError(
          data.error === 'ETSY_API_KEY_MISSING' ? c.banners.etsyApi : data.error || 'Lookup failed'
        );
      } else if (data.listings && data.listings.length > 0) {
        setSelectedListing(data.listings[0]);
      } else {
        setListingError(c.research.noResultsTitle);
      }
    } catch {
      setListingError('Network error loading listing.');
    } finally {
      setListingLoading(false);
    }
  }

  function openListingDetail(item: EtsySearchListing) {
    setSelectedListing(item);
    setListingLookupInput(String(item.listing_id));
    setListingError(null);
    setActiveView('listing-analysis');
  }

  async function toggleFavorite(
    itemType: 'keyword' | 'listing' | 'shop',
    itemKey: string,
    title: string,
    metadata: Record<string, unknown> = {}
  ) {
    const composite = `${itemType}:${itemKey}`;
    if (favoriteKeySet.has(composite)) {
      const res = await fetch(
        `/api/etsy/favorites?item_type=${encodeURIComponent(itemType)}&item_key=${encodeURIComponent(itemKey)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        setWorkspace((prev) => ({
          ...prev,
          favorites: prev.favorites.filter(
            (f) => !(f.item_type === itemType && f.item_key === itemKey)
          ),
        }));
      }
      return;
    }

    const res = await fetch('/api/etsy/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        item_type: itemType,
        item_key: itemKey,
        title,
        metadata_json: metadata,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { favorite?: EtsyFavoriteItem };
      if (json.favorite) {
        setWorkspace((prev) => ({
          ...prev,
          favorites: [json.favorite!, ...prev.favorites],
        }));
      }
    }
  }

  async function removeFavoriteById(id: string) {
    const res = await fetch(`/api/etsy/favorites?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setWorkspace((prev) => ({
        ...prev,
        favorites: prev.favorites.filter((f) => f.id !== id),
      }));
    }
  }

  async function runAiStudio(
    mode: AiModeKey,
    targetView?: EtsyViewKey,
    overrides?: Partial<{
      prompt: string;
      title: string;
      tags: string[];
      description: string;
      shopName: string;
      shopTitle: string;
    }>
  ) {
    if (targetView) setActiveView(targetView);
    if (overrides?.prompt !== undefined) setAiPrompt(overrides.prompt);
    if (overrides?.title !== undefined) setAiTitle(overrides.title);
    if (overrides?.tags !== undefined) setAiTagsText(overrides.tags.join(', '));
    if (overrides?.description !== undefined) setAiDescription(overrides.description);
    if (overrides?.shopName !== undefined) setAiShopName(overrides.shopName);
    if (overrides?.shopTitle !== undefined) setAiShopTitle(overrides.shopTitle);

    const tagsArray = (overrides?.tags ?? aiTagsText.split(','))
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 13);

    setAiLoading(true);
    setAiError(null);

    try {
      const res = await fetch('/api/etsy/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          locale,
          prompt: overrides?.prompt ?? aiPrompt,
          title: overrides?.title ?? aiTitle,
          tags: tagsArray,
          description: overrides?.description ?? aiDescription,
          shopName: overrides?.shopName ?? aiShopName,
          shopTitle: overrides?.shopTitle ?? aiShopTitle,
        }),
      });
      const json = (await res.json()) as {
        id?: string;
        studio_type?: AiModeKey;
        prompt?: string;
        result?: Record<string, unknown>;
        created_at?: string;
        error?: string;
      };

      if (!res.ok || !json.result) {
        setAiError(json.error || 'AI generation failed.');
      } else {
        setAiResult(json.result);
        const newEntry: EtsyAiHistoryItem = {
          id: json.id || String(Date.now()),
          studio_type: json.studio_type || mode,
          prompt: json.prompt || mode,
          result_json: json.result,
          created_at: json.created_at || new Date().toISOString(),
        };
        setWorkspace((prev) => ({
          ...prev,
          aiHistory: [newEntry, ...prev.aiHistory].slice(0, 15),
        }));
      }
    } catch {
      setAiError('Network error calling PodsyPro AI.');
    } finally {
      setAiLoading(false);
    }
  }

  function handleCopy(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  }

  async function handleSavePodProvider(e: React.FormEvent) {
    e.preventDefault();
    if (!podApiKey.trim()) return;
    setPodSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/etsy/pod-providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: podProvider,
          api_key: podApiKey.trim(),
          shop_label: podLabel.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        provider?: EtsyPodProviderItem;
        error?: string;
      };
      if (!res.ok || !data.provider) {
        setStatusMessage({ tone: 'error', text: data.error || 'Could not save POD provider' });
      } else {
        setPodApiKey('');
        setPodLabel('');
        setWorkspace((prev) => ({
          ...prev,
          podProviders: [
            data.provider!,
            ...prev.podProviders.filter(
              (p) => p.id !== data.provider!.id && p.provider !== data.provider!.provider
            ),
          ],
        }));
      }
    } catch {
      setStatusMessage({ tone: 'error', text: 'Network error saving POD provider.' });
    } finally {
      setPodSaving(false);
    }
  }

  async function handleTogglePodActive(item: EtsyPodProviderItem) {
    const res = await fetch('/api/etsy/pod-providers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, is_active: !item.is_active }),
    });
    if (res.ok) {
      setWorkspace((prev) => ({
        ...prev,
        podProviders: prev.podProviders.map((p) =>
          p.id === item.id ? { ...p, is_active: !p.is_active } : p
        ),
      }));
    }
  }

  async function handleDeletePodProvider(id: string) {
    const res = await fetch(`/api/etsy/pod-providers?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setWorkspace((prev) => ({
        ...prev,
        podProviders: prev.podProviders.filter((p) => p.id !== id),
      }));
    }
  }

  // Derived pagination for KeywordAnalysis 4-col grid
  const totalPages = Math.max(1, Math.ceil(searchListings.length / ITEMS_PER_PAGE));
  const pagedListings = searchListings.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Market aggregates
  const marketAvgPrice =
    searchListings.length > 0
      ? searchListings.reduce((sum, l) => sum + l.price, 0) / searchListings.length
      : 0;
  const marketAvgViews =
    searchListings.length > 0
      ? Math.round(searchListings.reduce((sum, l) => sum + l.views, 0) / searchListings.length)
      : 0;
  const marketAvgFavs =
    searchListings.length > 0
      ? Math.round(
          searchListings.reduce((sum, l) => sum + l.num_favorers, 0) / searchListings.length
        )
      : 0;

  const isAiStudioView =
    activeView === 'ai-mockup' ||
    activeView === 'ai-idea' ||
    activeView === 'ai-clone' ||
    activeView === 'ai-report';

  const isAcademyView =
    activeView === 'academy-assistant' ||
    activeView === 'academy-courses' ||
    activeView === 'academy-templates' ||
    activeView === 'academy-leaderboard' ||
    activeView === 'academy-community' ||
    activeView === 'academy-partners';

  const currentAiMode = activeAiModeForView(activeView);
  const favFolderItems = workspace.favorites.filter((f) => f.item_type === favFolderTab);
  const assistantProgress = unifiedData?.account.assistantData.initialProgress;
  const assistantDay = assistantProgress
    ? computeNextUncompletedDay(assistantProgress.completedDays)
    : undefined;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-neutral-200">
      <EtsySidebar
        activeView={activeView}
        onSelectView={setActiveView}
        locale={locale}
        homeUrl={homeUrl || academyUrl}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <EtsyHeader
          locale={locale}
          returnRoute={returnRoute}
          isConnected={Boolean(conn)}
          etsyApiConfigured={workspace.etsyApiConfigured}
          favoritesCount={workspace.favorites.length}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onSubmitSearch={(q) => runKeywordSearch(q, 'keyword-analysis')}
          onNavigateView={setActiveView}
        />

        <main className="h-full flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto max-w-7xl space-y-6">
            {/* Global Setup / Status Banners */}
            {!workspace.suiteReady && (
              <div className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                {c.banners.migration}
              </div>
            )}

            {!workspace.etsyApiConfigured && activeView !== 'dashboard' && (
              <div className="rounded-xl border border-neutral-300/80 bg-white px-4 py-3 text-xs font-medium text-neutral-700 dark:border-white/15 dark:bg-[#151518] dark:text-neutral-300">
                {c.banners.etsyApi}
              </div>
            )}

            {statusMessage && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs font-medium ${
                  statusMessage.tone === 'success'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                    : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            {/* 1. DASHBOARD */}
            {activeView === 'dashboard' && (
              <EtsyDashboardView
                locale={locale}
                pipelineDraft={pipelineDraft}
                assistantDay={assistantDay}
                assistantCompletedDays={assistantProgress?.completedDays.length}
                onSelectView={setActiveView}
              />
            )}

            {/* 2. PROFILE & ACCOUNT */}
            {activeView === 'profile' && (
              <div className="space-y-6">
                <div>
                  <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                    <User className="h-6 w-6 text-[#F1641E]" />
                    <span>{c.shop.profileHeading}</span>
                  </h1>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {c.shop.profileSub}
                  </p>
                </div>

                {!conn ? (
                  <div className="rounded-xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="max-w-xl">
                        <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                          {c.shop.connectTitle}
                        </h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                          {c.shop.connectDesc}
                        </p>
                      </div>
                      <a
                        href={`/api/etsy/auth?locale=${locale}&next=${returnRoute}`}
                        className={`inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white transition ${
                          workspace.etsyApiConfigured
                            ? 'bg-[#F1641E] hover:bg-[#D95314]'
                            : 'pointer-events-none bg-neutral-400 dark:bg-neutral-700'
                        }`}
                      >
                        <Store className="h-4 w-4" />
                        <span>{c.shop.connectBtn}</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4 dark:border-white/10">
                      <div className="flex items-center gap-3">
                        {conn.icon_url && (
                          <img
                            src={conn.icon_url}
                            alt={conn.shop_name}
                            className="h-12 w-12 rounded-xl border border-neutral-200 object-cover dark:border-white/10"
                          />
                        )}
                        <div>
                          <div className="font-display text-lg font-bold text-[#212121] dark:text-white">
                            {conn.shop_name}
                          </div>
                          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {conn.etsy_connection_status === 'CONNECTED'
                              ? c.shop.statusConnected
                              : c.shop.statusNeedsReauth}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleSyncShop}
                          disabled={syncing}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white hover:bg-[#D95314]"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                          <span>{syncing ? c.shop.syncingBtn : c.shop.syncBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDisconnect}
                          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-600 hover:border-rose-300 hover:text-rose-600 dark:border-white/10 dark:text-neutral-300"
                        >
                          <Unplug className="h-3.5 w-3.5" />
                          <span>{c.shop.disconnectBtn}</span>
                        </button>
                      </div>
                    </div>

                    <dl className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
                      <div className="rounded-lg bg-[#F5F5F5] p-3.5 dark:bg-white/[0.03]">
                        <dt className="text-neutral-500">{c.shop.shopIdLabel}</dt>
                        <dd className="mt-1 font-mono font-bold text-[#212121] dark:text-white">
                          {conn.etsy_shop_id}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#F5F5F5] p-3.5 dark:bg-white/[0.03]">
                        <dt className="text-neutral-500">{c.shop.etsyUserLabel}</dt>
                        <dd className="mt-1 font-mono font-bold text-[#212121] dark:text-white">
                          {conn.etsy_user_id}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#F5F5F5] p-3.5 dark:bg-white/[0.03]">
                        <dt className="text-neutral-500">{c.shop.currencyLabel}</dt>
                        <dd className="mt-1 font-mono font-bold text-[#212121] dark:text-white">
                          {conn.currency_code} · {fmtDate(conn.last_synced_at)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}

                {unifiedData && (
                  <AccountDashboardClient
                    embedded
                    initialProfile={unifiedData.account.profile}
                    initialStores={unifiedData.account.initialStores}
                    storesTableReady={unifiedData.account.storesTableReady}
                    requests={unifiedData.account.requests}
                    refLink={unifiedData.account.refLink}
                    locale={locale}
                    geoPricing={geoPricing}
                    certificateData={unifiedData.account.certificateData}
                    workspaceLinks={unifiedData.account.workspaceLinks}
                    assistantData={unifiedData.account.assistantData}
                    copy={unifiedData.account.copy}
                  />
                )}
              </div>
            )}

            {/* 3. MY FAVS (Exact MyFavs.tsx Tab Structure) */}
            {activeView === 'my-favs' && (
              <div className="space-y-6">
                <div>
                  <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                    <Heart className="h-6 w-6 text-[#F1641E]" />
                    <span>{c.favs.title}</span>
                  </h1>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {c.favs.subtitle}
                  </p>
                </div>

                <div>
                  <div className="flex space-x-2 border-b border-neutral-200 pb-2 dark:border-white/10">
                    {(
                      [
                        { id: 'keyword', label: c.favs.tabs.keyword },
                        { id: 'listing', label: c.favs.tabs.listing },
                        { id: 'shop', label: c.favs.tabs.shop },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setFavFolderTab(t.id)}
                        className={`rounded-t-md px-4 py-2 text-xs font-semibold transition-colors ${
                          favFolderTab === t.id
                            ? 'bg-white text-[#F1641E] border border-b-0 border-neutral-200 dark:border-white/10 dark:bg-[#151518] dark:text-[#FF9B6B]'
                            : 'text-neutral-500 hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-b-xl rounded-tr-xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
                    {favFolderItems.length === 0 ? (
                      <p className="py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                        {c.favs.empty}
                      </p>
                    ) : (
                      <div className="divide-y divide-neutral-100 dark:divide-white/5">
                        {favFolderItems.map((fav) => (
                          <div
                            key={fav.id}
                            className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                          >
                            <div>
                              <div className="text-xs font-bold text-[#212121] dark:text-white">
                                {fav.title}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-neutral-500">
                                {fav.item_key}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (fav.item_type === 'shop') {
                                    runShopLookup(
                                      String(fav.metadata_json?.shop_name || fav.title)
                                    );
                                  } else if (fav.item_type === 'listing') {
                                    runListingLookup(fav.item_key);
                                  } else {
                                    runKeywordSearch(fav.item_key, 'keyword-analysis');
                                  }
                                }}
                                className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-[#212121] hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                              >
                                {c.favs.researchBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFavoriteById(fav.id)}
                                className="rounded-lg p-1.5 text-neutral-500 hover:text-rose-600"
                                aria-label={c.favs.deleteBtn}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 4. MY SHOP */}
            {activeView === 'my-shop' && (
              <div className="space-y-6">
                {!conn ? (
                  <div className="rounded-xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="max-w-xl">
                        <h2 className="font-display text-xl font-bold text-[#212121] dark:text-white">
                          {c.shop.connectTitle}
                        </h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                          {c.shop.connectDesc}
                        </p>
                      </div>
                      <a
                        href={`/api/etsy/auth?locale=${locale}&next=${returnRoute}`}
                        className={`inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white transition ${
                          workspace.etsyApiConfigured
                            ? 'bg-[#F1641E] hover:bg-[#D95314]'
                            : 'pointer-events-none bg-neutral-400 dark:bg-neutral-700'
                        }`}
                      >
                        <Store className="h-4 w-4" />
                        <span>{c.shop.connectBtn}</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-col justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#151518]">
                      <div className="flex items-center gap-3.5">
                        {conn.icon_url ? (
                          <img
                            src={conn.icon_url}
                            alt={conn.shop_name}
                            className="h-12 w-12 rounded-xl border border-neutral-200 object-cover dark:border-white/10"
                          />
                        ) : (
                          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
                            <Store className="h-5 w-5" />
                          </span>
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                              {conn.shop_name}
                            </h2>
                            <span
                              className={`text-xs font-semibold ${
                                conn.etsy_connection_status === 'CONNECTED'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              ·{' '}
                              {conn.etsy_connection_status === 'CONNECTED'
                                ? c.shop.statusConnected
                                : c.shop.statusNeedsReauth}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                            {c.shop.lastSynced}: {fmtDate(conn.last_synced_at)} · {conn.currency_code}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {conn.shop_url && (
                          <a
                            href={conn.shop_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/10"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Etsy</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={handleSyncShop}
                          disabled={syncing}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-60"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                          <span>{syncing ? c.shop.syncingBtn : c.shop.syncBtn}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                          <span>{c.shop.kpiSales}</span>
                          <ShoppingBag className="h-4 w-4 text-neutral-400" />
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                          {fmtInt(conn.transaction_sold_count)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                          <span>{c.shop.kpiListings}</span>
                          <Store className="h-4 w-4 text-neutral-400" />
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                          {fmtInt(conn.listing_active_count)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                          <span>{c.shop.kpiRevenue}</span>
                          <PieChart className="h-4 w-4 text-[#F1641E]" />
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                          {fmtMoney(Number(conn.total_synced_revenue_usd || 0))}
                        </p>
                      </div>

                      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                          <span>{c.shop.kpiReviews}</span>
                          <Star className="h-4 w-4 text-amber-500" />
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                          {Number(conn.review_average || 0).toFixed(1)}{' '}
                          <span className="text-sm font-medium text-neutral-500">
                            ({fmtInt(conn.review_count)})
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
                  <div className="border-b border-neutral-200 px-5 py-4 dark:border-white/10">
                    <h3 className="font-display text-base font-bold text-[#212121] dark:text-white">
                      {c.shop.ordersTitle}
                    </h3>
                  </div>
                  {workspace.receipts.length === 0 ? (
                    <div className="px-6 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
                      {c.shop.ordersEmpty}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
                            <th className="px-5 py-3">{c.shop.cols.receipt}</th>
                            <th className="px-4 py-3">{c.shop.cols.items}</th>
                            <th className="px-4 py-3">{c.shop.cols.country}</th>
                            <th className="px-4 py-3">{c.shop.cols.status}</th>
                            <th className="px-4 py-3">{c.shop.cols.date}</th>
                            <th className="px-5 py-3 text-right">{c.shop.cols.total}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                          {workspace.receipts.map((rec) => (
                            <tr
                              key={rec.id}
                              className="hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]"
                            >
                              <td className="px-5 py-3.5 font-mono font-semibold text-[#212121] tabular-nums dark:text-white">
                                #{rec.etsy_receipt_id}
                              </td>
                              <td className="px-4 py-3.5 text-neutral-700 dark:text-neutral-300">
                                <span className="line-clamp-1 font-medium">
                                  {rec.items_json[0]?.title || `${rec.items_count}x`}
                                </span>
                                <span className="text-[11px] text-neutral-500">
                                  {rec.items_count}x
                                </span>
                              </td>
                              <td className="px-4 py-3.5 font-mono text-neutral-600 dark:text-neutral-400">
                                {rec.buyer_country_iso || '--'}
                              </td>
                              <td className="px-4 py-3.5 font-medium">
                                <span
                                  className={
                                    rec.is_shipped
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : rec.is_paid
                                        ? 'text-[#F1641E]'
                                        : 'text-neutral-500'
                                  }
                                >
                                  {rec.is_shipped
                                    ? c.shop.shipped
                                    : rec.is_paid
                                      ? c.shop.paid
                                      : c.shop.pending}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-neutral-500 tabular-nums dark:text-neutral-400">
                                {fmtDate(rec.receipt_created_at)}
                              </td>
                              <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#212121] tabular-nums dark:text-white">
                                {rec.grandtotal_amount.toFixed(2)} {rec.currency}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 5. FULFILLMENT (Exact Fulfillment.tsx Layout) */}
            {activeView === 'fulfillment' && (
              <div className="space-y-6">
                <div>
                  <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                    <Package className="h-6 w-6 text-[#F1641E]" />
                    <span>{c.fulfillment.title}</span>
                  </h1>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {c.fulfillment.subtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                  <div className="rounded-xl border border-neutral-200 bg-white p-6 lg:col-span-1 dark:border-white/10 dark:bg-[#151518]">
                    <h3 className="mb-4 flex items-center gap-2 border-b border-neutral-200 pb-2 font-display text-base font-bold text-[#212121] dark:border-white/10 dark:text-white">
                      <Settings className="h-4 w-4 text-[#F1641E]" />
                      <span>{c.fulfillment.providersTitle}</span>
                    </h3>

                    <form onSubmit={handleSavePodProvider} className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          {c.fulfillment.providerLabel}
                        </label>
                        <select
                          value={podProvider}
                          onChange={(e) =>
                            setPodProvider(
                              e.target.value as 'printify' | 'printful' | 'gelato' | 'custom'
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs font-semibold text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                        >
                          <option value="printify">Printify</option>
                          <option value="printful">Printful</option>
                          <option value="gelato">Gelato</option>
                          <option value="custom">Custom POD Partner</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          {c.fulfillment.shopLabel}
                        </label>
                        <input
                          type="text"
                          value={podLabel}
                          onChange={(e) => setPodLabel(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          {c.fulfillment.apiKeyLabel}
                        </label>
                        <input
                          type="password"
                          required
                          value={podApiKey}
                          onChange={(e) => setPodApiKey(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 font-mono text-xs text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={podSaving || !podApiKey.trim()}
                        className="w-full rounded-full bg-[#F1641E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                      >
                        {podSaving ? c.fulfillment.savingBtn : c.fulfillment.saveBtn}
                      </button>
                    </form>

                    <div className="mt-6 space-y-2.5">
                      {workspace.podProviders.length === 0 ? (
                        <p className="text-xs text-neutral-500">{c.fulfillment.noProviders}</p>
                      ) : (
                        workspace.podProviders.map((prov) => (
                          <div
                            key={prov.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]"
                          >
                            <div>
                              <div className="text-xs font-bold text-[#212121] uppercase dark:text-white">
                                {prov.provider}
                                {prov.shop_label ? ` · ${prov.shop_label}` : ''}
                              </div>
                              <div className="font-mono text-[11px] text-neutral-500">
                                {prov.api_key_masked}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleTogglePodActive(prov)}
                                className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                                  prov.is_active
                                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-neutral-200 text-neutral-700 dark:bg-white/10 dark:text-neutral-300'
                                }`}
                              >
                                {prov.is_active ? c.fulfillment.active : c.fulfillment.paused}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePodProvider(prov.id)}
                                aria-label={c.fulfillment.remove}
                                className="rounded-md p-1 text-neutral-500 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-neutral-200 bg-white p-6 lg:col-span-2 dark:border-white/10 dark:bg-[#151518]">
                    <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                      {c.fulfillment.queueTitle}
                    </h2>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {c.fulfillment.queueDesc}
                    </p>

                    {workspace.receipts.length === 0 ? (
                      <div className="mt-8 rounded-xl border border-dashed border-neutral-200 p-10 text-center text-xs text-neutral-500 dark:border-white/10">
                        {c.fulfillment.queueEmpty}
                      </div>
                    ) : (
                      <div className="mt-4 divide-y divide-neutral-100 dark:divide-white/5">
                        {workspace.receipts.map((rec) => (
                          <div
                            key={rec.id}
                            className="flex items-center justify-between gap-4 py-3 text-xs"
                          >
                            <div>
                              <div className="font-semibold text-[#212121] dark:text-white">
                                <span className="font-mono">#{rec.etsy_receipt_id}</span> ·{' '}
                                {rec.items_json[0]?.title || `${rec.items_count}x`}
                              </div>
                              <div className="mt-0.5 text-[11px] text-neutral-500">
                                {rec.buyer_country_iso || '--'} · {fmtDate(rec.receipt_created_at)}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 font-semibold ${
                                rec.is_shipped
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-[#F1641E]'
                              }`}
                            >
                              {rec.is_shipped ? c.shop.shipped : c.shop.paid}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 6. TAG & KEYWORD ANALYSIS / TREND / COMPETITOR / MARKET (Exact KeywordAnalysis 4-Col Card Grid) */}
            {(activeView === 'keyword-analysis' ||
              activeView === 'trend-analysis' ||
              activeView === 'competitor-analysis' ||
              activeView === 'market-analysis') && (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                      {activeView === 'trend-analysis' ? (
                        <TrendingUp className="h-6 w-6 text-[#F1641E]" />
                      ) : activeView === 'competitor-analysis' ? (
                        <Target className="h-6 w-6 text-[#F1641E]" />
                      ) : activeView === 'market-analysis' ? (
                        <PieChart className="h-6 w-6 text-[#F1641E]" />
                      ) : (
                        <Key className="h-6 w-6 text-[#F1641E]" />
                      )}
                      <span>
                        {activeView === 'trend-analysis'
                          ? c.research.trendTitle
                          : activeView === 'competitor-analysis'
                            ? c.research.competitorTitle
                            : activeView === 'market-analysis'
                              ? c.research.marketTitle
                              : c.research.tagTitle}
                      </span>
                    </h1>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {activeView === 'trend-analysis'
                        ? c.research.trendSub
                        : activeView === 'competitor-analysis'
                          ? c.research.competitorSub
                          : activeView === 'market-analysis'
                            ? c.research.marketSub
                            : c.research.tagSub}
                    </p>
                  </div>

                  {searchQuery.trim() && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => useNicheInPipeline({ niche: searchQuery.trim() })}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#D95314]"
                      >
                        <span>{uc.pipeline.setNicheBtn}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAiStudio(
                            activeView === 'market-analysis' ? 'report' : 'keyword',
                            activeView === 'market-analysis' ? 'ai-report' : 'ai-mockup',
                            { prompt: searchQuery.trim() }
                          )
                        }
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#212121] px-4 py-2 text-xs font-bold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-[#111113]"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
                        <span>
                          {activeView === 'market-analysis'
                            ? c.research.aiMarketBtn
                            : c.research.aiKeywordBtn}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Search & Filters Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runKeywordSearch(searchQuery, activeView);
                  }}
                  className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]"
                >
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={c.research.searchPlaceholder}
                      className="flex-1 rounded-full border border-neutral-200 bg-[#F5F5F5] px-4 py-2.5 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={searching || !searchQuery.trim()}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F1641E] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>{searching ? c.research.analyzingBtn : c.research.analyzeBtn}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={productType}
                      onChange={(e) =>
                        setProductType(e.target.value as 'all' | 'digital' | 'physical')
                      }
                      className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    >
                      <option value="all">{c.research.productAll}</option>
                      <option value="digital">{c.research.productDigital}</option>
                      <option value="physical">{c.research.productPhysical}</option>
                    </select>

                    <input
                      type="number"
                      min="0"
                      placeholder={c.research.minPrice}
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      className="w-24 rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 py-1.5 font-mono text-xs text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    />

                    <input
                      type="number"
                      min="0"
                      placeholder={c.research.maxPrice}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="w-24 rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 py-1.5 font-mono text-xs text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    />

                    <select
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(
                          e.target.value as
                            | 'relevant'
                            | 'views'
                            | 'favorites'
                            | 'price_asc'
                            | 'price_desc'
                        )
                      }
                      className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    >
                      <option value="relevant">{c.research.sortRelevant}</option>
                      <option value="views">{c.research.sortViews}</option>
                      <option value="favorites">{c.research.sortFavorites}</option>
                      <option value="price_asc">{c.research.sortPriceAsc}</option>
                      <option value="price_desc">{c.research.sortPriceDesc}</option>
                    </select>
                  </div>
                </form>

                {/* Trend Analysis Presets */}
                {activeView === 'trend-analysis' && (
                  <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                    <div className="mb-2.5 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                      {c.research.trendingPresetsLabel}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {TREND_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => runKeywordSearch(preset, 'trend-analysis')}
                          className="rounded-full border border-neutral-200 bg-[#F5F5F5] px-3.5 py-1.5 text-xs font-medium text-[#212121] transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Market Analysis Aggregate KPI Strip */}
                {activeView === 'market-analysis' && searchListings.length > 0 && (
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                      <div className="text-xs text-neutral-500">{c.research.marketSampleSize}</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                        {fmtInt(searchListings.length)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                      <div className="text-xs text-neutral-500">{c.research.marketAvgPrice}</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[#F1641E] tabular-nums">
                        ${marketAvgPrice.toFixed(2)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                      <div className="text-xs text-neutral-500">{c.research.marketAvgViews}</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                        {fmtInt(marketAvgViews)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                      <div className="text-xs text-neutral-500">{c.research.marketAvgFavs}</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                        {fmtInt(marketAvgFavs)}
                      </div>
                    </div>
                  </div>
                )}

                {searchError && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                    {searchError}
                  </div>
                )}

                {/* 4-Column app.podsy.pro Listings Grid */}
                {pagedListings.length === 0 ? (
                  <div className="flex items-center justify-center p-8">
                    <div className="max-w-md rounded-xl border border-neutral-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151518]">
                      <p className="mb-2 text-sm font-bold text-[#212121] dark:text-white">
                        {c.research.noResultsTitle}
                      </p>
                      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                        {c.research.noResultsDesc}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                      {pagedListings.map((item) => {
                        const isFollowed = favoriteKeySet.has(`listing:${item.listing_id}`);
                        const isDigital = item.listing_type === 'download' || item.listing_type === 'digital';
                        return (
                          <div
                            key={item.listing_id}
                            className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:border-[#F1641E] dark:border-white/10 dark:bg-[#151518]"
                          >
                            <button
                              type="button"
                              onClick={() => openListingDetail(item)}
                              className="relative aspect-square w-full overflow-hidden bg-neutral-100 dark:bg-white/[0.04]"
                            >
                              {item.image_url ? (
                                <img
                                  src={item.image_url}
                                  alt={item.title}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-xs font-bold text-neutral-400 uppercase">
                                  {c.research.noImage}
                                </div>
                              )}
                            </button>

                            <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                              <div className="space-y-2">
                                <button
                                  type="button"
                                  onClick={() => openListingDetail(item)}
                                  className="block text-left hover:underline"
                                >
                                  <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-tight text-[#212121] dark:text-neutral-100">
                                    {item.title}
                                  </h3>
                                </button>

                                {item.shop_name && (
                                  <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                    <button
                                      type="button"
                                      onClick={() => runShopLookup(item.shop_name!)}
                                      className="truncate font-medium hover:text-[#F1641E]"
                                    >
                                      {c.research.byShop} {item.shop_name}
                                    </button>
                                  </div>
                                )}

                                <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 tabular-nums dark:text-neutral-400">
                                  <span>
                                    {c.research.views}:{' '}
                                    <span className="text-[#212121] dark:text-neutral-200">
                                      {fmtInt(item.views)}
                                    </span>
                                  </span>
                                  <span>·</span>
                                  <span>
                                    {c.research.favs}:{' '}
                                    <span className="text-[#212121] dark:text-neutral-200">
                                      {fmtInt(item.num_favorers)}
                                    </span>
                                  </span>
                                </div>

                                {isDigital && (
                                  <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                                    <Download className="h-3.5 w-3.5 text-neutral-400" />
                                    <span>{c.research.digitalLabel}</span>
                                  </div>
                                )}

                                <div className="pt-1 font-mono text-base font-bold text-[#F1641E] tabular-nums">
                                  {item.currency_code} {item.price.toFixed(2)}
                                </div>
                              </div>

                              <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-100 pt-3 dark:border-white/10">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleFavorite('listing', String(item.listing_id), item.title, {
                                      price: item.price,
                                      currency: item.currency_code,
                                      url: item.url,
                                    })
                                  }
                                  className={`flex-1 rounded-full border py-1.5 text-xs font-bold transition ${
                                    isFollowed
                                      ? 'border-[#F1641E] bg-[#F1641E] text-white'
                                      : 'border-neutral-300 text-neutral-700 hover:border-[#212121] hover:text-[#212121] dark:border-white/15 dark:text-neutral-300 dark:hover:border-white dark:hover:text-white'
                                  }`}
                                >
                                  {isFollowed ? `✓ ${c.research.following}` : c.research.followAdd}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openListingDetail(item)}
                                  className="rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-100 hover:text-[#212121] dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/10"
                                >
                                  {c.research.moreBtn} &rsaquo;
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {totalPages > 1 && (
                      <div className="flex items-center justify-center gap-2 pt-2 font-mono">
                        <button
                          type="button"
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-bold text-neutral-700 uppercase disabled:opacity-40 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-300"
                        >
                          {c.research.prev}
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <button
                            key={page}
                            type="button"
                            onClick={() => setCurrentPage(page)}
                            className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-bold transition ${
                              currentPage === page
                                ? 'border-[#F1641E] bg-[#F1641E] text-white'
                                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-300'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={currentPage === totalPages}
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-bold text-neutral-700 uppercase disabled:opacity-40 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-300"
                        >
                          {c.research.next}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 7. LISTING ANALYSIS & EMBEDDED PROFIT CALCULATOR */}
            {activeView === 'listing-analysis' && (
              <div className="space-y-6">
                <div>
                  <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                    <List className="h-6 w-6 text-[#F1641E]" />
                    <span>{c.research.listingTitle}</span>
                  </h1>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {c.research.listingSub}
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runListingLookup(listingLookupInput);
                  }}
                  className="flex flex-col gap-2.5 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row dark:border-white/10 dark:bg-[#151518]"
                >
                  <input
                    type="text"
                    value={listingLookupInput}
                    onChange={(e) => setListingLookupInput(e.target.value)}
                    placeholder={c.research.listingPlaceholder}
                    className="flex-1 rounded-full border border-neutral-200 bg-[#F5F5F5] px-4 py-2.5 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={listingLoading || !listingLookupInput.trim()}
                    className="rounded-full bg-[#F1641E] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                  >
                    {listingLoading ? c.research.analyzingBtn : c.research.analyzeBtn}
                  </button>
                </form>

                {listingError && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                    {listingError}
                  </div>
                )}

                {selectedListing && (
                  <div className="grid grid-cols-1 gap-6 rounded-xl border border-neutral-200 bg-white p-6 lg:grid-cols-12 dark:border-white/10 dark:bg-[#151518]">
                    <div className="lg:col-span-4">
                      {selectedListing.image_url ? (
                        <img
                          src={selectedListing.image_url}
                          alt={selectedListing.title}
                          className="aspect-square w-full rounded-xl border border-neutral-200 object-cover dark:border-white/10"
                        />
                      ) : (
                        <div className="flex aspect-square items-center justify-center rounded-xl bg-neutral-100 text-xs text-neutral-400 dark:bg-white/[0.04]">
                          {c.research.noImage}
                        </div>
                      )}
                    </div>

                    <div className="space-y-4 lg:col-span-8">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                            {selectedListing.title}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                            {selectedListing.shop_name && (
                              <button
                                type="button"
                                onClick={() => runShopLookup(selectedListing.shop_name!)}
                                className="font-semibold text-[#212121] hover:text-[#F1641E] dark:text-neutral-200"
                              >
                                {selectedListing.shop_name}
                              </button>
                            )}
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Eye className="h-3.5 w-3.5" />
                              {fmtInt(selectedListing.views)} {c.research.views}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Heart className="h-3.5 w-3.5" />
                              {fmtInt(selectedListing.num_favorers)} {c.research.favs}
                            </span>
                          </div>
                        </div>

                        <div className="font-mono text-2xl font-bold text-[#F1641E] tabular-nums">
                          {selectedListing.currency_code} {selectedListing.price.toFixed(2)}
                        </div>
                      </div>

                      {selectedListing.tags.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-neutral-500 uppercase">
                              Tags ({selectedListing.tags.length})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy('selectedTags', selectedListing.tags.join(', '))
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F1641E]"
                            >
                              {copiedKey === 'selectedTags' ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {copiedKey === 'selectedTags' ? c.ai.copied : c.ai.copy}
                              </span>
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedListing.tags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => toggleFavorite('keyword', tag.toLowerCase(), tag)}
                                className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 py-1 text-[11px] font-medium text-[#212121] hover:border-[#F1641E] dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            useNicheInPipeline({
                              niche: selectedListing.title,
                              title: selectedListing.title,
                              tags: selectedListing.tags,
                              description: selectedListing.description.slice(0, 3000),
                              priceUsd: selectedListing.price,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white hover:bg-[#D95314]"
                        >
                          <span>{uc.pipeline.setNicheBtn}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runAiStudio('clone', 'ai-clone', {
                              title: selectedListing.title,
                              tags: selectedListing.tags,
                              description: selectedListing.description.slice(0, 3000),
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#212121] px-4 py-2 text-xs font-bold text-white dark:bg-white dark:text-[#111113]"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
                          <span>{c.research.cloneAi}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMockupSubTab('ai');
                            runAiStudio('listing', 'ai-mockup', {
                              title: selectedListing.title,
                              tags: selectedListing.tags,
                              description: selectedListing.description.slice(0, 3000),
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200"
                        >
                          <span>{c.research.auditListingAi}</span>
                        </button>
                        <a
                          href={selectedListing.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>{c.research.openEtsy}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                <EtsyProfitCalculator
                  locale={locale}
                  initialPriceUsd={selectedListing?.price}
                  initialLabel={selectedListing?.title.slice(0, 60)}
                />
              </div>
            )}

            {/* 8. SHOP ANALYSIS */}
            {activeView === 'shop-analysis' && (
              <div className="space-y-6">
                <div>
                  <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                    <Store className="h-6 w-6 text-[#F1641E]" />
                    <span>{c.research.shopTitle}</span>
                  </h1>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {c.research.shopSub}
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runShopLookup();
                  }}
                  className="flex flex-col gap-2.5 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row dark:border-white/10 dark:bg-[#151518]"
                >
                  <input
                    type="text"
                    value={shopLookupQuery}
                    onChange={(e) => setShopLookupQuery(e.target.value)}
                    placeholder={c.research.shopPlaceholder}
                    className="flex-1 rounded-full border border-neutral-200 bg-[#F5F5F5] px-4 py-2.5 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={shopSearching || !shopLookupQuery.trim()}
                    className="rounded-full bg-[#F1641E] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                  >
                    {shopSearching ? c.research.analyzingBtn : c.research.analyzeBtn}
                  </button>
                </form>

                {shopError && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                    {shopError}
                  </div>
                )}

                {shopResult && (
                  <div className="space-y-5">
                    <div className="flex flex-col justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#151518]">
                      <div className="flex items-center gap-3.5">
                        {shopResult.icon_url && (
                          <img
                            src={shopResult.icon_url}
                            alt={shopResult.shop_name}
                            className="h-14 w-14 rounded-xl border border-neutral-200 object-cover dark:border-white/10"
                          />
                        )}
                        <div>
                          <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                            {shopResult.shop_name}
                          </h2>
                          <p className="mt-0.5 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                            {fmtInt(shopResult.transaction_sold_count)} {c.research.shopSales} ·{' '}
                            {fmtInt(shopResult.listing_active_count)} {c.research.shopListings} ·{' '}
                            {shopResult.review_average.toFixed(1)}★ (
                            {fmtInt(shopResult.review_count)})
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            toggleFavorite(
                              'shop',
                              String(shopResult.shop_id),
                              shopResult.shop_name,
                              {
                                shop_name: shopResult.shop_name,
                                sales: shopResult.transaction_sold_count,
                              }
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:border-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>
                            {favoriteKeySet.has(`shop:${shopResult.shop_id}`)
                              ? c.research.following
                              : c.research.followShop}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runAiStudio('shop', 'ai-report', {
                              shopName: shopResult.shop_name,
                              shopTitle: shopResult.title || '',
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#212121] px-4 py-2 text-xs font-bold text-white dark:bg-white dark:text-[#111113]"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
                          <span>{c.research.auditShopAi}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                      {shopListings.map((item) => (
                        <div
                          key={item.listing_id}
                          className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]"
                        >
                          <button
                            type="button"
                            onClick={() => openListingDetail(item)}
                            className="aspect-square w-full overflow-hidden bg-neutral-100 dark:bg-white/[0.04]"
                          >
                            {item.image_url ? (
                              <img
                                src={item.image_url}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                                {c.research.noImage}
                              </div>
                            )}
                          </button>
                          <div className="flex flex-1 flex-col justify-between gap-2 p-4">
                            <h3 className="line-clamp-2 text-xs font-bold text-[#212121] dark:text-white">
                              {item.title}
                            </h3>
                            <div className="flex items-center justify-between pt-2">
                              <span className="font-mono text-sm font-bold text-[#F1641E] tabular-nums">
                                {item.currency_code} {item.price.toFixed(2)}
                              </span>
                              <button
                                type="button"
                                onClick={() => openListingDetail(item)}
                                className="text-xs font-semibold text-neutral-600 hover:text-[#F1641E] dark:text-neutral-300"
                              >
                                {c.research.moreBtn} &rsaquo;
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 9. DESIGN TOOLS STUDIO (28+ Built-in Tools) */}
            {activeView === 'tools-studio' && unifiedData && (
              <EtsyToolsStudioView
                locale={locale}
                tools={unifiedData.toolsData.tools}
                toolsCopy={unifiedData.toolsData.copy}
                activeNiche={pipelineDraft.niche}
                selectedToolSlug={pipelineDraft.selectedToolSlug}
                onSelectToolSlug={(slug) => updatePipelineDraft({ selectedToolSlug: slug })}
                onNavigateView={setActiveView}
                onSendArtworkToMockup={(dataUrl) => {
                  updatePipelineDraft({ designImageDataUrl: dataUrl });
                  setMockupSubTab('composer');
                  setStatusMessage({ tone: 'success', text: uc.toolsStudio.capturedToast });
                  setActiveView('ai-mockup');
                }}
              />
            )}

            {/* 10. LISTING SEO & ETSY AUTO-PUBLISH (Steps 4-5) */}
            {activeView === 'ai-listing' && (
              <EtsyListingPublishView
                locale={locale}
                returnRoute={returnRoute}
                isConnected={Boolean(conn)}
                etsyApiConfigured={workspace.etsyApiConfigured}
                draft={pipelineDraft}
                onUpdateDraft={updatePipelineDraft}
                onNavigateView={setActiveView}
              />
            )}

            {/* 11. PODSY AI STUDIO + MOCK-UP COMPOSER */}
            {isAiStudioView && (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                      {activeView === 'ai-mockup' ? (
                        <ImageIcon className="h-6 w-6 text-[#F1641E]" />
                      ) : (
                        <Sparkles className="h-6 w-6 text-[#F1641E]" />
                      )}
                      <span>{c.ai.modes[currentAiMode].title}</span>
                    </h1>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {c.ai.modes[currentAiMode].sub}
                    </p>
                  </div>

                  {activeView === 'ai-mockup' && (
                    <div className="inline-flex rounded-full border border-neutral-200 bg-white p-1 dark:border-white/10 dark:bg-[#151518]">
                      <button
                        type="button"
                        onClick={() => setMockupSubTab('composer')}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                          mockupSubTab === 'composer'
                            ? 'bg-[#F1641E] text-white'
                            : 'text-neutral-600 hover:text-[#212121] dark:text-neutral-300 dark:hover:text-white'
                        }`}
                      >
                        {uc.mockupStudio.tabComposer}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMockupSubTab('ai')}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                          mockupSubTab === 'ai'
                            ? 'bg-[#F1641E] text-white'
                            : 'text-neutral-600 hover:text-[#212121] dark:text-neutral-300 dark:hover:text-white'
                        }`}
                      >
                        {uc.mockupStudio.tabAiStudio}
                      </button>
                    </div>
                  )}
                </div>

                {activeView === 'ai-mockup' && mockupSubTab === 'composer' ? (
                  <EtsyMockupComposer
                    locale={locale}
                    niche={pipelineDraft.niche}
                    designImageDataUrl={pipelineDraft.designImageDataUrl}
                    savedMockupDataUrl={pipelineDraft.mockupImageDataUrl}
                    onUpdateDesignImage={(dataUrl) =>
                      updatePipelineDraft({ designImageDataUrl: dataUrl })
                    }
                    onSaveMockupAndContinue={(mockupDataUrl) => {
                      updatePipelineDraft({ mockupImageDataUrl: mockupDataUrl });
                      setActiveView('ai-listing');
                    }}
                  />
                ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-5">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        runAiStudio(currentAiMode);
                      }}
                      className="space-y-3 rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]"
                    >
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          {c.ai.promptLabel}
                        </label>
                        <textarea
                          rows={2}
                          value={aiPrompt}
                          onChange={(e) => setAiPrompt(e.target.value)}
                          placeholder={c.ai.promptPlaceholder}
                          className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                        />
                      </div>

                      {(currentAiMode === 'listing' || currentAiMode === 'clone') && (
                        <>
                          <div>
                            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                              {c.ai.titleLabel}
                            </label>
                            <input
                              type="text"
                              value={aiTitle}
                              onChange={(e) => setAiTitle(e.target.value)}
                              placeholder={c.ai.titlePlaceholder}
                              className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                              {c.ai.tagsLabel}
                            </label>
                            <input
                              type="text"
                              value={aiTagsText}
                              onChange={(e) => setAiTagsText(e.target.value)}
                              placeholder={c.ai.tagsPlaceholder}
                              className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                            />
                          </div>
                        </>
                      )}

                      {currentAiMode === 'shop' && (
                        <>
                          <div>
                            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                              {c.ai.shopNameLabel}
                            </label>
                            <input
                              type="text"
                              value={aiShopName}
                              onChange={(e) => setAiShopName(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                              {c.ai.shopTitleLabel}
                            </label>
                            <input
                              type="text"
                              value={aiShopTitle}
                              onChange={(e) => setAiShopTitle(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                            />
                          </div>
                        </>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          {c.ai.descLabel}
                        </label>
                        <textarea
                          rows={4}
                          value={aiDescription}
                          onChange={(e) => setAiDescription(e.target.value)}
                          placeholder={c.ai.descPlaceholder}
                          className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                        />
                      </div>

                      {aiError && (
                        <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                          {aiError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={aiLoading}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F1641E] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-60"
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>{aiLoading ? c.ai.generatingBtn : c.ai.generateBtn}</span>
                      </button>
                    </form>

                    <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
                      <h3 className="text-xs font-semibold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
                        {c.ai.historyTitle}
                      </h3>
                      {workspace.aiHistory.length === 0 ? (
                        <p className="mt-3 text-xs text-neutral-500">{c.ai.historyEmpty}</p>
                      ) : (
                        <div className="mt-3 space-y-1.5">
                          {workspace.aiHistory.map((h) => (
                            <button
                              key={h.id}
                              type="button"
                              onClick={() => setAiResult(h.result_json)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition hover:bg-[#F5F5F5] dark:hover:bg-white/[0.04]"
                            >
                              <span className="truncate font-medium text-[#212121] dark:text-white">
                                {h.prompt}
                              </span>
                              <span className="shrink-0 font-mono text-[10px] font-semibold text-[#F1641E] uppercase">
                                {h.studio_type}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-neutral-200 bg-white p-6 lg:col-span-7 dark:border-white/10 dark:bg-[#151518]">
                    {!aiResult ? (
                      <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-xs text-neutral-500 dark:text-neutral-400">
                        <Sparkles className="mb-3 h-8 w-8 text-neutral-300 dark:text-neutral-600" />
                        <p>{c.ai.promptPlaceholder}</p>
                      </div>
                    ) : (
                      <EtsyAiResultView
                        result={aiResult}
                        locale={locale}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                    )}
                  </div>
                </div>
                )}
              </div>
            )}

            {/* 12. ACADEMY, ASSISTANT, TEMPLATES, LEADERBOARD, COMMUNITY & PARTNERS */}
            {isAcademyView && unifiedData && (
              <EtsyAcademySections
                activeView={activeView}
                locale={locale}
                unifiedData={unifiedData}
                onNavigateView={setActiveView}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
