'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AudioLines,
  Baby,
  Barcode,
  BookOpen,
  Calendar,
  CalendarDays,
  Camera,
  CassetteTape,
  Clapperboard,
  Compass,
  Disc,
  Disc3,
  ExternalLink,
  FileText,
  Film,
  Heart,
  Home,
  Landmark,
  LayoutGrid,
  Lock,
  MapPin,
  Moon,
  Music,
  Newspaper,
  Palette,
  PawPrint,
  Plane,
  Play,
  Receipt,
  Search,
  Sparkles,
  Star,
  Tag,
  Ticket,
  Type,
  Wrench,
  X,
} from 'lucide-react';
import {
  getToolCategory,
  TOOL_ALL_LABELS,
  TOOL_CATEGORY_LABELS,
  TOOL_CATEGORY_ORDER,
} from '@/lib/tools/categories';
import type { AppLocale, ToolCategory } from '@/lib/types';

const FAVORITES_STORAGE_KEY = 'podsypro_favorite_tools';

export interface ToolCardItem {
  id: string;
  slug: string;
  icon: string | null;
  category?: ToolCategory;
  categoryLabel?: string;
  title: string;
  description: string;
  allowed: boolean;
  isNative: boolean;
  isEmbedded: boolean;
  isActive: boolean;
  openInWorkspace: boolean;
  href: string;
  upgradeHref: string;
}

export interface ToolsHubCopy {
  empty: string;
  openInternal: string;
  openExternal: string;
  upgrade: string;
  locked: string;
  nativeBadge: string;
  embeddedBadge: string;
  inactiveBadge: string;
  searchPlaceholder: string;
  clearSearch: string;
  favoritesOnly: string;
  noMatches: string;
  noFavorites: string;
  resetFilters: string;
  addFavorite: string;
  removeFavorite: string;
  showingCount: string;
}

export function renderToolIcon(tool: Pick<ToolCardItem, 'icon' | 'slug' | 'isNative'>) {
  const key = (tool.icon || tool.slug || '').toLowerCase();
  if (key === 'film-barcode' || tool.slug === 'movie-barcode') {
    return <Barcode className="h-5 w-5" />;
  }
  if (key === 'layout-grid' || tool.slug === 'movie-mosaic') {
    return <LayoutGrid className="h-5 w-5" />;
  }
  if (key === 'film' || tool.slug === 'movie-ticket') {
    return <Film className="h-5 w-5" />;
  }
  if (key === 'music' || tool.slug === 'concert-ticket') {
    return <Music className="h-5 w-5" />;
  }
  if (key === 'plane' || tool.slug === 'flight-ticket') {
    return <Plane className="h-5 w-5" />;
  }
  if (key === 'tag' || tool.slug === 'travel-tag') {
    return <Tag className="h-5 w-5" />;
  }
  if (key === 'sparkles' || tool.slug === 'special-ticket') {
    return <Sparkles className="h-5 w-5" />;
  }
  if (key === 'disc3' || tool.slug === 'album-poster') {
    return <Disc3 className="h-5 w-5" />;
  }
  if (key === 'audio-lines' || tool.slug === 'spotify-poster') {
    return <AudioLines className="h-5 w-5" />;
  }
  if (key === 'disc' || tool.slug === 'vinyl-poster') {
    return <Disc className="h-5 w-5" />;
  }
  if (key === 'waveform' || tool.slug === 'soundwave-poster') {
    return <Activity className="h-5 w-5" />;
  }
  if (key === 'landmark' || tool.slug === 'met-poster') {
    return <Landmark className="h-5 w-5" />;
  }
  if (key === 'receipt' || tool.slug === 'receipt-poster') {
    return <Receipt className="h-5 w-5" />;
  }
  if (key === 'type' || tool.slug === 'typography-poster') {
    return <Type className="h-5 w-5" />;
  }
  if (key === 'map-pin' || tool.slug === 'coordinates-poster') {
    return <MapPin className="h-5 w-5" />;
  }
  if (key === 'moon' || tool.slug === 'starmap-poster') {
    return <Moon className="h-5 w-5" />;
  }
  if (key === 'cassette-tape' || tool.slug === 'cassette-poster') {
    return <CassetteTape className="h-5 w-5" />;
  }
  if (key === 'file-text' || tool.slug === 'typewriter-poster') {
    return <FileText className="h-5 w-5" />;
  }
  if (key === 'camera' || tool.slug === 'polaroid-poster') {
    return <Camera className="h-5 w-5" />;
  }
  if (key === 'compass' || tool.slug === 'patent-poster') {
    return <Compass className="h-5 w-5" />;
  }
  if (key === 'palette' || tool.slug === 'pantone-poster') {
    return <Palette className="h-5 w-5" />;
  }
  if (key === 'newspaper' || tool.slug === 'newspaper-poster') {
    return <Newspaper className="h-5 w-5" />;
  }
  if (key === 'heart' || tool.slug === 'heart-poster') {
    return <Heart className="h-5 w-5" />;
  }
  if (key === 'home' || tool.slug === 'airbnb-poster') {
    return <Home className="h-5 w-5" />;
  }
  if (key === 'baby' || tool.slug === 'toddler-poster') {
    return <Baby className="h-5 w-5" />;
  }
  if (
    key === 'calendar' ||
    tool.slug === 'minimalist-calendar' ||
    tool.slug === 'calendar-creator'
  ) {
    return <Calendar className="h-5 w-5" />;
  }
  if (key === 'clapperboard' || tool.slug === 'top-100-movies') {
    return <Clapperboard className="h-5 w-5" />;
  }
  if (key === 'book-open' || tool.slug === 'ebook-creator') {
    return <BookOpen className="h-5 w-5" />;
  }
  if (key === 'paw-print' || tool.slug === 'pet-passport') {
    return <PawPrint className="h-5 w-5" />;
  }
  if (key === 'calendar-days' || tool.slug === 'aesthetic-calendar') {
    return <CalendarDays className="h-5 w-5" />;
  }
  if (key === 'ticket') {
    return <Ticket className="h-5 w-5" />;
  }
  if (tool.isNative) {
    return <Sparkles className="h-5 w-5" />;
  }
  return <Wrench className="h-5 w-5" />;
}

