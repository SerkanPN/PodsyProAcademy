'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  Key,
  List,
  Package,
  PieChart,
  RefreshCw,
  RotateCcw,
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
import { isDigitalListingType } from '@/lib/etsy/normalize';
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
import { EtsyListingDetailView } from '@/components/etsy/EtsyListingDetailView';
import { EtsyHistoryPanel } from '@/components/etsy/EtsyHistoryPanel';
import { EtsyMyDesignsPanel } from '@/components/etsy/EtsyMyDesignsPanel';
import { AccountDashboardClient } from '@/components/AccountDashboardClient';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import {
  EtsyDailySnapshotsCard,
  EtsyShopIntelPanels,
} from '@/components/etsy/EtsyShopIntelPanels';
import { EtsyWinnerRadarView } from '@/components/etsy/EtsyWinnerRadarView';
import { EtsyExtensionView } from '@/components/etsy/EtsyExtensionView';
import type { UserDesignItem } from '@/lib/etsy/designs';
import type {
  AiModeKey,
  EtsyHistoryEntry,
  EtsySearchListing,
  EtsySearchShop,
  EtsyShopDailySnapshotItem,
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
  initialCloneListingId?: number | null;
  initialNiche?: string | null;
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
  initialCloneListingId = null,
  initialNiche = null,
}: EtsySuiteClientProps) {
  const [uiLocale, setUiLocale] = useState<EtsyCopyLocale>(locale);
  useEffect(() => {
    setUiLocale(locale);
  }, [locale]);

  const c = ETSY_COPY[uiLocale];
  const uc = UNIFIED_COPY[uiLocale];
  const intlLocale = getIntlLocale(uiLocale);

  const [workspace, setWorkspace] = useState<EtsySuiteWorkspaceData>(initialWorkspace);
  const [activeView, setActiveViewState] = useState<EtsyViewKey>(initialView);
  const [viewHistory, setViewHistory] = useState<EtsyViewKey[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mockupSubTab, setMockupSubTab] = useState<'composer' | 'ai'>('composer');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (activeView === 'dashboard') {
        url.searchParams.delete('view');
      } else {
        url.searchParams.set('view', activeView);
      }
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextUrl !== currentUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    } catch {
      // Ignore History API restrictions
    }
  }, [activeView]);

  function setActiveView(next: EtsyViewKey) {
    setActiveViewState((curr) => {
      if (curr !== next) {
        setViewHistory((prev) => [...prev.slice(-15), curr]);
      }
      return next;
    });
  }

  function handleGoBack() {
    setViewHistory((prev) => {
      if (prev.length === 0) {
        setActiveViewState('dashboard');
        return prev;
      }
      const nextStack = [...prev];
      const previous = nextStack.pop()!;
      setActiveViewState(previous);
      return nextStack;
    });
  }
  const [pipelineDraft, setPipelineDraft] = useState<PipelineDraft>({
    designId: null,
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
  const [savingDesign, setSavingDesign] = useState(false);
  const [designsRefreshKey, setDesignsRefreshKey] = useState(0);

  function updatePipelineDraft(patch: Partial<PipelineDraft>) {
    setPipelineDraft((prev) => ({ ...prev, ...patch }));
  }

  async function savePipelineDesign(
    override?: Partial<PipelineDraft>,
    source: 'studio' | 'mockup' | 'ai' | 'publish' | 'manual' = 'manual',
    silent = false
  ) {
    const merged: PipelineDraft = { ...pipelineDraft, ...(override || {}) };
    setSavingDesign(true);
    try {
      const payload = {
        title:
          merged.title.trim() ||
          merged.niche.trim() ||
          merged.selectedToolSlug ||
          (uiLocale === 'tr'
            ? 'Adsız Tasarım'
            : uiLocale === 'id'
              ? 'Desain Tanpa Judul'
              : 'Untitled Design'),
        niche: merged.niche.trim() || null,
        tool_slug: merged.selectedToolSlug || null,
        source,
        status: merged.publishedListingId ? 'published' : 'draft',
        listing_type: merged.listingType,
        description: merged.description || '',
        tags: merged.tags.filter(Boolean).slice(0, 20),
        price_usd: Number(merged.priceUsd) || 0,
        quantity: Math.max(0, Math.round(Number(merged.quantity) || 99)),
        design_image_url: merged.designImageDataUrl || null,
        mockup_image_url: merged.mockupImageDataUrl || null,
        etsy_listing_id: merged.publishedListingId || null,
        etsy_listing_url: merged.publishedUrl || null,
      };

      const isUpdate = Boolean(merged.designId);
      const url = isUpdate
        ? `/api/etsy/designs/${encodeURIComponent(merged.designId!)}`
        : '/api/etsy/designs';
      const method = isUpdate ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        ready?: boolean;
        design?: UserDesignItem;
        error?: string;
      };

      if (res.ok && json.design) {
        updatePipelineDraft({ designId: json.design.id });
        setDesignsRefreshKey((k) => k + 1);
        if (!silent) {
          setStatusMessage({
            tone: 'success',
            text:
              uiLocale === 'tr'
                ? isUpdate
                  ? 'Tasarımınız güncellendi.'
                  : 'Tasarımınız hesabınıza kaydedildi.'
                : uiLocale === 'id'
                  ? 'Desain berhasil disimpan.'
                  : isUpdate
                    ? 'Saved design updated.'
                    : 'Design saved to your account.',
          });
        }
      } else if (!silent && json.ready !== false) {
        setStatusMessage({
          tone: 'error',
          text:
            json.error ||
            (uiLocale === 'tr'
              ? 'Tasarım kaydedilemedi.'
              : uiLocale === 'id'
                ? 'Tidak dapat menyimpan desain.'
                : 'Could not save design.'),
        });
      }
    } catch {
      if (!silent) {
        setStatusMessage({
          tone: 'error',
          text:
            uiLocale === 'tr'
              ? 'Tasarım kaydedilemedi.'
              : uiLocale === 'id'
                ? 'Tidak dapat menyimpan desain.'
                : 'Could not save design.',
        });
      }
    } finally {
      setSavingDesign(false);
    }
  }

  function handleLoadSavedDesign(
    design: UserDesignItem,
    target: 'studio' | 'mockup' | 'listing'
  ) {
    updatePipelineDraft({
      designId: design.id,
      niche: design.niche || '',
      selectedToolSlug: design.tool_slug || null,
      designImageDataUrl: design.design_image_url || null,
      mockupImageDataUrl: design.mockup_image_url || null,
      title: design.title || '',
      tags: Array.isArray(design.tags) ? design.tags : [],
      description: design.description || '',
      priceUsd: Number(design.price_usd) || 9.9,
      quantity: Number(design.quantity) || 99,
      listingType: design.listing_type === 'physical' ? 'physical' : 'download',
      publishedListingId: design.etsy_listing_id || null,
      publishedUrl: design.etsy_listing_url || null,
    });
    if (design.title) setAiTitle(design.title);
    if (Array.isArray(design.tags) && design.tags.length > 0) {
      setAiTagsText(design.tags.join(', '));
    }
    if (design.description) setAiDescription(design.description);
    if (target === 'studio') {
      setActiveView('tools-studio');
    } else if (target === 'mockup') {
      setMockupSubTab('composer');
      setActiveView('ai-mockup');
    } else {
      setActiveView('ai-listing');
    }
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
  const [listingAgeFilter, setListingAgeFilter] = useState<
    'all' | '7' | '30' | '90' | '180' | '365' | '365+'
  >('all');
  const [shopAgeFilter, setShopAgeFilter] = useState<
    'all' | '90' | '180' | '365' | '730' | '730+'
  >('all');
  const [sortBy, setSortBy] = useState<
    | 'relevant'
    | 'views'
    | 'favorites'
    | 'fav_rate'
    | 'price_asc'
    | 'price_desc'
    | 'newest'
    | 'oldest'
    | 'newest_shop'
    | 'oldest_shop'
  >('relevant');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchListings, setSearchListings] = useState<EtsySearchListing[]>([]);
  const [lastSearchedQuery, setLastSearchedQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // User-scoped personal Analysis History
  const [historyItems, setHistoryItems] = useState<EtsyHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Shop Analysis State
  const [shopLookupQuery, setShopLookupQuery] = useState('');
  const [shopResult, setShopResult] = useState<EtsySearchShop | null>(null);
  const [shopListings, setShopListings] = useState<EtsySearchListing[]>([]);
  const [shopFilterType, setShopFilterType] = useState<'all' | 'digital' | 'physical'>('all');
  const [shopListingAgeFilter, setShopListingAgeFilter] = useState<
    'all' | '7' | '30' | '90' | '180' | '365' | '365+'
  >('all');
  const [shopSortBy, setShopSortBy] = useState<
    | 'relevant'
    | 'views'
    | 'favorites'
    | 'fav_rate'
    | 'price_asc'
    | 'price_desc'
    | 'newest'
    | 'oldest'
  >('relevant');
  const [shopSearching, setShopSearching] = useState(false);
  const [shopError, setShopError] = useState<string | null>(null);
  const [shopSnapshots, setShopSnapshots] = useState<EtsyShopDailySnapshotItem[]>([]);

  // Listing Analysis + Profit Calculator State
  const [listingLookupInput, setListingLookupInput] = useState('');
  const [selectedListing, setSelectedListing] = useState<EtsySearchListing | null>(null);
  const [listingLoading, setListingLoading] = useState(false);
  const [listingHydrating, setListingHydrating] = useState(false);
  const [listingError, setListingError] = useState<string | null>(null);

  // Favorites Folder Tab State
  const [favFolderTab, setFavFolderTab] = useState<'keyword' | 'listing' | 'shop'>('keyword');
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [openingFavId, setOpeningFavId] = useState<string | null>(null);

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
    formatMoneyFromUsd(usd, geoPricing.currency, geoPricing.rate, uiLocale);
  const fmtShopCurrency = (amount: number, currencyCode?: string | null) => {
    const code = (currencyCode || 'USD').trim().toUpperCase();
    try {
      return new Intl.NumberFormat(intlLocale, {
        style: 'currency',
        currency: code,
        maximumFractionDigits: code === 'IDR' || code === 'JPY' ? 0 : 2,
      }).format(amount);
    } catch {
      return `${code} ${amount.toFixed(2)}`;
    }
  };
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

  async function refreshHistory() {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/etsy/history', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { items?: EtsyHistoryEntry[] };
        setHistoryItems(data.items || []);
      }
    } catch {
      // ignore non-fatal history load error
    } finally {
      setHistoryLoading(false);
    }
  }

  async function refreshFavorites() {
    setFavoritesLoading(true);
    try {
      const res = await fetch('/api/etsy/favorites', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { favorites?: EtsyFavoriteItem[] };
        if (Array.isArray(data.favorites)) {
          setWorkspace((prev) => ({
            ...prev,
            favorites: data.favorites!,
          }));
        }
      }
    } catch {
      // Non-fatal favorites refresh error
    } finally {
      setFavoritesLoading(false);
    }
  }

  useEffect(() => {
    refreshHistory();
  }, []);

  useEffect(() => {
    if (activeView === 'my-favs') {
      void refreshFavorites();
    }
    if (activeView !== 'my-favs' && activeView !== 'chrome-extension') return;
    const onFocus = () => {
      void refreshFavorites();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [activeView]);

  useEffect(() => {
    if (initialNiche) {
      setAiPrompt(initialNiche);
      setPipelineDraft((prev) => ({ ...prev, niche: initialNiche }));
    }
    if (!initialCloneListingId || initialCloneListingId <= 0) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/etsy/listing/${initialCloneListingId}`, {
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as { listing?: EtsySearchListing };
        const l = json.listing;
        if (!l || cancelled) return;

        const cleanTags = (l.tags || []).slice(0, 13);
        const promptHint = initialNiche || cleanTags[0] || l.title.slice(0, 80);
        setAiPrompt(
          uiLocale === 'tr'
            ? `Bu kazanan ürünün nişi için telifsiz, özgün ve yüksek dönüşümlü benzerini üret: ${promptHint}`
            : uiLocale === 'id'
              ? `Buat variasi produk orisinal bebas hak cipta dengan konversi tinggi untuk niche ini: ${promptHint}`
              : `Create an original, trademark-safe, high-converting variation for this winning niche: ${promptHint}`
        );
        setAiTitle(l.title || '');
        setAiTagsText(cleanTags.join(', '));
        setAiDescription((l.description || '').slice(0, 2000));
        setPipelineDraft((prev) => ({
          ...prev,
          niche: promptHint,
          title: l.title || prev.title,
          tags: cleanTags,
          description: (l.description || '').slice(0, 2000),
          priceUsd: Number(l.price) || prev.priceUsd,
          listingType: l.is_digital ? 'download' : 'physical',
        }));
      } catch {
        // Non-blocking prefill
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialCloneListingId, initialNiche]);

  useEffect(() => {
    setCurrentPage(1);
  }, [productType, minPrice, maxPrice, listingAgeFilter, shopAgeFilter, sortBy]);

  async function openHistoryEntry(entry: EtsyHistoryEntry) {
    try {
      const res = await fetch(`/api/etsy/history/${encodeURIComponent(entry.id)}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        setStatusMessage({ tone: 'error', text: c.research.noResultsTitle });
        return;
      }
      const data = (await res.json()) as {
        analysis?: {
          analysis_type: EtsyHistoryEntry['analysis_type'];
          query: string;
          results_json: EtsySearchListing[];
          shop_json: EtsySearchShop | null;
        };
      };
      const a = data.analysis;
      if (!a) return;

      if (a.analysis_type === 'shop' && a.shop_json) {
        setShopLookupQuery(a.shop_json.shop_name || a.query);
        setShopResult(a.shop_json);
        setShopListings(a.results_json || []);
        setShopError(null);
        setActiveView('shop-analysis');
      } else if (a.analysis_type === 'listing' && a.results_json?.[0]) {
        const item = a.results_json[0];
        setSelectedListing(item);
        setListingLookupInput(String(item.listing_id));
        setListingError(null);
        setActiveView('listing-analysis');
      } else {
        setSearchQuery(a.query);
        setLastSearchedQuery(a.query);
        setSearchListings(a.results_json || []);
        setSearchError(null);
        setCurrentPage(1);
        const viewMap: Record<string, EtsyViewKey> = {
          trend: 'trend-analysis',
          competitor: 'competitor-analysis',
          market: 'market-analysis',
          keyword: 'keyword-analysis',
        };
        setActiveView(viewMap[a.analysis_type] || 'keyword-analysis');
      }
    } catch {
      setStatusMessage({ tone: 'error', text: 'Could not open saved analysis.' });
    }
  }

  async function deleteHistoryEntry(id: string) {
    try {
      const res = await fetch(`/api/etsy/history/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setHistoryItems((prev) => prev.filter((item) => item.id !== id));
      }
    } catch {
      // ignore
    }
  }

  async function loadShopSnapshots() {
    try {
      const res = await fetch('/api/etsy/shop-snapshots?days=30', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { snapshots?: EtsyShopDailySnapshotItem[] };
        setShopSnapshots(data.snapshots || []);
      }
    } catch {
      // Non-blocking snapshot load
    }
  }

  useEffect(() => {
    if (activeView === 'my-shop' && workspace.connection) {
      void loadShopSnapshots();
    }
  }, [activeView, workspace.connection?.id]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; shopName?: string } | null;
      if (data && data.type === 'PODSY_EXT_SYNC_COMPLETE') {
        void Promise.all([refreshStatus(), loadShopSnapshots()]);
        setSyncing(false);
        if (data.shopName) {
          setStatusMessage({ tone: 'success', text: `${data.shopName} senkronize edildi.` });
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  async function handleSyncShop() {
    setSyncing(true);
    setStatusMessage(null);
    try {
      // Trigger Chrome Extension v3 active shop sync in parallel so live Orders/Stats/Messages capture
      window.postMessage(
        {
          type: 'PODSY_EXT_TRIGGER_SHOP_SYNC',
          shopId: workspace.connection?.etsy_shop_id || null,
          shopName:
            workspace.connection?.shop_name && workspace.connection.shop_name !== 'My Etsy Shop'
              ? workspace.connection.shop_name
              : null,
        },
        window.location.origin
      );

      const res = await fetch('/api/etsy/sync-shop', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        enrichment?: {
          enriched?: boolean;
          shopName?: string | null;
          currencyCode?: string | null;
          listingsFetched?: number;
          reviewsFetched?: number;
        };
      };
      if (!res.ok || !data.ok) {
        setStatusMessage({
          tone: 'success',
          text:
            uiLocale === 'tr'
              ? 'Chrome uzantısı üzerinden mağaza senkronizasyonu başlatıldı. Etsy Satıcı Paneli sekmesi açıksa sipariş ve veriler otomatik aktarılır.'
              : 'Triggered shop sync via Chrome Extension. Keep Etsy Seller Manager open to sync orders & metrics.',
        });
      } else {
        await Promise.all([refreshStatus(), loadShopSnapshots()]);
        const enr = data.enrichment;
        const detailText =
          enr && enr.enriched
            ? uiLocale === 'tr'
              ? `${enr.shopName || 'Mağaza'} güncellendi (${enr.currencyCode || 'USD'} · ${enr.listingsFetched || 0} ilan · ${enr.reviewsFetched || 0} yorum).`
              : `${enr.shopName || 'Shop'} synced (${enr.currencyCode || 'USD'} · ${enr.listingsFetched || 0} listings · ${enr.reviewsFetched || 0} reviews).`
            : c.banners.connectedToast;
        setStatusMessage({ tone: 'success', text: detailText });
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
        view: targetView,
        product_type: productType,
        sort: sortBy,
      });
      if (minPrice.trim()) params.set('min_price', minPrice.trim());
      if (maxPrice.trim()) params.set('max_price', maxPrice.trim());
      if (listingAgeFilter === '365+') params.set('min_age_days', '366');
      else if (listingAgeFilter !== 'all') params.set('max_age_days', listingAgeFilter);
      if (shopAgeFilter === '730+') params.set('min_shop_age_days', '731');
      else if (shopAgeFilter !== 'all') params.set('max_shop_age_days', shopAgeFilter);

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
        setLastSearchedQuery(q);
        refreshHistory();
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
      const res = await fetch(`/api/etsy/shop/${encodeURIComponent(q)}`, {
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
        setShopFilterType('all');
        setShopListingAgeFilter('all');
        setShopSortBy('relevant');
        refreshHistory();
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

    const extractedId =
      /^\d{5,20}$/.test(clean)
        ? clean
        : clean.match(/etsy\.com\/(?:[a-z]{2}\/)?listing\/(\d{5,20})/i)?.[1] || null;

    try {
      if (extractedId) {
        const res = await fetch(`/api/etsy/listing/${extractedId}`, { cache: 'no-store' });
        const data = (await res.json()) as {
          error?: string;
          listing?: EtsySearchListing;
        };
        if (!res.ok || !data.listing) {
          setListingError(
            data.error === 'ETSY_API_KEY_MISSING' ? c.banners.etsyApi : data.error || c.research.noResultsTitle
          );
        } else {
          setSelectedListing(data.listing);
          refreshHistory();
        }
      } else {
        const res = await fetch(`/api/etsy/search?q=${encodeURIComponent(clean)}&type=all&view=listing`, {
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
          void openListingDetail(data.listings[0]);
          refreshHistory();
        } else {
          setListingError(c.research.noResultsTitle);
        }
      }
    } catch {
      setListingError('Network error loading listing.');
    } finally {
      setListingLoading(false);
    }
  }

  async function openListingDetail(item: EtsySearchListing) {
    setSelectedListing(item);
    setListingLookupInput(String(item.listing_id));
    setListingError(null);
    setActiveView('listing-analysis');

    // Hydrate full listing details (all images, videos, full description, materials, shop stats) & save to pool
    if (item.listing_id > 0) {
      setListingHydrating(true);
      try {
        const res = await fetch(`/api/etsy/listing/${item.listing_id}`, { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as { listing?: EtsySearchListing };
          if (data.listing && data.listing.listing_id === item.listing_id) {
            setSelectedListing((curr) =>
              curr && curr.listing_id === item.listing_id ? { ...curr, ...data.listing } : curr
            );
            refreshHistory();
          }
        }
      } catch {
        // Keep base listing card data if detail enrichment fails
      } finally {
        setListingHydrating(false);
      }
    }
  }

  async function toggleFavorite(
    itemType: 'keyword' | 'listing' | 'shop',
    itemKey: string,
    title: string,
    metadata: Record<string, unknown> = {}
  ) {
    const composite = `${itemType}:${itemKey}`;
    try {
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
          setStatusMessage({ tone: 'success', text: c.research.favRemovedToast });
        } else {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          setStatusMessage({ tone: 'error', text: err.error || c.research.favErrorToast });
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
            favorites: [
              json.favorite!,
              ...prev.favorites.filter(
                (f) => !(f.item_type === itemType && f.item_key === itemKey)
              ),
            ],
          }));
        }
        setStatusMessage({ tone: 'success', text: c.research.favAddedToast });
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setStatusMessage({ tone: 'error', text: err.error || c.research.favErrorToast });
      }
    } catch {
      setStatusMessage({ tone: 'error', text: c.research.favErrorToast });
    }
  }

  async function removeFavoriteById(id: string) {
    try {
      const res = await fetch(`/api/etsy/favorites?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setWorkspace((prev) => ({
          ...prev,
          favorites: prev.favorites.filter((f) => f.id !== id),
        }));
        setStatusMessage({ tone: 'success', text: c.research.favRemovedToast });
      } else {
        setStatusMessage({ tone: 'error', text: c.research.favErrorToast });
      }
    } catch {
      setStatusMessage({ tone: 'error', text: c.research.favErrorToast });
    }
  }

  async function openFavoriteWithoutAnalyze(fav: EtsyFavoriteItem) {
    setOpeningFavId(fav.id);
    const meta = (fav.metadata_json || {}) as Record<string, unknown>;
    try {
      const params = new URLSearchParams({
        item_type: fav.item_type,
        item_key: fav.item_key,
      });
      if (fav.item_type === 'shop') {
        params.set('shop_name', String(meta.shop_name || fav.title || fav.item_key));
      }

      const res = await fetch(`/api/etsy/favorites/open?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = res.ok
        ? ((await res.json()) as {
            found?: boolean;
            listing?: EtsySearchListing | null;
            shop?: EtsySearchShop | null;
            listings?: EtsySearchListing[];
            query?: string;
          })
        : null;

      if (fav.item_type === 'listing') {
        const numericId = /^\d{5,20}$/.test(fav.item_key) ? Number(fav.item_key) : 0;
        const views = typeof meta.views === 'number' ? meta.views : 0;
        const favs = typeof meta.num_favorers === 'number' ? meta.num_favorers : 0;
        const listingType = String(meta.listing_type || (meta.is_digital ? 'download' : 'physical')).toLowerCase();
        const creationTs = typeof meta.creation_timestamp === 'number' ? meta.creation_timestamp : null;
        const ageDays =
          typeof meta.listing_age_days === 'number'
            ? meta.listing_age_days
            : creationTs && creationTs > 0
              ? Math.max(1, Math.floor((Math.floor(Date.now() / 1000) - creationTs) / 86400))
              : null;

        const fallbackListing: EtsySearchListing = {
          listing_id: numericId,
          title: fav.title || `Listing #${fav.item_key}`,
          description: typeof meta.description === 'string' ? meta.description : '',
          state: 'active',
          price: typeof meta.price === 'number' ? meta.price : 0,
          currency_code: typeof meta.currency === 'string' ? meta.currency : 'USD',
          views,
          num_favorers: favs,
          quantity: typeof meta.quantity === 'number' ? meta.quantity : 1,
          listing_type: listingType,
          is_digital: Boolean(meta.is_digital) || listingType === 'download' || listingType === 'digital',
          tags: Array.isArray(meta.tags) ? meta.tags.map(String).filter(Boolean) : [],
          url:
            typeof meta.url === 'string' && meta.url
              ? meta.url
              : numericId
                ? `https://www.etsy.com/listing/${numericId}`
                : 'https://www.etsy.com',
          image_url: typeof meta.image_url === 'string' ? meta.image_url : null,
          shop_id: typeof meta.shop_id === 'number' ? meta.shop_id : null,
          shop_name: typeof meta.shop_name === 'string' ? meta.shop_name : null,
          shop_url:
            typeof meta.shop_name === 'string' && meta.shop_name
              ? `https://www.etsy.com/shop/${encodeURIComponent(meta.shop_name)}`
              : null,
          creation_timestamp: creationTs,
          listing_age_days: ageDays,
          fav_rate: views > 0 ? Math.round((favs / views) * 10000) / 100 : 0,
          views_per_day: ageDays ? Math.round((views / ageDays) * 10) / 10 : null,
          favs_per_day: ageDays ? Math.round((favs / ageDays) * 100) / 100 : null,
        };

        const resolvedListing = data?.listing
          ? {
              ...fallbackListing,
              ...data.listing,
              image_url: data.listing.image_url || fallbackListing.image_url,
              tags: data.listing.tags?.length ? data.listing.tags : fallbackListing.tags,
            }
          : fallbackListing;

        setSelectedListing(resolvedListing);
        setListingLookupInput(String(resolvedListing.listing_id || fav.item_key));
        setListingError(null);
        setActiveView('listing-analysis');
        return;
      }

      if (fav.item_type === 'shop') {
        const shopName = String(meta.shop_name || fav.title || fav.item_key);
        const numericId =
          typeof meta.shop_id === 'number'
            ? meta.shop_id
            : /^\d{1,20}$/.test(fav.item_key)
              ? Number(fav.item_key)
              : 0;
        const fallbackShop: EtsySearchShop = {
          shop_id: numericId,
          shop_name: shopName,
          title: typeof meta.shop_title === 'string' ? meta.shop_title : null,
          url:
            typeof meta.url === 'string' && meta.url
              ? meta.url
              : `https://www.etsy.com/shop/${encodeURIComponent(shopName)}`,
          icon_url: typeof meta.image_url === 'string' ? meta.image_url : null,
          transaction_sold_count: typeof meta.sales === 'number' ? meta.sales : 0,
          listing_active_count: typeof meta.active_listings === 'number' ? meta.active_listings : 0,
          review_count: typeof meta.review_count === 'number' ? meta.review_count : 0,
          review_average: typeof meta.review_average === 'number' ? meta.review_average : 0,
          currency_code: typeof meta.currency === 'string' ? meta.currency : 'USD',
          created_timestamp: typeof meta.created_timestamp === 'number' ? meta.created_timestamp : null,
        };

        const resolvedShop = data?.shop
          ? {
              ...fallbackShop,
              ...data.shop,
              icon_url: data.shop.icon_url || fallbackShop.icon_url,
            }
          : fallbackShop;

        setShopLookupQuery(resolvedShop.shop_name);
        setShopResult(resolvedShop);
        setShopListings(data?.listings || []);
        setShopFilterType('all');
        setShopListingAgeFilter('all');
        setShopSortBy('relevant');
        setShopError(null);
        setActiveView('shop-analysis');
        return;
      }

      // Keyword / Tag favorite: open directly in Keyword Analysis with cached listings (no fresh live search)
      const kw = fav.title || fav.item_key;
      setSearchQuery(kw);
      setLastSearchedQuery(kw);
      setSearchListings(data?.listings || []);
      setSearchError(null);
      setCurrentPage(1);
      setActiveView('keyword-analysis');
    } catch {
      // Fallback: open cleanly with metadata only
      if (fav.item_type === 'listing') {
        setListingLookupInput(fav.item_key);
        setActiveView('listing-analysis');
      } else if (fav.item_type === 'shop') {
        setShopLookupQuery(String(meta.shop_name || fav.title || fav.item_key));
        setActiveView('shop-analysis');
      } else {
        setSearchQuery(fav.title || fav.item_key);
        setActiveView('keyword-analysis');
      }
    } finally {
      setOpeningFavId(null);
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
          locale: uiLocale,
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

  function resolveListingAgeDays(l: EtsySearchListing): number | null {
    if (typeof l.listing_age_days === 'number' && Number.isFinite(l.listing_age_days)) {
      return l.listing_age_days;
    }
    if (typeof l.creation_timestamp === 'number' && l.creation_timestamp > 0) {
      return Math.max(1, Math.floor((Math.floor(Date.now() / 1000) - l.creation_timestamp) / 86400));
    }
    return null;
  }

  function resolveShopAgeDays(l: EtsySearchListing): number | null {
    if (typeof l.shop_age_days === 'number' && Number.isFinite(l.shop_age_days)) {
      return l.shop_age_days;
    }
    if (typeof l.shop_created_timestamp === 'number' && l.shop_created_timestamp > 0) {
      return Math.max(
        1,
        Math.floor((Math.floor(Date.now() / 1000) - l.shop_created_timestamp) / 86400)
      );
    }
    return null;
  }

  // Instant live client-side filtering & sorting for searchListings
  const filteredSearchListings = useMemo(() => {
    let items = [...searchListings];
    if (productType === 'digital') {
      items = items.filter((l) => l.is_digital || isDigitalListingType(l.listing_type));
    } else if (productType === 'physical') {
      items = items.filter((l) => !(l.is_digital || isDigitalListingType(l.listing_type)));
    }
    const minP = Number(minPrice);
    if (minPrice.trim() && Number.isFinite(minP) && minP >= 0) {
      items = items.filter((l) => l.price >= minP);
    }
    const maxP = Number(maxPrice);
    if (maxPrice.trim() && Number.isFinite(maxP) && maxP > 0) {
      items = items.filter((l) => l.price <= maxP);
    }
    if (listingAgeFilter !== 'all') {
      items = items.filter((l) => {
        const age = resolveListingAgeDays(l);
        if (age === null) return false;
        if (listingAgeFilter === '365+') return age > 365;
        return age <= Number(listingAgeFilter);
      });
    }
    if (shopAgeFilter !== 'all') {
      items = items.filter((l) => {
        const age = resolveShopAgeDays(l);
        if (age === null) return false;
        if (shopAgeFilter === '730+') return age > 730;
        return age <= Number(shopAgeFilter);
      });
    }
    if (sortBy === 'views') items.sort((a, b) => b.views - a.views);
    else if (sortBy === 'favorites') items.sort((a, b) => b.num_favorers - a.num_favorers);
    else if (sortBy === 'fav_rate') {
      items.sort((a, b) => {
        const ra = a.views > 0 ? a.num_favorers / a.views : 0;
        const rb = b.views > 0 ? b.num_favorers / b.views : 0;
        return rb - ra;
      });
    } else if (sortBy === 'price_asc') items.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') items.sort((a, b) => b.price - a.price);
    else if (sortBy === 'newest') {
      items.sort((a, b) => (b.creation_timestamp || 0) - (a.creation_timestamp || 0));
    } else if (sortBy === 'oldest') {
      items.sort(
        (a, b) =>
          (a.creation_timestamp || Number.MAX_SAFE_INTEGER) -
          (b.creation_timestamp || Number.MAX_SAFE_INTEGER)
      );
    } else if (sortBy === 'newest_shop') {
      items.sort((a, b) => (b.shop_created_timestamp || 0) - (a.shop_created_timestamp || 0));
    } else if (sortBy === 'oldest_shop') {
      items.sort(
        (a, b) =>
          (a.shop_created_timestamp || Number.MAX_SAFE_INTEGER) -
          (b.shop_created_timestamp || Number.MAX_SAFE_INTEGER)
      );
    }
    return items;
  }, [searchListings, productType, minPrice, maxPrice, listingAgeFilter, shopAgeFilter, sortBy]);

  // Instant live client-side filtering & sorting for shopListings
  const filteredShopListings = useMemo(() => {
    let items = [...shopListings];
    if (shopFilterType === 'digital') {
      items = items.filter((l) => l.is_digital || isDigitalListingType(l.listing_type));
    } else if (shopFilterType === 'physical') {
      items = items.filter((l) => !(l.is_digital || isDigitalListingType(l.listing_type)));
    }
    if (shopListingAgeFilter !== 'all') {
      items = items.filter((l) => {
        const age = resolveListingAgeDays(l);
        if (age === null) return false;
        if (shopListingAgeFilter === '365+') return age > 365;
        return age <= Number(shopListingAgeFilter);
      });
    }
    if (shopSortBy === 'views') items.sort((a, b) => b.views - a.views);
    else if (shopSortBy === 'favorites') items.sort((a, b) => b.num_favorers - a.num_favorers);
    else if (shopSortBy === 'fav_rate') {
      items.sort((a, b) => {
        const ra = a.views > 0 ? a.num_favorers / a.views : 0;
        const rb = b.views > 0 ? b.num_favorers / b.views : 0;
        return rb - ra;
      });
    } else if (shopSortBy === 'price_asc') items.sort((a, b) => a.price - b.price);
    else if (shopSortBy === 'price_desc') items.sort((a, b) => b.price - a.price);
    else if (shopSortBy === 'newest') {
      items.sort((a, b) => (b.creation_timestamp || 0) - (a.creation_timestamp || 0));
    } else if (shopSortBy === 'oldest') {
      items.sort(
        (a, b) =>
          (a.creation_timestamp || Number.MAX_SAFE_INTEGER) -
          (b.creation_timestamp || Number.MAX_SAFE_INTEGER)
      );
    }
    return items;
  }, [shopListings, shopFilterType, shopListingAgeFilter, shopSortBy]);

  const hasActiveFilters =
    productType !== 'all' ||
    minPrice.trim() !== '' ||
    maxPrice.trim() !== '' ||
    listingAgeFilter !== 'all' ||
    shopAgeFilter !== 'all' ||
    sortBy !== 'relevant';

  function resetSearchFilters() {
    setProductType('all');
    setMinPrice('');
    setMaxPrice('');
    setListingAgeFilter('all');
    setShopAgeFilter('all');
    setSortBy('relevant');
    setCurrentPage(1);
  }

  // Derived pagination for KeywordAnalysis 4-col grid
  const totalPages = Math.max(1, Math.ceil(filteredSearchListings.length / ITEMS_PER_PAGE));
  const pagedListings = filteredSearchListings.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Market aggregates
  const marketAvgPrice =
    filteredSearchListings.length > 0
      ? filteredSearchListings.reduce((sum, l) => sum + l.price, 0) / filteredSearchListings.length
      : 0;
  const marketAvgViews =
    filteredSearchListings.length > 0
      ? Math.round(
          filteredSearchListings.reduce((sum, l) => sum + l.views, 0) / filteredSearchListings.length
        )
      : 0;
  const marketAvgFavs =
    filteredSearchListings.length > 0
      ? Math.round(
          filteredSearchListings.reduce((sum, l) => sum + l.num_favorers, 0) /
            filteredSearchListings.length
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
        locale={uiLocale}
        homeUrl={homeUrl || academyUrl}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <EtsyHeader
          locale={uiLocale}
          returnRoute={returnRoute}
          isConnected={Boolean(conn)}
          etsyApiConfigured={workspace.etsyApiConfigured}
          favoritesCount={workspace.favorites.length}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onSubmitSearch={(q) => runKeywordSearch(q, 'keyword-analysis')}
          onNavigateView={setActiveView}
          onLocaleChange={(next) => setUiLocale(next)}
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
                locale={uiLocale}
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
                      <button
                        type="button"
                        onClick={() => setActiveView('chrome-extension')}
                        className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#F1641E] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314]"
                      >
                        <Store className="h-4 w-4" />
                        <span>{c.shop.connectBtn}</span>
                      </button>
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
                    locale={uiLocale}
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
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                      <Heart className="h-6 w-6 text-[#F1641E]" />
                      <span>{c.favs.title}</span>
                    </h1>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {c.favs.subtitle} · {c.favs.openSavedHint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshFavorites()}
                    disabled={favoritesLoading}
                    className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-60 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${favoritesLoading ? 'animate-spin' : ''}`} />
                    <span>{favoritesLoading ? c.favs.refreshing : c.favs.refreshBtn}</span>
                  </button>
                </div>

                <div>
                  <div className="flex space-x-2 border-b border-neutral-200 pb-2 dark:border-white/10">
                    {(
                      [
                        {
                          id: 'keyword',
                          label: c.favs.tabs.keyword,
                          count: workspace.favorites.filter((f) => f.item_type === 'keyword').length,
                        },
                        {
                          id: 'listing',
                          label: c.favs.tabs.listing,
                          count: workspace.favorites.filter((f) => f.item_type === 'listing').length,
                        },
                        {
                          id: 'shop',
                          label: c.favs.tabs.shop,
                          count: workspace.favorites.filter((f) => f.item_type === 'shop').length,
                        },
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
                        {t.label}{' '}
                        <span className="ml-1 font-mono text-[11px] opacity-75">({t.count})</span>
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
                        {favFolderItems.map((fav) => {
                          const meta = (fav.metadata_json || {}) as Record<string, unknown>;
                          const imgUrl = typeof meta.image_url === 'string' ? meta.image_url : null;
                          const priceNum = typeof meta.price === 'number' ? meta.price : null;
                          const currency = typeof meta.currency === 'string' ? meta.currency : 'USD';
                          const viewsNum = typeof meta.views === 'number' ? meta.views : null;
                          const favsNum = typeof meta.num_favorers === 'number' ? meta.num_favorers : null;
                          const salesNum = typeof meta.sales === 'number' ? meta.sales : null;
                          const isFromExtension = meta.source === 'chrome-extension';
                          const externalEtsyUrl =
                            typeof meta.url === 'string' && meta.url
                              ? meta.url
                              : fav.item_type === 'listing' && /^\d{5,20}$/.test(fav.item_key)
                                ? `https://www.etsy.com/listing/${fav.item_key}`
                                : fav.item_type === 'shop'
                                  ? `https://www.etsy.com/shop/${encodeURIComponent(String(meta.shop_name || fav.title || fav.item_key))}`
                                  : `https://www.etsy.com/search?q=${encodeURIComponent(fav.title || fav.item_key)}`;

                          return (
                            <div
                              key={fav.id}
                              className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                {imgUrl && (
                                  <button
                                    type="button"
                                    onClick={() => void openFavoriteWithoutAnalyze(fav)}
                                    className="shrink-0 overflow-hidden rounded-lg border border-neutral-200 transition hover:border-[#F1641E] dark:border-white/10"
                                  >
                                    <img
                                      src={imgUrl}
                                      alt={fav.title}
                                      className="h-12 w-12 object-cover"
                                    />
                                  </button>
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => void openFavoriteWithoutAnalyze(fav)}
                                      disabled={openingFavId === fav.id}
                                      title={c.favs.openSavedHint}
                                      className="truncate text-left text-xs font-bold text-[#212121] transition hover:text-[#F1641E] hover:underline disabled:opacity-60 dark:text-white dark:hover:text-[#FF9B6B]"
                                    >
                                      {fav.title}
                                    </button>
                                    {openingFavId === fav.id && (
                                      <RefreshCw className="h-3 w-3 shrink-0 animate-spin text-[#F1641E]" />
                                    )}
                                    {isFromExtension && (
                                      <span className="shrink-0 rounded bg-[#F1641E]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#F1641E] dark:text-[#FF9B6B]">
                                        {c.favs.extBadge}
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 tabular-nums">
                                    <span className="font-mono">{fav.item_key}</span>
                                    {priceNum !== null && (
                                      <span className="font-mono font-semibold text-[#F1641E]">
                                        · {currency} {priceNum.toFixed(2)}
                                      </span>
                                    )}
                                    {viewsNum !== null && (
                                      <span>
                                        · {fmtInt(viewsNum)} {c.research.views}
                                      </span>
                                    )}
                                    {favsNum !== null && (
                                      <span>
                                        · {fmtInt(favsNum)} {c.research.favs}
                                      </span>
                                    )}
                                    {salesNum !== null && (
                                      <span>
                                        · {fmtInt(salesNum)} {c.research.shopSales}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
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
                                  className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                                >
                                  {c.favs.reanalyzeBtn}
                                </button>
                                <a
                                  href={externalEtsyUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={c.research.openEtsy}
                                  className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-400"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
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
                          );
                        })}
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
                      <button
                        type="button"
                        onClick={() => setActiveView('chrome-extension')}
                        className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#F1641E] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314]"
                      >
                        <Store className="h-4 w-4" />
                        <span>{c.shop.connectBtn}</span>
                      </button>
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
                          <AnimatedCounter value={conn.transaction_sold_count} format={fmtInt} />
                        </p>
                      </div>

                      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                          <span>{c.shop.kpiListings}</span>
                          <Store className="h-4 w-4 text-neutral-400" />
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                          <AnimatedCounter value={conn.listing_active_count} format={fmtInt} />
                        </p>
                      </div>

                      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                          <span>{c.shop.kpiRevenue}</span>
                          <PieChart className="h-4 w-4 text-[#F1641E]" />
                        </div>
                        {(() => {
                          const shopCurr = (conn.currency_code || 'USD').toUpperCase();
                          const paidInShopCurr = workspace.receipts.filter(
                            (r) =>
                              r.is_paid !== false &&
                              (r.currency || shopCurr).toUpperCase() === shopCurr
                          );
                          const nativeTotal = paidInShopCurr.reduce(
                            (sum, r) => sum + Number(r.grandtotal_amount || 0),
                            0
                          );
                          const displayAmount =
                            nativeTotal > 0 ? nativeTotal : Number(conn.total_synced_revenue_usd || 0);
                          const displayCurr = nativeTotal > 0 ? shopCurr : 'USD';
                          return (
                            <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                              <AnimatedCounter
                                value={displayAmount}
                                decimals={2}
                                format={(val) => fmtShopCurrency(val, displayCurr)}
                              />
                            </p>
                          );
                        })()}
                      </div>

                      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                          <span>{c.shop.kpiReviews}</span>
                          <Star className="h-4 w-4 text-amber-500" />
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                          <AnimatedCounter value={Number(conn.review_average || 0)} decimals={1} />{' '}
                          <span className="text-sm font-medium text-neutral-500">
                            (<AnimatedCounter value={conn.review_count} format={fmtInt} />)
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 px-5 py-4 dark:border-white/10">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#212121] dark:text-white">
                        {c.shop.ordersTitle}
                      </h3>
                      {workspace.receipts.length > 0 && (
                        <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                          {workspace.receipts.length}{' '}
                          {uiLocale === 'tr'
                            ? 'sipariş detayı senkronize edildi'
                            : uiLocale === 'id'
                              ? 'pesanan tersinkron'
                              : 'detailed orders synced'}
                        </p>
                      )}
                    </div>
                  </div>
                  {workspace.receipts.length === 0 ? (
                    <div className="px-6 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
                      {c.shop.ordersEmpty}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
                            <th className="px-5 py-3">{c.shop.cols.receipt}</th>
                            <th className="px-4 py-3">{c.shop.cols.items}</th>
                            <th className="px-4 py-3">
                              {uiLocale === 'tr' ? 'Alıcı / Konum' : uiLocale === 'id' ? 'Pembeli / Lokasi' : 'Buyer / Location'}
                            </th>
                            <th className="px-4 py-3">{c.shop.cols.status}</th>
                            <th className="px-4 py-3">{c.shop.cols.date}</th>
                            <th className="px-5 py-3 text-right">{c.shop.cols.total}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                          {workspace.receipts.map((rec) => {
                            const items = Array.isArray(rec.items_json) ? rec.items_json : [];
                            const locationParts = [rec.city, rec.state, rec.buyer_country_iso].filter(Boolean);
                            const recCurrency = (rec.currency || conn?.currency_code || 'USD').toUpperCase();
                            return (
                              <tr
                                key={rec.id}
                                className="align-top hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]"
                              >
                                <td className="px-5 py-3.5">
                                  <div className="font-mono font-semibold text-[#212121] tabular-nums dark:text-white">
                                    #{rec.etsy_receipt_id}
                                  </div>
                                  {rec.is_gift && (
                                    <span className="mt-1 inline-block rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                      {uiLocale === 'tr' ? 'Hediye' : 'Gift'}
                                    </span>
                                  )}
                                </td>
                                <td className="max-w-sm px-4 py-3.5 text-neutral-700 dark:text-neutral-300">
                                  {items.length > 0 ? (
                                    <div className="space-y-2">
                                      {items.map((it, idx) => (
                                        <div key={`${rec.id}-item-${idx}`} className="flex items-start gap-2.5">
                                          {it.image_url && (
                                            <img
                                              src={it.image_url}
                                              alt={it.title || 'Item'}
                                              className="h-9 w-9 shrink-0 rounded-md border border-neutral-200 object-cover dark:border-white/10"
                                            />
                                          )}
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                              {it.listing_id ? (
                                                <button
                                                  type="button"
                                                  onClick={() => runListingLookup(String(it.listing_id))}
                                                  className="line-clamp-1 text-left font-medium text-[#212121] hover:text-[#F1641E] hover:underline dark:text-white"
                                                >
                                                  {it.title || `Listing #${it.listing_id}`}
                                                </button>
                                              ) : (
                                                <span className="line-clamp-1 font-medium text-[#212121] dark:text-white">
                                                  {it.title || 'Etsy Item'}
                                                </span>
                                              )}
                                            </div>
                                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                                              <span className="font-mono font-semibold text-neutral-700 dark:text-neutral-300">
                                                {it.quantity || 1}x
                                              </span>
                                              {typeof it.price === 'number' && it.price > 0 && (
                                                <span className="font-mono">
                                                  · {fmtShopCurrency(it.price, recCurrency)}
                                                </span>
                                              )}
                                              {it.is_digital && (
                                                <span className="rounded bg-sky-500/15 px-1.5 py-0.2 text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                                                  Digital
                                                </span>
                                              )}
                                              {it.sku && <span className="font-mono">SKU: {it.sku}</span>}
                                            </div>
                                            {Array.isArray(it.variations) && it.variations.length > 0 && (
                                              <div className="mt-1 flex flex-wrap gap-1">
                                                {it.variations.slice(0, 4).map((v, vi) => {
                                                  const lbl = [
                                                    v.formatted_name || v.name,
                                                    v.formatted_value || v.value,
                                                  ]
                                                    .filter(Boolean)
                                                    .join(': ');
                                                  if (!lbl) return null;
                                                  return (
                                                    <span
                                                      key={vi}
                                                      className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] text-neutral-600 dark:bg-white/10 dark:text-neutral-300"
                                                    >
                                                      {lbl}
                                                    </span>
                                                  );
                                                })}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-neutral-500">{rec.items_count}x</span>
                                  )}
                                  {rec.message_from_buyer && (
                                    <p className="mt-2 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-[11px] text-neutral-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-300">
                                      <span className="font-semibold">
                                        {uiLocale === 'tr' ? 'Alıcı Notu: ' : 'Note: '}
                                      </span>
                                      {rec.message_from_buyer}
                                    </p>
                                  )}
                                  {rec.gift_message && (
                                    <p className="mt-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                                      <span className="font-semibold">
                                        {uiLocale === 'tr' ? 'Hediye Notu: ' : 'Gift: '}
                                      </span>
                                      {rec.gift_message}
                                    </p>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-neutral-600 dark:text-neutral-300">
                                  <div className="font-medium text-[#212121] dark:text-white">
                                    {rec.buyer_name || '--'}
                                  </div>
                                  <div className="mt-0.5 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                                    {locationParts.length > 0 ? locationParts.join(', ') : '--'}
                                  </div>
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
                                <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                                  <div className="font-semibold text-[#212121] dark:text-white">
                                    {fmtShopCurrency(Number(rec.grandtotal_amount || 0), recCurrency)}
                                  </div>
                                  {(Number(rec.total_shipping_cost || 0) > 0 ||
                                    Number(rec.total_tax_cost || 0) > 0 ||
                                    Number(rec.discount_amount || 0) > 0) && (
                                    <div className="mt-1 space-y-0.5 text-[10px] text-neutral-500">
                                      {Number(rec.total_shipping_cost || 0) > 0 && (
                                        <div>
                                          {uiLocale === 'tr' ? 'Kargo' : 'Ship'}:{' '}
                                          {fmtShopCurrency(Number(rec.total_shipping_cost), recCurrency)}
                                        </div>
                                      )}
                                      {Number(rec.total_tax_cost || 0) > 0 && (
                                        <div>
                                          {uiLocale === 'tr' ? 'Vergi' : 'Tax'}:{' '}
                                          {fmtShopCurrency(Number(rec.total_tax_cost), recCurrency)}
                                        </div>
                                      )}
                                      {Number(rec.discount_amount || 0) > 0 && (
                                        <div className="text-emerald-600 dark:text-emerald-400">
                                          -{fmtShopCurrency(Number(rec.discount_amount), recCurrency)}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Active Shop Listings (Fetched via Etsy Open API v3 + Extension) */}
                {conn && (
                  <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 px-5 py-4 dark:border-white/10">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#212121] dark:text-white">
                          {uiLocale === 'tr'
                            ? 'Mağaza İlanları (API + Uzantı)'
                            : uiLocale === 'id'
                              ? 'Daftar Produk Toko (API + Ekstensi)'
                              : 'Shop Active Listings (API + Extension)'}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                          {workspace.shopListings.length}{' '}
                          {uiLocale === 'tr'
                            ? 'ilan senkronize edildi — görüntülenme, favori, fiyat ve 13 etiket dahil'
                            : uiLocale === 'id'
                              ? 'produk tersinkron — termasuk views, favorit, harga & tag'
                              : 'listings synced — views, favorites, real currency pricing & SEO tags'}
                        </p>
                      </div>
                    </div>
                    {workspace.shopListings.length === 0 ? (
                      <div className="px-6 py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
                        {uiLocale === 'tr'
                          ? 'Henüz senkronize ilan yok. "Şimdi Senkronize Et" butonuna basarak Etsy Open API üzerinden tüm aktif ilanlarınızı çekebilirsiniz.'
                          : 'No synced shop listings yet. Click "Sync Shop Now" to pull all active listings via Etsy Open API.'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                        {workspace.shopListings.slice(0, 24).map((item) => (
                          <div
                            key={item.listing_id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50/50 p-3 transition hover:border-[#F1641E]/50 dark:border-white/10 dark:bg-white/[0.02]"
                          >
                            <div className="flex gap-3">
                              {item.image_url ? (
                                <img
                                  src={item.image_url}
                                  alt={item.title}
                                  className="h-16 w-16 shrink-0 rounded-lg border border-neutral-200 object-cover dark:border-white/10"
                                />
                              ) : (
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-100 text-neutral-400 dark:border-white/10 dark:bg-white/5">
                                  <ImageIcon className="h-5 w-5" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() => runListingLookup(String(item.listing_id))}
                                  className="line-clamp-2 text-left text-xs font-bold text-[#212121] hover:text-[#F1641E] hover:underline dark:text-white"
                                >
                                  {item.title}
                                </button>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                                  <span className="font-mono font-bold text-[#F1641E]">
                                    {fmtShopCurrency(
                                      Number(item.price || 0),
                                      item.currency_code || conn.currency_code
                                    )}
                                  </span>
                                  <span className="text-neutral-500">
                                    · {fmtInt(item.views || 0)} {c.research.views}
                                  </span>
                                  <span className="text-neutral-500">
                                    · {fmtInt(item.num_favorers || 0)} {c.research.favs}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t border-neutral-200/70 pt-2 text-[11px] dark:border-white/10">
                              <span className="text-neutral-500">
                                {item.is_digital ? 'Digital' : 'Physical'} ·{' '}
                                {Array.isArray(item.tags) ? item.tags.length : 0}/13 tag
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => runListingLookup(String(item.listing_id))}
                                  className="font-semibold text-[#F1641E] hover:underline"
                                >
                                  {c.research.analyzeBtn}
                                </button>
                                {item.url && (
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-neutral-400 hover:text-[#212121] dark:hover:text-white"
                                    title={c.research.openEtsy}
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Recent Shop Reviews */}
                {conn && workspace.shopReviews.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
                    <div className="border-b border-neutral-200 px-5 py-4 dark:border-white/10">
                      <h3 className="font-display text-base font-bold text-[#212121] dark:text-white">
                        {uiLocale === 'tr'
                          ? 'Son Müşteri Yorumları'
                          : uiLocale === 'id'
                            ? 'Ulasan Pelanggan Terbaru'
                            : 'Recent Customer Reviews'}{' '}
                        <span className="font-mono text-xs font-normal text-neutral-500">
                          ({workspace.shopReviews.length})
                        </span>
                      </h3>
                    </div>
                    <div className="divide-y divide-neutral-100 dark:divide-white/5">
                      {workspace.shopReviews.slice(0, 10).map((rev) => (
                        <div key={rev.id} className="flex items-start justify-between gap-4 px-5 py-3.5 text-xs">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-amber-500">
                                {'★'.repeat(Math.max(1, Math.min(5, rev.rating)))}
                              </span>
                              <span className="text-[11px] text-neutral-500">
                                {fmtDate(rev.review_created_at)}
                              </span>
                            </div>
                            <p className="text-neutral-700 dark:text-neutral-300">
                              {rev.review_text || (uiLocale === 'tr' ? '(Yorum metni yok)' : '(No written comment)')}
                            </p>
                          </div>
                          {rev.image_url_fullxfull && (
                            <img
                              src={rev.image_url_fullxfull}
                              alt="Review"
                              className="h-12 w-12 shrink-0 rounded-lg border border-neutral-200 object-cover dark:border-white/10"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {conn && (
                  <EtsyDailySnapshotsCard snapshots={shopSnapshots} locale={uiLocale} />
                )}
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
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleGoBack}
                      className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>{c.research.backBtn}</span>
                    </button>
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
                  </div>

                  {searchQuery.trim() && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const kw = (lastSearchedQuery || searchQuery).trim();
                          toggleFavorite('keyword', kw.toLowerCase(), kw, {
                            results_count: searchListings.length,
                            avg_price: marketAvgPrice ? Math.round(marketAvgPrice * 100) / 100 : null,
                            avg_views: marketAvgViews || null,
                            avg_favs: marketAvgFavs || null,
                          });
                        }}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
                          favoriteKeySet.has(
                            `keyword:${(lastSearchedQuery || searchQuery).trim().toLowerCase()}`
                          )
                            ? 'border-[#F1641E] bg-[#F1641E] text-white'
                            : 'border-neutral-300 bg-white text-[#212121] hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/15 dark:bg-[#151518] dark:text-neutral-200'
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            favoriteKeySet.has(
                              `keyword:${(lastSearchedQuery || searchQuery).trim().toLowerCase()}`
                            )
                              ? 'fill-current'
                              : ''
                          }`}
                        />
                        <span>
                          {favoriteKeySet.has(
                            `keyword:${(lastSearchedQuery || searchQuery).trim().toLowerCase()}`
                          )
                            ? c.research.savedKeyword
                            : c.research.saveKeyword}
                        </span>
                      </button>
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
                      className="flex-1 rounded-full border border-neutral-200 bg-[#F5F5F5] px-4 py-2.5 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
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
                      value={listingAgeFilter}
                      onChange={(e) =>
                        setListingAgeFilter(
                          e.target.value as 'all' | '7' | '30' | '90' | '180' | '365' | '365+'
                        )
                      }
                      className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    >
                      <option value="all">{c.research.ageAll}</option>
                      <option value="7">{c.research.age7d}</option>
                      <option value="30">{c.research.age30d}</option>
                      <option value="90">{c.research.age90d}</option>
                      <option value="180">{c.research.age180d}</option>
                      <option value="365">{c.research.age365d}</option>
                      <option value="365+">{c.research.ageOld}</option>
                    </select>

                    <select
                      value={shopAgeFilter}
                      onChange={(e) =>
                        setShopAgeFilter(
                          e.target.value as 'all' | '90' | '180' | '365' | '730' | '730+'
                        )
                      }
                      className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    >
                      <option value="all">{c.research.shopAgeAll}</option>
                      <option value="90">{c.research.shopAge90d}</option>
                      <option value="180">{c.research.shopAge180d}</option>
                      <option value="365">{c.research.shopAge365d}</option>
                      <option value="730">{c.research.shopAge730d}</option>
                      <option value="730+">{c.research.shopAgeOld}</option>
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(
                          e.target.value as
                            | 'relevant'
                            | 'views'
                            | 'favorites'
                            | 'fav_rate'
                            | 'price_asc'
                            | 'price_desc'
                            | 'newest'
                            | 'oldest'
                            | 'newest_shop'
                            | 'oldest_shop'
                        )
                      }
                      className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    >
                      <option value="relevant">{c.research.sortRelevant}</option>
                      <option value="views">{c.research.sortViews}</option>
                      <option value="favorites">{c.research.sortFavorites}</option>
                      <option value="fav_rate">{c.research.sortFavRate}</option>
                      <option value="price_asc">{c.research.sortPriceAsc}</option>
                      <option value="price_desc">{c.research.sortPriceDesc}</option>
                      <option value="newest">{c.research.sortNewest}</option>
                      <option value="oldest">{c.research.sortOldest}</option>
                      <option value="newest_shop">{c.research.sortNewestShop}</option>
                      <option value="oldest_shop">{c.research.sortOldestShop}</option>
                    </select>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetSearchFilters}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-600 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-300"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>{c.research.resetFilters}</span>
                      </button>
                    )}

                    {searchListings.length > 0 && (
                      <span className="ml-auto font-mono text-[11px] font-semibold text-neutral-500 tabular-nums">
                        {c.research.showingCount}: {filteredSearchListings.length} / {searchListings.length}
                      </span>
                    )}
                  </div>
                </form>

                {/* Personal Recent Analyses */}
                <EtsyHistoryPanel
                  items={historyItems}
                  loading={historyLoading}
                  locale={uiLocale}
                  intlLocale={intlLocale}
                  onOpen={openHistoryEntry}
                  onDelete={deleteHistoryEntry}
                />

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
                        <AnimatedCounter value={searchListings.length} format={fmtInt} />
                      </div>
                    </div>
                    <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                      <div className="text-xs text-neutral-500">{c.research.marketAvgPrice}</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[#F1641E] tabular-nums">
                        <AnimatedCounter value={marketAvgPrice} prefix="$" decimals={2} />
                      </div>
                    </div>
                    <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                      <div className="text-xs text-neutral-500">{c.research.marketAvgViews}</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                        <AnimatedCounter value={marketAvgViews} format={fmtInt} />
                      </div>
                    </div>
                    <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                      <div className="text-xs text-neutral-500">{c.research.marketAvgFavs}</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                        <AnimatedCounter value={marketAvgFavs} format={fmtInt} />
                      </div>
                    </div>
                  </div>
                )}

                {searchError && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                    {searchError}
                  </div>
                )}

                {/* 4-Column Listings Grid */}
                {pagedListings.length === 0 ? (
                  <div className="flex items-center justify-center p-8">
                    <div className="max-w-md rounded-xl border border-neutral-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151518]">
                      <p className="mb-2 text-sm font-bold text-[#212121] dark:text-white">
                        {c.research.noResultsTitle}
                      </p>
                      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                        {searchListings.length > 0 && hasActiveFilters
                          ? c.research.noFilteredResultsDesc
                          : c.research.noResultsDesc}
                      </p>
                      {searchListings.length > 0 && hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetSearchFilters}
                          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{c.research.resetFilters}</span>
                        </button>
                      )}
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

                                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500 tabular-nums dark:text-neutral-400">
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
                                  {resolveListingAgeDays(item) !== null && (
                                    <span className="inline-flex items-center gap-0.5 font-mono text-[11px] text-neutral-400">
                                      · <Clock className="h-3 w-3" /> {resolveListingAgeDays(item)}
                                      {c.research.ageDayUnit}
                                    </span>
                                  )}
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
                                      image_url: item.image_url,
                                      views: item.views,
                                      num_favorers: item.num_favorers,
                                    })
                                  }
                                  className={`flex flex-1 items-center justify-center gap-1 rounded-full border py-1.5 text-xs font-bold transition ${
                                    isFollowed
                                      ? 'border-[#F1641E] bg-[#F1641E] text-white'
                                      : 'border-neutral-300 text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/15 dark:text-neutral-300 dark:hover:border-white dark:hover:text-white'
                                  }`}
                                >
                                  <Heart className={`h-3 w-3 ${isFollowed ? 'fill-current' : ''}`} />
                                  <span>{isFollowed ? c.research.following : c.research.followAdd}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openListingDetail(item)}
                                  className="rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-100 hover:text-[#212121] dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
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
                                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white'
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

            {/* 5b. OPPORTUNITY & WINNER RADAR */}
            {activeView === 'winner-radar' && (
              <EtsyWinnerRadarView
                locale={uiLocale}
                onInspectListing={(listingId) => void runListingLookup(String(listingId))}
                onInspectKeyword={(kw) => void runKeywordSearch(kw, 'keyword-analysis')}
                onInspectShop={(shopName) => void runShopLookup(shopName)}
                onBridgeToStudio={(opts) => {
                  if (opts.mode === 'clone') {
                    setAiPrompt(opts.niche);
                    setAiTitle(opts.title);
                    setAiTagsText(opts.tags.slice(0, 13).join(', '));
                    updatePipelineDraft({
                      niche: opts.niche,
                      title: opts.title,
                      tags: opts.tags.slice(0, 13),
                      priceUsd: opts.priceUsd,
                    });
                    setActiveView('ai-clone');
                  } else {
                    useNicheInPipeline({
                      niche: opts.niche,
                      title: opts.title,
                      tags: opts.tags.slice(0, 13),
                      priceUsd: opts.priceUsd,
                    });
                  }
                }}
              />
            )}

            {/* 5c. CHROME EXTENSION BRIDGE */}
            {activeView === 'chrome-extension' && (
              <EtsyExtensionView locale={uiLocale} />
            )}

            {/* 7. LISTING ANALYSIS & RICH DETAIL VIEW */}
            {activeView === 'listing-analysis' && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{c.research.backBtn}</span>
                  </button>
                  <div>
                    <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                      <List className="h-6 w-6 text-[#F1641E]" />
                      <span>{c.research.listingTitle}</span>
                    </h1>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {c.research.listingSub}
                    </p>
                  </div>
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
                    className="flex-1 rounded-full border border-neutral-200 bg-[#F5F5F5] px-4 py-2.5 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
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

                {selectedListing ? (
                  <EtsyListingDetailView
                    listing={selectedListing}
                    loadingFull={listingHydrating}
                    locale={uiLocale}
                    intlLocale={intlLocale}
                    isListingFavorited={favoriteKeySet.has(`listing:${selectedListing.listing_id}`)}
                    isShopFavorited={Boolean(
                      selectedListing.shop_id && favoriteKeySet.has(`shop:${selectedListing.shop_id}`)
                    )}
                    favoriteTagSet={favoriteKeySet}
                    copiedKey={copiedKey}
                    onCopy={handleCopy}
                    onBack={handleGoBack}
                    onToggleFavoriteListing={() =>
                      toggleFavorite(
                        'listing',
                        String(selectedListing.listing_id),
                        selectedListing.title,
                        {
                          price: selectedListing.price,
                          currency: selectedListing.currency_code,
                          url: selectedListing.url,
                          image_url: selectedListing.image_url,
                          views: selectedListing.views,
                          num_favorers: selectedListing.num_favorers,
                        }
                      )
                    }
                    onToggleFavoriteShop={() => {
                      if (!selectedListing.shop_id || !selectedListing.shop_name) return;
                      toggleFavorite(
                        'shop',
                        String(selectedListing.shop_id),
                        selectedListing.shop_name,
                        {
                          shop_name: selectedListing.shop_name,
                          sales: selectedListing.shop_sales ?? null,
                          image_url: selectedListing.shop_icon_url ?? null,
                        }
                      );
                    }}
                    onToggleFavoriteTag={(tag) =>
                      toggleFavorite('keyword', tag.toLowerCase(), tag)
                    }
                    onSearchTag={(tag) => runKeywordSearch(tag, 'keyword-analysis')}
                    onOpenShop={(shopName) => runShopLookup(shopName)}
                    onSendToPipeline={() =>
                      useNicheInPipeline({
                        niche: selectedListing.title,
                        title: selectedListing.title,
                        tags: selectedListing.tags,
                        description: selectedListing.description.slice(0, 3000),
                        priceUsd: selectedListing.price,
                      })
                    }
                    onCloneAi={() =>
                      runAiStudio('clone', 'ai-clone', {
                        title: selectedListing.title,
                        tags: selectedListing.tags,
                        description: selectedListing.description.slice(0, 3000),
                      })
                    }
                    onAuditSeoAi={() => {
                      setMockupSubTab('ai');
                      runAiStudio('listing', 'ai-mockup', {
                        title: selectedListing.title,
                        tags: selectedListing.tags,
                        description: selectedListing.description.slice(0, 3000),
                      });
                    }}
                    pipelineBtnLabel={uc.pipeline.setNicheBtn}
                  />
                ) : (
                  <>
                    <EtsyHistoryPanel
                      items={historyItems}
                      loading={historyLoading}
                      locale={uiLocale}
                      intlLocale={intlLocale}
                      onOpen={openHistoryEntry}
                      onDelete={deleteHistoryEntry}
                    />
                    <EtsyProfitCalculator locale={uiLocale} />
                  </>
                )}
              </div>
            )}

            {/* 8. SHOP ANALYSIS */}
            {activeView === 'shop-analysis' && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{c.research.backBtn}</span>
                  </button>
                  <div>
                    <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
                      <Store className="h-6 w-6 text-[#F1641E]" />
                      <span>{c.research.shopTitle}</span>
                    </h1>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {c.research.shopSub}
                    </p>
                  </div>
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
                    className="flex-1 rounded-full border border-neutral-200 bg-[#F5F5F5] px-4 py-2.5 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
                  />
                  <button
                    type="submit"
                    disabled={shopSearching || !shopLookupQuery.trim()}
                    className="rounded-full bg-[#F1641E] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                  >
                    {shopSearching ? c.research.analyzingBtn : c.research.analyzeBtn}
                  </button>
                </form>

                <EtsyHistoryPanel
                  items={historyItems}
                  loading={historyLoading}
                  locale={uiLocale}
                  intlLocale={intlLocale}
                  onOpen={openHistoryEntry}
                  onDelete={deleteHistoryEntry}
                />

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
                          {shopResult.title && (
                            <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-300">
                              {shopResult.title}
                            </p>
                          )}
                          <p className="mt-0.5 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                            {fmtInt(shopResult.transaction_sold_count)} {c.research.shopSales} ·{' '}
                            {fmtInt(shopResult.listing_active_count)} {c.research.shopListings} ·{' '}
                            {shopResult.review_average.toFixed(1)}★ (
                            {fmtInt(shopResult.review_count)})
                            {shopResult.country_iso ? ` · ${shopResult.country_iso}` : ''}
                            {shopResult.created_timestamp && shopResult.created_timestamp > 0
                              ? ` · ${c.research.shopAgeLabel}: ${Math.max(
                                  1,
                                  Math.floor(
                                    (Math.floor(Date.now() / 1000) - shopResult.created_timestamp) /
                                      86400
                                  )
                                )}${c.research.ageDayUnit}`
                              : ''}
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
                                image_url: shopResult.icon_url,
                              }
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                            favoriteKeySet.has(`shop:${shopResult.shop_id}`)
                              ? 'border-[#F1641E] bg-[#F1641E] text-white'
                              : 'border-neutral-200 text-neutral-700 hover:border-[#F1641E] dark:border-white/10 dark:text-neutral-200'
                          }`}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${
                              favoriteKeySet.has(`shop:${shopResult.shop_id}`) ? 'fill-current' : ''
                            }`}
                          />
                          <span>
                            {favoriteKeySet.has(`shop:${shopResult.shop_id}`)
                              ? c.research.following
                              : c.research.followShop}
                          </span>
                        </button>
                        {shopResult.url && (
                          <a
                            href={shopResult.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:border-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{c.research.openEtsy}</span>
                          </a>
                        )}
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

                    {/* Filter & Sort Bar for Shop Listings */}
                    {shopListings.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#151518]">
                        <select
                          value={shopFilterType}
                          onChange={(e) =>
                            setShopFilterType(e.target.value as 'all' | 'digital' | 'physical')
                          }
                          className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                        >
                          <option value="all">{c.research.productAll}</option>
                          <option value="digital">{c.research.productDigital}</option>
                          <option value="physical">{c.research.productPhysical}</option>
                        </select>
                        <select
                          value={shopListingAgeFilter}
                          onChange={(e) =>
                            setShopListingAgeFilter(
                              e.target.value as 'all' | '7' | '30' | '90' | '180' | '365' | '365+'
                            )
                          }
                          className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                        >
                          <option value="all">{c.research.ageAll}</option>
                          <option value="7">{c.research.age7d}</option>
                          <option value="30">{c.research.age30d}</option>
                          <option value="90">{c.research.age90d}</option>
                          <option value="180">{c.research.age180d}</option>
                          <option value="365">{c.research.age365d}</option>
                          <option value="365+">{c.research.ageOld}</option>
                        </select>
                        <select
                          value={shopSortBy}
                          onChange={(e) =>
                            setShopSortBy(
                              e.target.value as
                                | 'relevant'
                                | 'views'
                                | 'favorites'
                                | 'fav_rate'
                                | 'price_asc'
                                | 'price_desc'
                                | 'newest'
                                | 'oldest'
                            )
                          }
                          className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                        >
                          <option value="relevant">{c.research.sortRelevant}</option>
                          <option value="views">{c.research.sortViews}</option>
                          <option value="favorites">{c.research.sortFavorites}</option>
                          <option value="fav_rate">{c.research.sortFavRate}</option>
                          <option value="price_asc">{c.research.sortPriceAsc}</option>
                          <option value="price_desc">{c.research.sortPriceDesc}</option>
                          <option value="newest">{c.research.sortNewest}</option>
                          <option value="oldest">{c.research.sortOldest}</option>
                        </select>
                        <span className="ml-auto font-mono text-[11px] font-semibold text-neutral-500 tabular-nums">
                          {c.research.showingCount}: {filteredShopListings.length} / {shopListings.length}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                      {filteredShopListings.map((item) => {
                        const isFollowed = favoriteKeySet.has(`listing:${item.listing_id}`);
                        return (
                          <div
                            key={item.listing_id}
                            className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:border-[#F1641E] dark:border-white/10 dark:bg-[#151518]"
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
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                                  {c.research.noImage}
                                </div>
                              )}
                            </button>
                            <div className="flex flex-1 flex-col justify-between gap-2 p-4">
                              <button
                                type="button"
                                onClick={() => openListingDetail(item)}
                                className="text-left hover:underline"
                              >
                                <h3 className="line-clamp-2 text-xs font-bold text-[#212121] dark:text-white">
                                  {item.title}
                                </h3>
                              </button>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 tabular-nums">
                                <span>{c.research.views}: {fmtInt(item.views)}</span>
                                <span>·</span>
                                <span>{c.research.favs}: {fmtInt(item.num_favorers)}</span>
                                {resolveListingAgeDays(item) !== null && (
                                  <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-neutral-400">
                                    · <Clock className="h-2.5 w-2.5" /> {resolveListingAgeDays(item)}
                                    {c.research.ageDayUnit}
                                  </span>
                                )}
                              </div>
                              <div className="font-mono text-sm font-bold text-[#F1641E] tabular-nums">
                                {item.currency_code} {item.price.toFixed(2)}
                              </div>
                              <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5 dark:border-white/10">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleFavorite('listing', String(item.listing_id), item.title, {
                                      price: item.price,
                                      currency: item.currency_code,
                                      url: item.url,
                                      image_url: item.image_url,
                                      views: item.views,
                                      num_favorers: item.num_favorers,
                                    })
                                  }
                                  className={`flex flex-1 items-center justify-center gap-1 rounded-full border py-1.5 text-[11px] font-bold transition ${
                                    isFollowed
                                      ? 'border-[#F1641E] bg-[#F1641E] text-white'
                                      : 'border-neutral-300 text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/15 dark:text-neutral-300'
                                  }`}
                                >
                                  <Heart className={`h-3 w-3 ${isFollowed ? 'fill-current' : ''}`} />
                                  <span>{isFollowed ? c.research.following : c.research.followAdd}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openListingDetail(item)}
                                  className="rounded-full border border-neutral-200 px-3 py-1.5 text-[11px] font-semibold text-neutral-600 hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-300"
                                >
                                  {c.research.moreBtn} &rsaquo;
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {shopResult && (
                  <EtsyShopIntelPanels
                    shop={shopResult}
                    locale={uiLocale}
                    intlLocale={intlLocale}
                    onOpenListing={openListingDetail}
                  />
                )}
              </div>
            )}

            {/* 9. DESIGN TOOLS STUDIO */}
            {activeView === 'tools-studio' && unifiedData && (
              <EtsyToolsStudioView
                locale={uiLocale}
                tools={unifiedData.toolsData.tools}
                toolsCopy={unifiedData.toolsData.copy}
                activeNiche={pipelineDraft.niche}
                selectedToolSlug={pipelineDraft.selectedToolSlug}
                onSelectToolSlug={(slug) => updatePipelineDraft({ selectedToolSlug: slug })}
                onNavigateView={setActiveView}
                savingDesign={savingDesign}
                onSaveArtwork={(dataUrl) => {
                  updatePipelineDraft({ designImageDataUrl: dataUrl });
                  void savePipelineDesign({ designImageDataUrl: dataUrl }, 'studio', false);
                }}
                onSendArtworkToMockup={(dataUrl) => {
                  updatePipelineDraft({ designImageDataUrl: dataUrl });
                  void savePipelineDesign({ designImageDataUrl: dataUrl }, 'studio', true);
                  setMockupSubTab('composer');
                  setStatusMessage({ tone: 'success', text: uc.toolsStudio.capturedToast });
                  setActiveView('ai-mockup');
                }}
                savedDesignsSlot={
                  <EtsyMyDesignsPanel
                    locale={uiLocale}
                    refreshTrigger={designsRefreshKey}
                    activeDesignId={pipelineDraft.designId}
                    onLoadDesign={handleLoadSavedDesign}
                  />
                }
              />
            )}

            {/* 10. LISTING SEO & ETSY AUTO-PUBLISH (Steps 4-5) */}
            {activeView === 'ai-listing' && (
              <EtsyListingPublishView
                locale={uiLocale}
                returnRoute={returnRoute}
                isConnected={Boolean(conn)}
                etsyApiConfigured={workspace.etsyApiConfigured}
                draft={pipelineDraft}
                onUpdateDraft={updatePipelineDraft}
                onNavigateView={setActiveView}
                savingDraft={savingDesign}
                onSaveDraft={() => void savePipelineDesign(undefined, 'manual', false)}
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
                    locale={uiLocale}
                    niche={pipelineDraft.niche}
                    designImageDataUrl={pipelineDraft.designImageDataUrl}
                    savedMockupDataUrl={pipelineDraft.mockupImageDataUrl}
                    onUpdateDesignImage={(dataUrl) =>
                      updatePipelineDraft({ designImageDataUrl: dataUrl })
                    }
                    onSaveMockupAndContinue={(mockupDataUrl) => {
                      updatePipelineDraft({ mockupImageDataUrl: mockupDataUrl });
                      void savePipelineDesign({ mockupImageDataUrl: mockupDataUrl }, 'mockup', true);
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
                          className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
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
                              className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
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
                              className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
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
                          className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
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
                        locale={uiLocale}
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
                locale={uiLocale}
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
