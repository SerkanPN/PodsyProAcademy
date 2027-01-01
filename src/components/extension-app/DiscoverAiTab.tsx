'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Flame,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { COCKPIT_COPY } from './i18n';
import { authedFetch, type ExtensionLocale } from './types';

type SubTab = 'favs' | 'radar' | 'ai' | 'search';
type AiMode = 'keyword' | 'listing' | 'shop' | 'idea' | 'clone' | 'report';

interface FavoriteRow {
  id: string;
  item_type: 'keyword' | 'listing' | 'shop';
  item_key: string;
  title: string;
  metadata_json: Record<string, unknown>;
}

interface RadarResponse {
  risingKeywords?: Array<{
    keyword: string;
    avg_price?: number;
    etsy_total_count?: number;
    opportunity_score?: number;
  }>;
  topListings?: Array<{
    listing_id: number;
    title: string;
    price: number;
    views: number;
    num_favorers: number;
    image_url?: string | null;
  }>;
}

interface SearchListing {
  listing_id: number;
  title: string;
  price: number;
  views: number;
  num_favorers: number;
  url: string;
  image_url?: string | null;
  shop_name?: string | null;
}

interface DiscoverAiTabProps {
  locale: ExtensionLocale;
  token: string | null;
  initialSubTab?: SubTab;
  initialSearchQuery?: string;
  initialAiPayload?: { mode: AiMode; prompt: string; title?: string; tags?: string[] } | null;
  onOpenExternalUrl: (url: string) => void;
}