interface ToolsHubClientProps {
  tools: ToolCardItem[];
  copy: ToolsHubCopy;
  locale?: AppLocale;
}

export function ToolsHubClient({ tools, copy, locale = 'en' }: ToolsHubClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        setFavoriteIds(parsed.filter((item): item is string => typeof item === 'string'));
      }
    } catch {
      // Ignore storage access or malformed JSON errors
    }
  }, []);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  function toggleFavorite(toolId: string) {
    setFavoriteIds((prev) => {
      const exists = prev.includes(toolId);
      const next = exists ? prev.filter((id) => id !== toolId) : [...prev, toolId];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota or access errors
      }
      return next;
    });
  }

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

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTools = useMemo(() => {
    return tools.filter((tool) => {
      if (showFavoritesOnly && !favoriteSet.has(tool.id)) {
        return false;
      }
      const cat = getToolCategory(tool.slug, tool.category);
      if (selectedCategory !== 'all' && cat !== selectedCategory) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const catLabel = (tool.categoryLabel || TOOL_CATEGORY_LABELS[cat][locale]).toLowerCase();
      return (
        tool.title.toLowerCase().includes(normalizedQuery) ||
        tool.description.toLowerCase().includes(normalizedQuery) ||
        catLabel.includes(normalizedQuery)
      );
    });
  }, [tools, showFavoritesOnly, favoriteSet, selectedCategory, normalizedQuery, locale]);

  const activeFavoriteCount = useMemo(
    () => tools.filter((tool) => favoriteSet.has(tool.id)).length,
    [tools, favoriteSet]
  );

  if (tools.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
        {copy.empty}
      </div>
    );
  }

  const hasFilters = Boolean(normalizedQuery) || showFavoritesOnly || selectedCategory !== 'all';
  const countLabel = copy.showingCount
    .replace('{shown}', String(filteredTools.length))
    .replace('{total}', String(tools.length));

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#F1641E] focus:ring-2 focus:ring-[#F1641E]/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={copy.clearSearch}
              title={copy.clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <button
            type="button"
            onClick={() => setShowFavoritesOnly((prev) => !prev)}
            aria-pressed={showFavoritesOnly}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
              showFavoritesOnly
                ? 'border-amber-400/70 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                showFavoritesOnly || activeFavoriteCount > 0
                  ? 'fill-amber-400 text-amber-500'
                  : 'text-slate-400'
              }`}
            />
            <span>{copy.favoritesOnly}</span>
            {activeFavoriteCount > 0 && (
              <span className="font-mono text-[11px] font-bold tabular-nums">
                {activeFavoriteCount}
              </span>
            )}
          </button>

          <span className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {countLabel}
          </span>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div
        role="tablist"
        aria-label="Tool categories"
        className="mb-6 flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 pb-3 dark:border-slate-800"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          onClick={() => setSelectedCategory('all')}
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            selectedCategory === 'all'
              ? 'bg-[#F1641E] text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white'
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
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <span>{TOOL_CATEGORY_LABELS[cat][locale]}</span>
              <span className="font-mono text-[11px] tabular-nums opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {filteredTools.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {showFavoritesOnly && !normalizedQuery && selectedCategory === 'all'
              ? copy.noFavorites
              : copy.noMatches}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setShowFavoritesOnly(false);
                setSelectedCategory('all');
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copy.resetFilters}
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map((tool) => {
            const isFavorite = favoriteSet.has(tool.id);
            const cat = getToolCategory(tool.slug, tool.category);
            const catLabel = tool.categoryLabel || TOOL_CATEGORY_LABELS[cat][locale];

            return (
              <div
                key={tool.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-6 transition hover:border-[#F1641E]/40 dark:bg-slate-900 ${
                  isFavorite
                    ? 'border-amber-300/80 dark:border-amber-500/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
                      {renderToolIcon(tool)}
                    </span>

                    <div className="flex items-center gap-2">
                      {!tool.allowed && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          <Lock className="h-3 w-3" />
                          {copy.locked}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleFavorite(tool.id)}
                        aria-pressed={isFavorite}
                        aria-label={isFavorite ? copy.removeFavorite : copy.addFavorite}
                        title={isFavorite ? copy.removeFavorite : copy.addFavorite}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                          isFavorite
                            ? 'border-amber-300/80 bg-amber-50 text-amber-500 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25'
                            : 'border-transparent text-slate-400 hover:border-slate-200 hover:bg-slate-50 hover:text-amber-500 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-amber-300'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Clean Unboxed Metadata */}
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span>{catLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tool.isNative ? copy.nativeBadge : copy.embeddedBadge}</span>
                    {!tool.isActive && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{copy.inactiveBadge}</span>
                      </>
                    )}
                  </div>

                  <h2 className="font-bold text-slate-900 dark:text-white">{tool.title}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {tool.description}
                  </p>
                </div>

                <div className="mt-6">
                  {tool.allowed ? (
                    tool.openInWorkspace ? (
                      <Link
                        href={tool.href}
                        className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#F1641E] py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {copy.openInternal}
                      </Link>
                    ) : (
                      <a
                        href={tool.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                      >
                        {copy.openExternal}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )
                  ) : (
                    <a
                      href={tool.upgradeHref}
                      className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-lg border border-slate-300 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    >
                      {copy.upgrade}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
