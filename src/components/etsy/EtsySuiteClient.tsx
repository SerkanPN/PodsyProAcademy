'use client';

import { useState } from 'react';
import {
  Bookmark,
  Calculator,
  Check,
  Copy,
  ExternalLink,
  Eye,
  Heart,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Trash2,
  Unplug,
} from 'lucide-react';
import type { EtsySuiteWorkspaceData } from '@/lib/etsy/server';
import { formatMoneyFromUsd, getIntlLocale, type GeoPricing } from '@/lib/geo';
import type {
  EtsyAiHistoryItem,
  EtsyFavoriteItem,
  EtsyPodProviderItem,
} from '@/lib/types';
import { ETSY_COPY, type EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import { EtsyProfitCalculator } from '@/components/etsy/EtsyProfitCalculator';

export type EtsyTabKey = 'shop' | 'research' | 'ai' | 'calculator' | 'fulfillment' | 'favorites';
export type AiModeKey = 'listing' | 'keyword' | 'idea' | 'clone' | 'shop' | 'report';

interface EtsySearchListing {
  listing_id: number;
  title: string;
  description: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  quantity: number;
  listing_type: string;
  tags: string[];
  url: string;
  image_url: string | null;
  shop_id: number | null;
  shop_name: string | null;
}

interface EtsySearchShop {
  shop_id: number;
  shop_name: string;
  title: string | null;
  url: string | null;
  icon_url: string | null;
  transaction_sold_count: number;
  listing_active_count: number;
  review_count: number;
  review_average: number;
  currency_code: string;
}

interface EtsySuiteClientProps {
  initialWorkspace: EtsySuiteWorkspaceData;
  locale: EtsyCopyLocale;
  geoPricing: GeoPricing;
  initialTab?: EtsyTabKey;
  connectedNotice?: boolean;
  oauthError?: string | null;
}

export function EtsySuiteClient({
  initialWorkspace,
  locale,
  geoPricing,
  initialTab = 'shop',
  connectedNotice = false,
  oauthError = null,
}: EtsySuiteClientProps) {
  const c = ETSY_COPY[locale];
  const intlLocale = getIntlLocale(locale);

  const [workspace, setWorkspace] = useState<EtsySuiteWorkspaceData>(initialWorkspace);
  const [activeTab, setActiveTab] = useState<EtsyTabKey>(initialTab);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(
    connectedNotice
      ? { tone: 'success', text: c.connectedToast }
      : oauthError
        ? { tone: 'error', text: oauthError }
        : null
  );

  // Shop Sync State
  const [syncing, setSyncing] = useState(false);

  // Market Research State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'all' | 'shop'>('all');
  const [productType, setProductType] = useState<'all' | 'digital' | 'physical'>('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'relevant' | 'views' | 'favorites' | 'price_asc' | 'price_desc'>('relevant');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchShop, setSearchShop] = useState<EtsySearchShop | null>(null);
  const [searchListings, setSearchListings] = useState<EtsySearchListing[]>([]);

  // AI Studio State
  const [aiMode, setAiMode] = useState<AiModeKey>('listing');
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

  // Calculator Pre-fill State
  const [calcPrice, setCalcPrice] = useState<number | undefined>(undefined);
  const [calcLabel, setCalcLabel] = useState<string | undefined>(undefined);

  // POD Providers State
  const [podProvider, setPodProvider] = useState<'printify' | 'printful' | 'gelato' | 'custom'>('printify');
  const [podLabel, setPodLabel] = useState('');
  const [podApiKey, setPodApiKey] = useState('');
  const [podSaving, setPodSaving] = useState(false);

  // Favorites Filter
  const [favFilter, setFavFilter] = useState<'all' | 'keyword' | 'listing' | 'shop'>('all');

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

  const favoriteKeySet = new Set(
    workspace.favorites.map((f) => `${f.item_type}:${f.item_key}`)
  );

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
        setStatusMessage({ tone: 'success', text: c.connectedToast });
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

  async function runSearch(overrideQuery?: string, overrideType?: 'all' | 'shop') {
    const q = (overrideQuery ?? searchQuery).trim();
    if (!q) return;
    if (overrideQuery !== undefined) setSearchQuery(overrideQuery);
    if (overrideType !== undefined) setSearchType(overrideType);

    setSearching(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const params = new URLSearchParams({
        q,
        type: overrideType ?? searchType,
        product_type: productType,
        sort: sortBy,
      });
      if (minPrice.trim()) params.set('min_price', minPrice.trim());
      if (maxPrice.trim()) params.set('max_price', maxPrice.trim());

      const res = await fetch(`/api/etsy/search?${params.toString()}`, { cache: 'no-store' });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        shop?: EtsySearchShop | null;
        listings?: EtsySearchListing[];
      };

      if (!res.ok) {
        setSearchError(
          data.error === 'ETSY_API_KEY_MISSING'
            ? c.etsyApiBanner
            : data.error || data.message || 'Search failed'
        );
        setSearchShop(null);
        setSearchListings([]);
      } else {
        setSearchShop(data.shop || null);
        setSearchListings(data.listings || []);
      }
    } catch {
      setSearchError('Network error during Etsy search.');
    } finally {
      setSearching(false);
    }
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

  async function runAiStudio(overrides?: Partial<{
    mode: AiModeKey;
    prompt: string;
    title: string;
    tags: string[];
    description: string;
    shopName: string;
    shopTitle: string;
  }>) {
    const targetMode = overrides?.mode ?? aiMode;
    if (overrides?.mode) setAiMode(overrides.mode);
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
    setActiveTab('ai');

    try {
      const res = await fetch('/api/etsy/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: targetMode,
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
        ok?: boolean;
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
          studio_type: json.studio_type || targetMode,
          prompt: json.prompt || targetMode,
          result_json: json.result,
          created_at: json.created_at || new Date().toISOString(),
        };
        setWorkspace((prev) => ({
          ...prev,
          aiHistory: [newEntry, ...prev.aiHistory].slice(0, 15),
        }));
      }
    } catch {
      setAiError('Network error calling Gemini AI.');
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
        ok?: boolean;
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
            ...prev.podProviders.filter((p) => p.id !== data.provider!.id && p.provider !== data.provider!.provider),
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

  const conn = workspace.connection;
  const filteredFavorites =
    favFilter === 'all'
      ? workspace.favorites
      : workspace.favorites.filter((f) => f.item_type === favFilter);

  const tabItems: Array<{ key: EtsyTabKey; label: string; icon: React.ReactNode }> = [
    { key: 'shop', label: c.tabs.shop, icon: <Store className="h-3.5 w-3.5" /> },
    { key: 'research', label: c.tabs.research, icon: <Search className="h-3.5 w-3.5" /> },
    { key: 'ai', label: c.tabs.ai, icon: <Sparkles className="h-3.5 w-3.5" /> },
    { key: 'calculator', label: c.tabs.calculator, icon: <Calculator className="h-3.5 w-3.5" /> },
    { key: 'fulfillment', label: c.tabs.fulfillment, icon: <Package className="h-3.5 w-3.5" /> },
    { key: 'favorites', label: c.tabs.favorites, icon: <Bookmark className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F5F5F5] px-4 py-8 sm:px-6 lg:px-8 dark:bg-[#0E0E10]">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Clean Header */}
        <div className="border-b border-neutral-200 pb-6 dark:border-white/10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#F1641E] uppercase">
            <Store className="h-3.5 w-3.5" />
            <span>{c.eyebrow}</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
            {c.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
            {c.subtitle}
          </p>
        </div>

        {/* Status / Setup Banners */}
        {!workspace.suiteReady && (
          <div className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            {c.migrationBanner}
          </div>
        )}

        {!workspace.etsyApiConfigured && (
          <div className="rounded-xl border border-neutral-300/80 bg-white px-4 py-3 text-xs font-medium text-neutral-700 dark:border-white/15 dark:bg-[#151518] dark:text-neutral-300">
            {c.etsyApiBanner}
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

        {/* Workspace Module Navigation */}
        <div
          role="tablist"
          aria-label="Etsy Suite sections"
          className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-1.5 dark:border-white/10 dark:bg-[#151518]"
        >
          {tabItems.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selected
                    ? 'bg-[#F1641E] text-white'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#212121] dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: MY SHOP & ORDERS */}
        {activeTab === 'shop' && (
          <div className="space-y-6">
            {!conn ? (
              <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]">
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
                    href={`/api/etsy/auth?locale=${locale}`}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white transition ${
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
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#151518]">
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
                        className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/10"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Etsy</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleSyncShop}
                      disabled={syncing}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                      <span>{syncing ? c.shop.syncingBtn : c.shop.syncBtn}</span>
                    </button>
                    {conn.etsy_connection_status !== 'CONNECTED' && (
                      <a
                        href={`/api/etsy/auth?locale=${locale}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#F1641E] px-3.5 py-2 text-xs font-semibold text-[#F1641E]"
                      >
                        {c.shop.reconnectBtn}
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-600 hover:border-rose-300 hover:text-rose-600 dark:border-white/10 dark:text-neutral-400"
                    >
                      <Unplug className="h-3.5 w-3.5" />
                      <span>{c.shop.disconnectBtn}</span>
                    </button>
                  </div>
                </div>

                {/* Shop KPI Strip */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                    <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                      <span>{c.shop.kpiSales}</span>
                      <ShoppingBag className="h-4 w-4 text-neutral-400" />
                    </div>
                    <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                      {fmtInt(conn.transaction_sold_count)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                    <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                      <span>{c.shop.kpiListings}</span>
                      <Store className="h-4 w-4 text-neutral-400" />
                    </div>
                    <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                      {fmtInt(conn.listing_active_count)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                    <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                      <span>{c.shop.kpiRevenue}</span>
                      <Calculator className="h-4 w-4 text-[#F1641E]" />
                    </div>
                    <p className="mt-2 font-mono text-2xl font-bold text-[#212121] tabular-nums dark:text-white">
                      {fmtMoney(Number(conn.total_synced_revenue_usd || 0))}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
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

            {/* Synced Orders Table */}
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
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
                        <tr key={rec.id} className="hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]">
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

        {/* TAB 2: MARKET RESEARCH */}
        {activeTab === 'research' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runSearch();
                }}
                className="space-y-3"
              >
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={c.research.searchPlaceholder}
                      className="w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] py-2.5 pr-4 pl-10 text-xs font-medium text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searching || !searchQuery.trim()}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>{searching ? c.research.searchingBtn : c.research.searchBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!searchQuery.trim()}
                    onClick={() =>
                      runAiStudio({ mode: 'keyword', prompt: searchQuery.trim() })
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#212121] transition hover:bg-neutral-50 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
                    <span>{c.research.aiKeywordBtn}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={searchType}
                    onChange={(e) => setSearchType(e.target.value as 'all' | 'shop')}
                    className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  >
                    <option value="all">{c.research.typeAll}</option>
                    <option value="shop">{c.research.typeShop}</option>
                  </select>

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
            </div>

            {searchError && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                {searchError}
              </div>
            )}

            {searchShop && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#151518]">
                <div className="flex items-center gap-3.5">
                  {searchShop.icon_url && (
                    <img
                      src={searchShop.icon_url}
                      alt={searchShop.shop_name}
                      className="h-12 w-12 rounded-xl border border-neutral-200 object-cover dark:border-white/10"
                    />
                  )}
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                      {searchShop.shop_name}
                    </h3>
                    <p className="mt-0.5 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                      {fmtInt(searchShop.transaction_sold_count)} {c.research.shopSales} ·{' '}
                      {fmtInt(searchShop.listing_active_count)} {c.research.shopListings} ·{' '}
                      {searchShop.review_average.toFixed(1)}★ ({fmtInt(searchShop.review_count)})
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      toggleFavorite('shop', String(searchShop.shop_id), searchShop.shop_name, {
                        shop_name: searchShop.shop_name,
                        sales: searchShop.transaction_sold_count,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>
                      {favoriteKeySet.has(`shop:${searchShop.shop_id}`)
                        ? c.research.saved
                        : c.research.saveShop}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runAiStudio({
                        mode: 'shop',
                        shopName: searchShop.shop_name,
                        shopTitle: searchShop.title || '',
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#212121] px-3.5 py-2 text-xs font-semibold text-white dark:bg-white dark:text-[#111113]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{c.research.auditShopAi}</span>
                  </button>
                </div>
              </div>
            )}

            {!hasSearched && searchListings.length === 0 ? (
              <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-14 text-center text-xs text-neutral-500 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-400">
                {c.research.emptyPrompt}
              </div>
            ) : hasSearched && !searching && !searchError && searchListings.length === 0 ? (
              <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-14 text-center text-xs text-neutral-500 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-400">
                {c.research.noResults}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {searchListings.map((item) => {
                  const isSaved = favoriteKeySet.has(`listing:${item.listing_id}`);
                  return (
                    <div
                      key={item.listing_id}
                      className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]"
                    >
                      <div>
                        {item.image_url && (
                          <img
                            src={item.image_url}
                            alt={item.title}
                            className="h-44 w-full rounded-xl border border-neutral-200 object-cover dark:border-white/10"
                          />
                        )}
                        <div className="mt-3 flex items-start justify-between gap-2">
                          <h3 className="line-clamp-2 text-xs font-bold leading-snug text-[#212121] dark:text-white">
                            {item.title}
                          </h3>
                          <span className="shrink-0 font-mono text-sm font-bold text-[#F1641E] tabular-nums">
                            {item.price.toFixed(2)} {item.currency_code}
                          </span>
                        </div>
                        {item.shop_name && (
                          <p className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                            {item.shop_name} · {item.listing_type}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center gap-4 text-[11px] font-medium text-neutral-600 tabular-nums dark:text-neutral-400">
                          <span className="inline-flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" />
                            {fmtInt(item.views)} {c.research.views}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart className="h-3.5 w-3.5" />
                            {fmtInt(item.num_favorers)} {c.research.favs}
                          </span>
                        </div>
                        {item.tags.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {item.tags.slice(0, 6).map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => toggleFavorite('keyword', tag.toLowerCase(), tag)}
                                title="Click to save tag to Favorites"
                                className="rounded-md bg-[#F5F5F5] px-2 py-0.5 text-[11px] font-medium text-neutral-700 hover:bg-[#FFF1EB] hover:text-[#C94B0F] dark:bg-white/[0.06] dark:text-neutral-300"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-3 dark:border-white/5">
                        <button
                          type="button"
                          onClick={() => {
                            setCalcPrice(item.price);
                            setCalcLabel(item.title.slice(0, 60));
                            setActiveTab('calculator');
                          }}
                          className="rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200"
                        >
                          {c.research.sendCalc}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runAiStudio({
                              mode: 'clone',
                              title: item.title,
                              tags: item.tags,
                              description: item.description.slice(0, 3000),
                            })
                          }
                          className="rounded-lg bg-[#212121] px-2.5 py-1.5 text-[11px] font-semibold text-white dark:bg-white dark:text-[#111113]"
                        >
                          {c.research.sendAi}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleFavorite('listing', String(item.listing_id), item.title, {
                              price: item.price,
                              currency: item.currency_code,
                              url: item.url,
                            })
                          }
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                            isSaved
                              ? 'border-[#F1641E] bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                              : 'border-neutral-200 text-neutral-700 dark:border-white/10 dark:text-neutral-200'
                          }`}
                        >
                          {isSaved ? c.research.saved : c.research.saveListing}
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={c.research.openEtsy}
                          className="ml-auto rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AI STUDIO */}
        {activeTab === 'ai' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {(
                    Object.keys(c.ai.modes) as Array<AiModeKey>
                  ).map((modeKey) => (
                    <button
                      key={modeKey}
                      type="button"
                      onClick={() => setAiMode(modeKey)}
                      className={`rounded-xl px-2.5 py-2 text-[11px] font-semibold transition ${
                        aiMode === modeKey
                          ? 'bg-[#212121] text-white dark:bg-white dark:text-[#111113]'
                          : 'bg-[#F5F5F5] text-neutral-700 hover:bg-neutral-200/70 dark:bg-white/[0.04] dark:text-neutral-300'
                      }`}
                    >
                      {c.ai.modes[modeKey]}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAiStudio();
                  }}
                  className="mt-4 space-y-3"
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
                      className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    />
                  </div>

                  {(aiMode === 'listing' || aiMode === 'clone') && (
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
                          className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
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
                          className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                        />
                      </div>
                    </>
                  )}

                  {aiMode === 'shop' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          {c.ai.shopNameLabel}
                        </label>
                        <input
                          type="text"
                          value={aiShopName}
                          onChange={(e) => setAiShopName(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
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
                          className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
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
                      className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    />
                  </div>

                  {aiError && (
                    <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                      {aiError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{aiLoading ? c.ai.generatingBtn : c.ai.generateBtn}</span>
                  </button>
                </form>
              </div>

              {/* Saved AI History */}
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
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
                        onClick={() => {
                          setAiMode(h.studio_type);
                          setAiResult(h.result_json);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-[#F5F5F5] dark:hover:bg-white/[0.04]"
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

            {/* AI Structured Result Panel */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-7 dark:border-white/10 dark:bg-[#151518]">
              {!aiResult ? (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-xs text-neutral-500 dark:text-neutral-400">
                  <Sparkles className="mb-3 h-8 w-8 text-neutral-300 dark:text-neutral-600" />
                  <p>{c.ai.promptPlaceholder}</p>
                </div>
              ) : (
                <AiResultView
                  result={aiResult}
                  copyLabels={{ copy: c.ai.copy, copied: c.ai.copied }}
                  labels={c.ai}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PROFIT CALCULATOR */}
        {activeTab === 'calculator' && (
          <EtsyProfitCalculator
            locale={locale}
            initialPriceUsd={calcPrice}
            initialLabel={calcLabel}
          />
        )}

        {/* TAB 5: POD PROVIDERS & FULFILLMENT */}
        {activeTab === 'fulfillment' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-5 dark:border-white/10 dark:bg-[#151518]">
              <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                {c.fulfillment.providersTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                {c.fulfillment.providersDesc}
              </p>

              <form onSubmit={handleSavePodProvider} className="mt-4 space-y-3">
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
                    className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs font-semibold text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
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
                    className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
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
                    className="mt-1 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 font-mono text-xs text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={podSaving || !podApiKey.trim()}
                  className="w-full rounded-xl bg-[#F1641E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-50"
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
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.03]"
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
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTogglePodActive(prov)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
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
                          className="rounded-lg p-1.5 text-neutral-500 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-7 dark:border-white/10 dark:bg-[#151518]">
              <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                {c.fulfillment.queueTitle}
              </h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                {c.fulfillment.queueDesc}
              </p>

              {workspace.receipts.length === 0 ? (
                <div className="mt-8 rounded-xl border border-dashed border-neutral-200 p-8 text-center text-xs text-neutral-500 dark:border-white/10">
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
        )}

        {/* TAB 6: SAVED FAVORITES */}
        {activeTab === 'favorites' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { k: 'all', label: c.favorites.filterAll },
                  { k: 'keyword', label: c.favorites.filterKeyword },
                  { k: 'listing', label: c.favorites.filterListing },
                  { k: 'shop', label: c.favorites.filterShop },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  type="button"
                  onClick={() => setFavFilter(f.k)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    favFilter === f.k
                      ? 'bg-[#212121] text-white dark:bg-white dark:text-[#111113]'
                      : 'border border-neutral-200 bg-white text-neutral-600 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredFavorites.length === 0 ? (
              <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-12 text-center text-xs text-neutral-500 dark:border-white/10 dark:bg-[#151518]">
                {c.favorites.empty}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-white/5 dark:border-white/10 dark:bg-[#151518]">
                {filteredFavorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#212121] dark:text-white">
                        {fav.title}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-neutral-500">
                        {fav.item_type.toUpperCase()} · {fav.item_key}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('research');
                          runSearch(
                            fav.item_type === 'shop'
                              ? String(fav.metadata_json?.shop_name || fav.title)
                              : fav.item_key,
                            fav.item_type === 'shop' ? 'shop' : 'all'
                          );
                        }}
                        className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200"
                      >
                        {c.favorites.researchBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFavoriteById(fav.id)}
                        className="rounded-lg p-1.5 text-neutral-500 hover:text-rose-600"
                        aria-label={c.favorites.deleteBtn}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AiResultView({
  result,
  copyLabels,
  labels,
  copiedKey,
  onCopy,
}: {
  result: Record<string, unknown>;
  copyLabels: { copy: string; copied: string };
  labels: (typeof ETSY_COPY)[EtsyCopyLocale]['ai'];
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
}) {
  const score =
    typeof result.seoScore === 'number'
      ? { label: labels.seoScore, value: result.seoScore }
      : typeof result.opportunityScore === 'number'
        ? { label: labels.oppScore, value: result.opportunityScore }
        : typeof result.brandScore === 'number'
          ? { label: labels.brandScore, value: result.brandScore }
          : null;

  const optimizedTitle =
    typeof result.optimizedTitle === 'string' ? result.optimizedTitle : null;
  const optimizedTags = Array.isArray(result.optimizedTags)
    ? result.optimizedTags.map(String)
    : Array.isArray(result.recommendedTags)
      ? result.recommendedTags.map(String)
      : null;
  const optimizedDescription =
    typeof result.optimizedDescription === 'string' ? result.optimizedDescription : null;
  const summaryText =
    typeof result.summary === 'string'
      ? result.summary
      : typeof result.positioningSummary === 'string'
        ? result.positioningSummary
        : typeof result.executiveSummary === 'string'
          ? result.executiveSummary
          : typeof result.originalityNote === 'string'
            ? result.originalityNote
            : null;

  const ideas = Array.isArray(result.ideas)
    ? (result.ideas as Array<Record<string, unknown>>)
    : null;

  const stringLists: Array<{ heading: string; items: string[] }> = [];
  const listFields: Array<[string, string]> = [
    ['strengths', labels.strengths],
    ['weaknesses', labels.weaknesses],
    ['conversionTips', labels.tips],
    ['longTailKeywords', labels.longTail],
    ['actionSteps', labels.actions],
    ['growthActions', labels.actions],
    ['topPriorities', labels.actions],
    ['weeklyChecklist', labels.tips],
    ['mockupAngles', labels.mockupAngles],
    ['differentiators', labels.strengths],
  ];

  for (const [key, heading] of listFields) {
    const val = result[key];
    if (Array.isArray(val) && val.length > 0) {
      stringLists.push({ heading, items: val.map(String) });
    }
  }

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3 dark:border-white/10">
        {typeof result.headline === 'string' || typeof result.nicheTheme === 'string' ? (
          <h3 className="font-display text-base font-bold text-[#212121] dark:text-white">
            {String(result.headline || result.nicheTheme)}
          </h3>
        ) : (
          <div className="font-semibold text-neutral-600 dark:text-neutral-300">
            {typeof result.recommendedTagline === 'string'
              ? result.recommendedTagline
              : 'Gemini AI Output'}
          </div>
        )}
        {score && (
          <span className="font-mono text-sm font-bold text-[#F1641E] tabular-nums">
            {score.label}: {score.value}/100
          </span>
        )}
      </div>

      {summaryText && (
        <p className="leading-relaxed text-neutral-700 dark:text-neutral-300">{summaryText}</p>
      )}

      {optimizedTitle && (
        <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase">
              {labels.optimizedTitle} ({optimizedTitle.length}/140)
            </span>
            <button
              type="button"
              onClick={() => onCopy('title', optimizedTitle)}
              className="inline-flex items-center gap-1 font-semibold text-[#F1641E]"
            >
              {copiedKey === 'title' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedKey === 'title' ? copyLabels.copied : copyLabels.copy}</span>
            </button>
          </div>
          <p className="mt-1.5 font-semibold text-[#212121] dark:text-white">{optimizedTitle}</p>
        </div>
      )}

      {optimizedTags && optimizedTags.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase">
              {labels.optimizedTags}
            </span>
            <button
              type="button"
              onClick={() => onCopy('tags', optimizedTags.join(', '))}
              className="inline-flex items-center gap-1 font-semibold text-[#F1641E]"
            >
              {copiedKey === 'tags' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedKey === 'tags' ? copyLabels.copied : copyLabels.copy}</span>
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {optimizedTags.map((tag, i) => (
              <span
                key={`${tag}-${i}`}
                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#212121] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
              >
                {tag}{' '}
                <span className="font-mono text-[10px] text-neutral-400">({tag.length})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {optimizedDescription && (
        <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase">
              {labels.optimizedDesc} ({optimizedDescription.length} chars)
            </span>
            <button
              type="button"
              onClick={() => onCopy('desc', optimizedDescription)}
              className="inline-flex items-center gap-1 font-semibold text-[#F1641E]"
            >
              {copiedKey === 'desc' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedKey === 'desc' ? copyLabels.copied : copyLabels.copy}</span>
            </button>
          </div>
          <p className="mt-2 whitespace-pre-wrap leading-relaxed text-neutral-700 dark:text-neutral-300">
            {optimizedDescription}
          </p>
        </div>
      )}

      {typeof result.recommendedAnnouncement === 'string' && (
        <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <p className="whitespace-pre-wrap leading-relaxed text-neutral-700 dark:text-neutral-300">
            {result.recommendedAnnouncement}
          </p>
        </div>
      )}

      {ideas && ideas.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-[11px] font-semibold tracking-wide text-neutral-500 uppercase">
            {labels.ideasHeading}
          </h4>
          {ideas.map((idea, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-[#212121] dark:text-white">
                  {String(idea.productTitle || '')}
                </div>
                <span className="shrink-0 font-mono font-bold text-[#F1641E]">
                  {String(idea.suggestedPriceUsd || '')}
                </span>
              </div>
              <p className="mt-1 text-neutral-600 dark:text-neutral-400">
                {String(idea.format || '')} · {String(idea.targetBuyer || '')}
              </p>
              <p className="mt-1.5 leading-relaxed text-neutral-700 dark:text-neutral-300">
                {String(idea.whyItSells || '')}
              </p>
            </div>
          ))}
        </div>
      )}

      {stringLists.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {stringLists.map((list) => (
            <div
              key={list.heading}
              className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]"
            >
              <h4 className="text-[11px] font-semibold text-neutral-500 uppercase">
                {list.heading}
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-neutral-700 dark:text-neutral-300">
                {list.items.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