export function DiscoverAiTab({
  locale,
  token,
  initialSubTab,
  initialSearchQuery,
  initialAiPayload,
  onOpenExternalUrl,
}: DiscoverAiTabProps) {
  const t = COCKPIT_COPY[locale].discover;
  const [subTab, setSubTab] = useState<SubTab>(initialSubTab || 'favs');

  // Favorites state
  const [favs, setFavs] = useState<FavoriteRow[]>([]);
  const [favFilter, setFavFilter] = useState<'keyword' | 'listing' | 'shop'>('listing');
  const [favLoading, setFavLoading] = useState(false);

  // Radar state
  const [radar, setRadar] = useState<RadarResponse | null>(null);
  const [radarLoading, setRadarLoading] = useState(false);

  // AI Studio state
  const [aiMode, setAiMode] = useState<AiMode>(initialAiPayload?.mode || 'keyword');
  const [aiPrompt, setAiPrompt] = useState(initialAiPayload?.prompt || '');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<Record<string, unknown> | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Quick Search state
  const [searchQ, setSearchQ] = useState(initialSearchQuery || '');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchListing[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQ(initialSearchQuery);
      setSubTab('search');
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    if (initialAiPayload) {
      setAiMode(initialAiPayload.mode);
      setAiPrompt(initialAiPayload.prompt);
      setSubTab('ai');
    }
  }, [initialAiPayload]);

  const loadFavorites = useCallback(async () => {
    setFavLoading(true);
    try {
      const res = await authedFetch('/api/etsy/favorites', token);
      if (res.ok) {
        const json = (await res.json()) as { favorites?: FavoriteRow[] };
        setFavs(json.favorites || []);
      }
    } finally {
      setFavLoading(false);
    }
  }, [token]);

  const loadRadar = useCallback(async () => {
    setRadarLoading(true);
    try {
      const res = await authedFetch('/api/etsy/radar', token);
      if (res.ok) {
        setRadar((await res.json()) as RadarResponse);
      }
    } finally {
      setRadarLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (subTab === 'favs') void loadFavorites();
    if (subTab === 'radar' && !radar) void loadRadar();
  }, [subTab, loadFavorites, loadRadar, radar]);

  async function handleDeleteFav(id: string) {
    setFavs((prev) => prev.filter((f) => f.id !== id));
    await authedFetch(`/api/etsy/favorites?id=${encodeURIComponent(id)}`, token, {
      method: 'DELETE',
    });
  }

  async function handleRunAi() {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    try {
      const res = await authedFetch('/api/etsy/ai', token, {
        method: 'POST',
        body: JSON.stringify({
          mode: aiMode,
          locale,
          prompt: aiPrompt.trim(),
          title: initialAiPayload?.title || '',
          tags: initialAiPayload?.tags || [],
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        result?: Record<string, unknown>;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.result) {
        setAiError(json.error || 'AI error');
        return;
      }
      setAiResult(json.result);
    } catch {
      setAiError('Network error');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleQuickSearch() {
    if (!searchQ.trim()) return;
    setSearchLoading(true);
    setSearchError(null);
    try {
      const res = await authedFetch(
        `/api/etsy/search?q=${encodeURIComponent(searchQ.trim())}`,
        token
      );
      const json = (await res.json()) as {
        listings?: SearchListing[];
        error?: string;
      };
      if (!res.ok) {
        setSearchError(json.error || 'Search unavailable');
        setSearchResults([]);
        return;
      }
      setSearchResults(json.listings || []);
    } catch {
      setSearchError('Network error');
    } finally {
      setSearchLoading(false);
    }
  }

  const filteredFavs = favs.filter((f) => f.item_type === favFilter);

  return (
    <div className="space-y-3">
      {/* Sub-tab pill bar */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-neutral-200 bg-white p-1 dark:border-white/10 dark:bg-[#151518]">
        {(
          [
            ['favs', t.favs],
            ['radar', t.radar],
            ['ai', t.aiStudio],
            ['search', t.quickSearch],
          ] as Array<[SubTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
              subTab === id
                ? 'bg-[#212121] text-white dark:bg-[#F1641E] dark:text-white'
                : 'text-neutral-600 hover:bg-neutral-50 dark:text-neutral-400 dark:hover:bg-white/5'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* FAVORITES */}
      {subTab === 'favs' && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex gap-1.5">
            {(
              [
                ['listing', t.favListings],
                ['shop', t.favShops],
                ['keyword', t.favKeywords],
              ] as const
            ).map(([ft, label]) => (
              <button
                key={ft}
                type="button"
                onClick={() => setFavFilter(ft)}
                className={`flex-1 rounded-lg border py-1 text-[11px] font-semibold ${
                  favFilter === ft
                    ? 'border-[#F1641E] bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/20 dark:text-[#FF9B6B]'
                    : 'border-neutral-200 text-neutral-600 dark:border-white/10 dark:text-neutral-300'
                }`}
              >
                {label} ({favs.filter((f) => f.item_type === ft).length})
              </button>
            ))}
          </div>

          {favLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />
            </div>
          ) : filteredFavs.length === 0 ? (
            <p className="py-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t.noFavs}
            </p>
          ) : (
            <div className="mt-2.5 max-h-72 space-y-1.5 overflow-y-auto">
              {filteredFavs.map((fav) => {
                const url =
                  typeof fav.metadata_json?.url === 'string'
                    ? fav.metadata_json.url
                    : fav.item_type === 'listing'
                      ? `https://www.etsy.com/listing/${fav.item_key}`
                      : fav.item_type === 'shop'
                        ? `https://www.etsy.com/shop/${encodeURIComponent(fav.title)}`
                        : `https://www.etsy.com/search?q=${encodeURIComponent(fav.title)}`;
                return (
                  <div
                    key={fav.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 dark:border-white/5 dark:bg-white/[0.04]"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenExternalUrl(url)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold text-[#212121] hover:text-[#F1641E] dark:text-white">
                        {fav.title}
                      </p>
                      <p className="text-[10px] text-neutral-500">
                        <Bookmark className="mr-1 inline h-2.5 w-2.5" />
                        {fav.item_key}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteFav(fav.id)}
                      className="rounded p-1 text-neutral-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* WINNER RADAR */}
      {subTab === 'radar' && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          {radarLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />
            </div>
          ) : !radar ||
            ((radar.risingKeywords?.length || 0) === 0 &&
              (radar.topListings?.length || 0) === 0) ? (
            <p className="py-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t.radarEmpty}
            </p>
          ) : (
            <div className="space-y-3">
              {radar.risingKeywords && radar.risingKeywords.length > 0 && (
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-neutral-500">
                    <Flame className="h-3.5 w-3.5 text-[#F1641E]" />
                    Rising Keywords
                  </p>
                  <div className="mt-1.5 space-y-1.5">
                    {radar.risingKeywords.slice(0, 8).map((kw) => (
                      <button
                        key={kw.keyword}
                        type="button"
                        onClick={() =>
                          onOpenExternalUrl(
                            `https://www.etsy.com/search?q=${encodeURIComponent(kw.keyword)}`
                          )
                        }
                        className="flex w-full items-center justify-between rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 text-left text-xs hover:border-[#F1641E] dark:border-white/5 dark:bg-white/[0.04]"
                      >
                        <span className="truncate font-semibold text-[#212121] dark:text-white">
                          {kw.keyword}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-emerald-600">
                          {kw.opportunity_score ? `${kw.opportunity_score}/100` : `$${Number(kw.avg_price || 0).toFixed(0)}`}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {radar.topListings && radar.topListings.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase text-neutral-500">
                    Top Listings
                  </p>
                  <div className="mt-1.5 space-y-1.5">
                    {radar.topListings.slice(0, 6).map((item) => (
                      <button
                        key={item.listing_id}
                        type="button"
                        onClick={() =>
                          onOpenExternalUrl(`https://www.etsy.com/listing/${item.listing_id}`)
                        }
                        className="flex w-full items-center gap-2 rounded-lg border border-neutral-100 bg-neutral-50 p-2 text-left hover:border-[#F1641E] dark:border-white/5 dark:bg-white/[0.04]"
                      >
                        {item.image_url && (
                          <img
                            src={item.image_url}
                            alt=""
                            className="h-8 w-8 shrink-0 rounded object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] font-semibold text-[#212121] dark:text-white">
                            {item.title}
                          </p>
                          <p className="text-[10px] text-neutral-500">
                            ${Number(item.price || 0).toFixed(2)} · {item.num_favorers} favs
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* PODSY AI STUDIO (6 MODES) */}
      {subTab === 'ai' && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="grid grid-cols-3 gap-1.5">
            {(['keyword', 'listing', 'shop', 'idea', 'clone', 'report'] as AiMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setAiMode(m)}
                className={`rounded-lg border py-1 text-[10px] font-bold transition ${
                  aiMode === m
                    ? 'border-[#F1641E] bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/20 dark:text-[#FF9B6B]'
                    : 'border-neutral-200 text-neutral-600 dark:border-white/10 dark:text-neutral-300'
                }`}
              >
                {t.modes[m]}
              </button>
            ))}
          </div>

          <textarea
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            rows={3}
            placeholder={t.aiPromptPlaceholder}
            className="mt-2.5 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs text-[#212121] placeholder:text-neutral-400 focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
          />

          <button
            type="button"
            disabled={aiLoading || !aiPrompt.trim()}
            onClick={() => void handleRunAi()}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] py-2 text-xs font-bold text-white hover:bg-[#D95314] disabled:opacity-50"
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {t.aiRunBtn}
          </button>

          {aiError && (
            <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{aiError}</p>
          )}

          {aiResult && (
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs dark:border-white/10 dark:bg-white/[0.04]">
              {Object.entries(aiResult).map(([k, v]) => (
                <div key={k}>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#F1641E]">
                    {k}
                  </p>
                  {Array.isArray(v) ? (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {v.map((item, i) => (
                        <span
                          key={i}
                          className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[11px] text-neutral-800 dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-200"
                        >
                          {typeof item === 'object' ? JSON.stringify(item) : String(item)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-0.5 whitespace-pre-wrap text-neutral-800 dark:text-neutral-200">
                      {String(v)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* QUICK SEARCH */}
      {subTab === 'search' && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleQuickSearch();
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="flex-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-[#212121] placeholder:text-neutral-400 focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
            />
            <button
              type="submit"
              disabled={searchLoading}
              className="inline-flex items-center gap-1 rounded-lg bg-[#212121] px-3 py-1.5 text-xs font-bold text-white dark:bg-[#F1641E]"
            >
              {searchLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              {t.searchBtn}
            </button>
          </form>

          {searchError && (
            <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{searchError}</p>
          )}

          {searchResults.length > 0 && (
            <div className="mt-2.5 max-h-72 space-y-1.5 overflow-y-auto">
              {searchResults.slice(0, 15).map((item) => (
                <button
                  key={item.listing_id}
                  type="button"
                  onClick={() => onOpenExternalUrl(item.url)}
                  className="flex w-full items-center gap-2 rounded-lg border border-neutral-100 p-2 text-left hover:border-[#F1641E] dark:border-white/5"
                >
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#212121] dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-neutral-500">
                      ${Number(item.price || 0).toFixed(2)} · {item.views}v · {item.num_favorers}♥
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Wide-screen studio bridges */}
      <div className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-white/10 dark:bg-[#151518]">
        <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">
          {t.studioBridgesTitle}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onOpenExternalUrl('https://tools.podsy.pro')}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 py-2 text-[11px] font-bold text-[#212121] hover:border-[#F1641E] dark:border-white/10 dark:text-white"
          >
            <ExternalLink className="h-3 w-3 text-[#F1641E]" />
            {t.designStudio}
          </button>
          <button
            type="button"
            onClick={() => onOpenExternalUrl('https://tools.podsy.pro/ai-mockup')}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 py-2 text-[11px] font-bold text-[#212121] hover:border-[#F1641E] dark:border-white/10 dark:text-white"
          >
            <ExternalLink className="h-3 w-3 text-[#F1641E]" />
            {t.mockupStudio}
          </button>
        </div>
      </div>
    </div>
  );
}
