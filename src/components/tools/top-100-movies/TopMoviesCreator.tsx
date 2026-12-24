'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PosterSizeControls } from '@/components/tools/shared/PosterSizeControls';
import { useToolLocale } from '@/lib/i18n/tool-i18n';
import {
  resolvePosterDimensions,
  type ResolvedPosterDimensions,
  type UnifiedPosterRatioId,
} from '@/lib/tools/poster-dimensions';
import {
  captureDomElementToCanvas,
  exportCanvasSourceAs300DpiJpeg,
  exportCanvasSourceAs300DpiPng,
  exportCanvasSourceAsMockupJpeg72,
  registerPosterMockupExporter,
} from '@/lib/tools/poster-export';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpToLine,
  Crosshair,
  Film,
  Layers,
  Palette,
  RefreshCw,
  RotateCcw,
  Ruler,
  Sliders,
  Tag,
  Type,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PosterCanvas } from './components/PosterCanvas';
import { SlotEditorDrawer } from './components/SlotEditorDrawer';
import { ThemeAndTypographyPanel } from './components/ThemeAndTypographyPanel';
import { getPresetPosterForMovie } from './data/imdbPresetPosters';
import { DEFAULT_MOVIES_BY_TEMPLATE, DEFAULT_MOVIE_NIGHT_PASSES } from './data/movies';
import {
  ALL_DEFAULT_TEMPLATE_TITLES,
  getDefaultTemplateTitle,
  PRINT_RATIOS,
  PRODUCT_TEMPLATES,
  resolvePageSpec,
} from './data/templates';
import { resolveEffectiveTheme } from './data/themes';
import {
  CustomHeaderSettings,
  EditableColorKey,
  EditablePosterTheme,
  EyedropperTarget,
  FrameMockupMode,
  ImdbSearchResult,
  MovieItem,
  MovieNightPass,
  OrientationMode,
  PosterThemePreset,
  PrintRatioKey,
  SlotDisplayMode,
  TemplateId,
  UserSlotCustomization,
  WatchlistCountOption,
} from './types/studio';

type LeftStudioTab = 'templates' | 'format';
type RightInspectorTab = 'movies' | 'theme' | 'title' | 'brand';

const STORAGE_KEYS = {
  customizations: 'framestar_customizations_v2',
  header: 'framestar_header_v2',
  themeOverrides: 'framestar_theme_overrides_v1',
  passes: 'framestar_passes_v1',
};

const DEFAULT_HEADER: CustomHeaderSettings = {
  customTitle: getDefaultTemplateTitle(PRODUCT_TEMPLATES[0]),
  titleFont: 'Playfair Display',
  titleFontSizePt: 26,
  titleAlign: 'center',
  titlePlacement: 'top',
  titleOffsetX: 0,
  titleOffsetY: 0,
  titleLetterSpacingEm: 0,
  bodyFont: 'Plus Jakarta Sans',
  showWatchedFooter: false,
  brandFooterVisible: true,
  brandFooterText: 'musicposter.shop',
  brandFooterFont: 'Plus Jakarta Sans',
  brandFooterSizePt: 9,
  brandFooterWeight: '600',
  brandFooterItalic: false,
  brandFooterUppercase: false,
  brandFooterTrackingEm: 0.14,
  brandFooterColor: '',
  brandFooterOpacity: 0.85,
  brandFooterAlign: 'center',
  brandFooterOffsetX: 0,
  brandFooterOffsetY: 0,
  customSubtitle: 'Curated Cinema Collection',
  coupleNames: 'Alex & Jordan',
  footerQuote: 'Every Screening Leaves a Mark',
};

function buildTargetedMovieList(
  primaryList: MovieItem[],
  fallbackPool: MovieItem[],
  targetCount: number,
  idPrefix?: string
): MovieItem[] {
  const result: MovieItem[] = [];
  const seen = new Set<string>();

  for (const item of primaryList) {
    if (result.length >= targetCount) break;
    const key = `${item.title.toLowerCase()}::${item.year}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      ...item,
      id: idPrefix ? `${idPrefix}-${result.length + 1}` : item.id,
      index: result.length + 1,
    });
  }

  if (result.length < targetCount) {
    for (const item of fallbackPool) {
      if (result.length >= targetCount) break;
      const key = `${item.title.toLowerCase()}::${item.year}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({
        ...item,
        id: idPrefix ? `${idPrefix}-${result.length + 1}` : item.id,
        index: result.length + 1,
      });
    }
  }

  return result;
}

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function TopMoviesCreator() {
  const [leftTab, setLeftTab] = useState<LeftStudioTab>('templates');
  const [inspectorTab, setInspectorTab] = useState<RightInspectorTab>('theme');
  const [selectedTemplateId, setSelectedTemplateId] = useState<TemplateId>('dark-100');
  const [ratioKey, setRatioKey] = useState<PrintRatioKey>('A1');
  const [orientationMode, setOrientationMode] = useState<OrientationMode>('portrait');
  const [frameMode, setFrameMode] = useState<FrameMockupMode>('flat');
  const [slotMode, setSlotMode] = useState<SlotDisplayMode>('custom-art');
  const [zoomPercent, setZoomPercent] = useState<number>(100);

  const [customizations, setCustomizations] = useState<Record<string, UserSlotCustomization>>(() =>
    loadJson(STORAGE_KEYS.customizations, {})
  );
  const [headerSettings, setHeaderSettings] = useState<CustomHeaderSettings>(() => {
    const loaded = loadJson<Partial<CustomHeaderSettings>>(STORAGE_KEYS.header, DEFAULT_HEADER);
    const sanitizedTitle =
      loaded.customTitle === 'All-Time Favorites'
        ? getDefaultTemplateTitle(PRODUCT_TEMPLATES[0])
        : loaded.customTitle ?? DEFAULT_HEADER.customTitle;
    return {
      ...DEFAULT_HEADER,
      ...loaded,
      customTitle: sanitizedTitle,
      footerQuote: (loaded.footerQuote ?? DEFAULT_HEADER.footerQuote)
        .replace(/\s*·\s*300 DPI Edition/gi, '')
        .trim(),
    };
  });
  const [themeOverrides, setThemeOverrides] = useState<Partial<EditablePosterTheme>>(() =>
    loadJson<Partial<EditablePosterTheme>>(STORAGE_KEYS.themeOverrides, {})
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [activeEyedropperKey, setActiveEyedropperKey] = useState<EyedropperTarget | null>(null);
  const [showAlignmentGuides, setShowAlignmentGuides] = useState<boolean>(false);
  const [passes, setPasses] = useState<MovieNightPass[]>(() =>
    loadJson(STORAGE_KEYS.passes, DEFAULT_MOVIE_NIGHT_PASSES)
  );

  const [customTemplateLists, setCustomTemplateLists] = useState<
    Partial<Record<TemplateId, MovieItem[]>>
  >({});
  const [imdbImportText, setImdbImportText] = useState('');
  const [imdbPresetSource, setImdbPresetSource] = useState<string>('auto');
  const [isSyncingImdb, setIsSyncingImdb] = useState(false);

  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [selectedPassId, setSelectedPassId] = useState<string | null>(null);
  const [watchlistCountOption, setWatchlistCountOption] = useState<WatchlistCountOption>('auto');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const autoSyncedTemplatesRef = useRef<Set<string>>(new Set());
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customizations, JSON.stringify(customizations));
    } catch {
      // Ignore quota errors
    }
  }, [customizations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.header, JSON.stringify(headerSettings));
    } catch {
      // Ignore quota errors
    }
  }, [headerSettings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.passes, JSON.stringify(passes));
    } catch {
      // Ignore quota errors
    }
  }, [passes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.themeOverrides, JSON.stringify(themeOverrides));
    } catch {
      // Ignore quota errors
    }
  }, [themeOverrides]);

  useEffect(() => {
    if (!activeEyedropperKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveEyedropperKey(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeEyedropperKey]);

  const activeTemplate =
    PRODUCT_TEMPLATES.find((t) => t.id === selectedTemplateId) || PRODUCT_TEMPLATES[0];
  const effectiveTheme = resolveEffectiveTheme(activeTemplate, themeOverrides);
  const supportsCountOptions =
    activeTemplate.group === 'A' || activeTemplate.id === 'top10-filmstrip';

  const baseMovies =
    customTemplateLists[activeTemplate.id] || DEFAULT_MOVIES_BY_TEMPLATE[activeTemplate.id];
  const activeMovies =
    supportsCountOptions && watchlistCountOption !== 'auto'
      ? buildTargetedMovieList(
          baseMovies,
          DEFAULT_MOVIES_BY_TEMPLATE['dark-100'],
          watchlistCountOption
        )
      : baseMovies;
  const effectiveSlotCount = activeMovies.length;

  const selectedMovie = selectedSlotId
    ? activeMovies.find((m) => m.id === selectedSlotId) || null
    : null;
  const selectedPass = selectedPassId
    ? passes.find((p) => p.id === selectedPassId) || null
    : null;

  const pageSpec = resolvePageSpec(ratioKey, orientationMode);

  const notifyStatus = (msg: string) => {
    setStatusFeedback(msg);
    setTimeout(() => setStatusFeedback(null), 3500);
  };

  const syncTemplateFromImdb = useCallback(
    async (moviesToSync: MovieItem[], forceOverwrite = false) => {
      if (moviesToSync.length === 0) return;
      setIsSyncingImdb(true);
      try {
        const res = await fetch('/api/tools/imdb/sync-list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: moviesToSync.map((m) => ({
              id: m.id,
              title: m.title,
              year: m.year,
            })),
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          synced?: { slotId: string; imdb: ImdbSearchResult | null }[];
        };
        const synced = data.synced || [];
        let placedCount = 0;

        setCustomizations((prev) => {
          const next = { ...prev };
          synced.forEach(({ slotId, imdb }) => {
            if (!imdb) return;
            const existing = next[slotId];
            if (!forceOverwrite && existing?.posterSource === 'upload' && existing?.imageDataUrl) {
              return;
            }
            if (!forceOverwrite && existing?.imageDataUrl) {
              return;
            }
            placedCount += 1;
            next[slotId] = {
              ...(existing || { rating: 0 }),
              title: imdb.title || existing?.title,
              year: imdb.year || existing?.year,
              imdbId: imdb.imdbId,
              imageDataUrl: imdb.proxiedPosterUrl,
              posterSource: 'imdb',
            };
          });
          return next;
        });

        if (placedCount > 0) {
          notifyStatus(`IMDb sync complete · Placed ${placedCount} official posters into 3:4 boxes`);
        }
      } catch {
        // Keep clean fallback state if offline
      } finally {
        setIsSyncingImdb(false);
      }
    },
    []
  );

  useEffect(() => {
    if (
      activeTemplate.id === 'review-log-a4' ||
      activeTemplate.id === 'movie-night-tickets-a4' ||
      slotMode !== 'custom-art'
    ) {
      return;
    }

    const syncKey = `${activeTemplate.id}:${activeMovies.length}`;
    if (autoSyncedTemplatesRef.current.has(syncKey)) return;

    const missingPosters = activeMovies.filter(
      (m) =>
        !customizations[m.id]?.imageDataUrl &&
        !getPresetPosterForMovie(customizations[m.id]?.title || m.title, customizations[m.id]?.year || m.year)
    );
    if (missingPosters.length === 0) {
      autoSyncedTemplatesRef.current.add(syncKey);
      return;
    }

    autoSyncedTemplatesRef.current.add(syncKey);
    syncTemplateFromImdb(missingPosters, false);
  }, [activeTemplate.id, activeMovies, slotMode, customizations, syncTemplateFromImdb]);

  const handleSelectTemplate = (id: TemplateId) => {
    const tpl = PRODUCT_TEMPLATES.find((t) => t.id === id) || PRODUCT_TEMPLATES[0];
    setSelectedTemplateId(id);
    setSelectedSlotId(null);
    setSelectedPassId(null);
    setActiveEyedropperKey(null);
    setWatchlistCountOption('auto');
    setImdbPresetSource('auto');

    setHeaderSettings((prev) => {
      const trimmed = prev.customTitle.trim();
      const shouldReplace =
        !trimmed || ALL_DEFAULT_TEMPLATE_TITLES.has(trimmed) || trimmed === 'All-Time Favorites';
      if (!shouldReplace) return prev;
      return {
        ...prev,
        customTitle: getDefaultTemplateTitle(tpl),
      };
    });

    setOrientationMode(tpl.defaultOrientation);
    if (tpl.id === 'top4-ticket' || tpl.id === 'top4-receipt' || tpl.id === 'top4-pantone') {
      setRatioKey('3:4');
    } else {
      setRatioKey('A1');
    }
  };

  const handleChangeWatchlistCount = (nextCount: WatchlistCountOption) => {
    setWatchlistCountOption(nextCount);
    setSelectedSlotId(null);
    setHeaderSettings((prev) => {
      const trimmed = prev.customTitle.trim();
      const shouldReplace =
        !trimmed || ALL_DEFAULT_TEMPLATE_TITLES.has(trimmed) || trimmed === 'All-Time Favorites';
      if (!shouldReplace) return prev;
      return {
        ...prev,
        customTitle: getDefaultTemplateTitle(
          activeTemplate,
          nextCount === 'auto' ? undefined : nextCount
        ),
      };
    });
  };

  const handleSelectThemePreset = (preset: PosterThemePreset) => {
    setThemeOverrides({ ...preset.theme });
    setActivePresetId(preset.id);
    setActiveEyedropperKey(null);
    notifyStatus(`Applied theme: ${preset.name}`);
  };

  const handleChangeColor = (key: EditableColorKey, hex: string) => {
    setThemeOverrides((prev) => ({
      ...prev,
      [key]: hex.toUpperCase(),
    }));
    setActivePresetId(null);
  };

  const handleToggleEyedropper = (key: EyedropperTarget) => {
    setActiveEyedropperKey((prev) => (prev === key ? null : key));
  };

  const handlePickEyedropperColor = (hex: string) => {
    if (!activeEyedropperKey) return;
    if (activeEyedropperKey === 'brandFooterColor') {
      setHeaderSettings((prev) => ({ ...prev, brandFooterColor: hex.toUpperCase() }));
    } else {
      handleChangeColor(activeEyedropperKey, hex);
    }
    setActiveEyedropperKey(null);
    notifyStatus(`Picked color ${hex.toUpperCase()} from poster`);
  };

  const handleResetThemeColors = () => {
    setThemeOverrides({});
    setActivePresetId(null);
    setActiveEyedropperKey(null);
    notifyStatus('Reset poster colors to template defaults');
  };

  const locale = useToolLocale();
  const [customWidthIn, setCustomWidthIn] = useState<number>(40);
  const [customHeightIn, setCustomHeightIn] = useState<number>(60);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const unifiedRatioId: UnifiedPosterRatioId =
    ratioKey === 'A1' ? 'iso-a' : (ratioKey as UnifiedPosterRatioId);

  const posterDims = useMemo(
    () => resolvePosterDimensions(unifiedRatioId, orientationMode, customWidthIn, customHeightIn),
    [unifiedRatioId, orientationMode, customWidthIn, customHeightIn]
  );

  useEffect(() => {
    return registerPosterMockupExporter(async () => {
      const el = document.getElementById('top-movies-poster-sheet');
      if (!el) return null;
      const src = await captureDomElementToCanvas(
        el,
        Math.min(2000, posterDims.px72.w)
      );
      return await exportCanvasSourceAsMockupJpeg72(
        src,
        posterDims,
        0.92,
        effectiveTheme.bg || '#ffffff'
      );
    });
  }, [posterDims, effectiveTheme.bg]);

  const handleDownloadPng = async (dims: ResolvedPosterDimensions) => {
    const el = document.getElementById('top-movies-poster-sheet');
    if (!el) return;
    setExporting(true);
    setExportProgress(0);
    try {
      const src = await captureDomElementToCanvas(
        el,
        Math.min(3600, dims.px300.w)
      );
      await exportCanvasSourceAs300DpiPng(
        src,
        src.width,
        src.height,
        dims,
        `${activeTemplate.id}-${dims.widthIn}x${dims.heightIn}in-300dpi.png`,
        (pct) => setExportProgress(pct)
      );
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  };

  const handleDownloadJpeg = async (dims: ResolvedPosterDimensions) => {
    const el = document.getElementById('top-movies-poster-sheet');
    if (!el) return;
    setExporting(true);
    try {
      const src = await captureDomElementToCanvas(
        el,
        Math.min(3600, dims.px300.w)
      );
      await exportCanvasSourceAs300DpiJpeg(
        src,
        dims,
        `${activeTemplate.id}-${dims.widthIn}x${dims.heightIn}in-300dpi.jpg`,
        0.94,
        effectiveTheme.bg || '#ffffff'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleOrientationChange = (nextOrient: OrientationMode) => {
    setOrientationMode(nextOrient);
    if (nextOrient === 'square' && ratioKey !== 'A1' && ratioKey !== 'iso-a' && ratioKey !== 'custom') {
      setRatioKey('1:1');
    } else if (nextOrient !== 'square' && ratioKey === '1:1') {
      setRatioKey('3:4');
    }
  };

  const handleRatioChange = (nextRatio: PrintRatioKey) => {
    setRatioKey(nextRatio);
    if (nextRatio === '1:1') {
      setOrientationMode('square');
    } else if (nextRatio !== 'custom' && orientationMode === 'square') {
      setOrientationMode(
        activeTemplate.defaultOrientation === 'square' ? 'portrait' : activeTemplate.defaultOrientation
      );
    }
  };

  const handleApplyImdbPreset = async (presetId: string) => {
    setImdbPresetSource(presetId);
    const targetCount =
      supportsCountOptions && watchlistCountOption !== 'auto'
        ? watchlistCountOption
        : activeTemplate.slotCount;

    if (presetId === 'auto') {
      const baseList = buildTargetedMovieList(
        DEFAULT_MOVIES_BY_TEMPLATE[activeTemplate.id],
        DEFAULT_MOVIES_BY_TEMPLATE['dark-100'],
        targetCount
      );
      setCustomTemplateLists((prev) => {
        const next = { ...prev };
        delete next[activeTemplate.id];
        return next;
      });
      await syncTemplateFromImdb(baseList, true);
      return;
    }

    const sourceList = DEFAULT_MOVIES_BY_TEMPLATE[presetId as TemplateId];
    if (!sourceList) return;
    const sliced = buildTargetedMovieList(
      sourceList,
      DEFAULT_MOVIES_BY_TEMPLATE['dark-100'],
      targetCount,
      `${activeTemplate.id}-imdb`
    );
    setCustomTemplateLists((prev) => ({ ...prev, [activeTemplate.id]: sliced }));
    setCustomizations((prev) => {
      const next = { ...prev };
      sliced.forEach((slot) => {
        if (next[slot.id]?.posterSource === 'imdb') {
          delete next[slot.id];
        }
      });
      return next;
    });
    await syncTemplateFromImdb(sliced, true);
  };

  const handleImportCustomImdbTokens = async (e: React.FormEvent) => {
    e.preventDefault();
    const tokens = imdbImportText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    setIsSyncingImdb(true);
    try {
      const res = await fetch('/api/tools/imdb/sync-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customTokens: tokens }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { items?: ImdbSearchResult[] };
      const fetched = data.items || [];
      if (fetched.length === 0) {
        notifyStatus('No matching IMDb films found.');
        return;
      }

      const targets = activeMovies.slice(0, fetched.length);
      setCustomizations((prev) => {
        const next = { ...prev };
        targets.forEach((slot, idx) => {
          const hit = fetched[idx];
          if (!hit) return;
          next[slot.id] = {
            ...(next[slot.id] || { rating: 0 }),
            title: hit.title,
            year: hit.year || slot.year,
            director: hit.stars ? hit.stars.split(',')[0].trim() : slot.director,
            imdbId: hit.imdbId,
            imageDataUrl: hit.proxiedPosterUrl,
            posterSource: 'imdb',
          };
        });
        return next;
      });
      setSlotMode('custom-art');
      setImdbImportText('');
      notifyStatus(`Placed ${targets.length} IMDb films & posters into template`);
    } catch {
      notifyStatus('IMDb service unavailable offline.');
    } finally {
      setIsSyncingImdb(false);
    }
  };

  const handleRateSlot = (movieId: string, rating: number) => {
    setCustomizations((prev) => ({
      ...prev,
      [movieId]: {
        ...(prev[movieId] || { rating: 0 }),
        rating,
      },
    }));
  };

  const handleUpdateSlot = (movieId: string, patch: Partial<UserSlotCustomization>) => {
    setCustomizations((prev) => ({
      ...prev,
      [movieId]: {
        ...(prev[movieId] || { rating: 0 }),
        ...patch,
      },
    }));
  };

  const handleRatePass = (passId: string, rating: number) => {
    setPasses((prev) => prev.map((p) => (p.id === passId ? { ...p, rating } : p)));
  };

  const handleUpdatePass = (passId: string, patch: Partial<MovieNightPass>) => {
    setPasses((prev) => prev.map((p) => (p.id === passId ? { ...p, ...patch } : p)));
  };

  const handleResetCurrentRatings = () => {
    if (activeTemplate.id === 'movie-night-tickets-a4') {
      setPasses((prev) => prev.map((p) => ({ ...p, rating: 0 })));
      notifyStatus('Pass ratings cleared.');
      return;
    }
    const ids = new Set(activeMovies.map((m) => m.id));
    setCustomizations((prev) => {
      const next = { ...prev };
      ids.forEach((id) => {
        if (next[id]) {
          next[id] = { ...next[id], rating: 0 };
        }
      });
      return next;
    });
    notifyStatus('Template star ratings cleared.');
  };

  const ratedCount =
    activeTemplate.id === 'movie-night-tickets-a4'
      ? passes.filter((p) => p.rating > 0).length
      : activeMovies.filter((m) => (customizations[m.id]?.rating || 0) > 0).length;

  const syncedPosterCount = activeMovies.filter((m) =>
    Boolean(
      customizations[m.id]?.imageDataUrl ||
        getPresetPosterForMovie(customizations[m.id]?.title || m.title, customizations[m.id]?.year || m.year)
    )
  ).length;

  return (
    <div className="min-h-[calc(100vh-104px)] flex flex-col bg-[#F6F4EF] text-[#141416]">
      <main className="flex-1">
        <div className="max-w-[1440px] mx-auto px-5 py-5 grid grid-cols-1 lg:grid-cols-[266px_minmax(0,1fr)_316px] gap-5 items-start">
          {/* LEFT PANEL: Templates vs Size & Format */}
          <aside className="bg-white border border-[#E2DDD3] rounded-xl overflow-hidden lg:sticky lg:top-6">
            <div className="p-2 border-b border-[#EEEAE1] bg-[#FAF8F4]">
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAE5DB] rounded-lg">
                <button
                  type="button"
                  onClick={() => setLeftTab('templates')}
                  className={`py-1.5 px-2 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    leftTab === 'templates'
                      ? 'bg-white text-[#141416] shadow-xs'
                      : 'text-[#57534E] hover:text-[#141416]'
                  }`}
                >
                  <Layers size={13} />
                  Templates
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('format')}
                  className={`py-1.5 px-2 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    leftTab === 'format'
                      ? 'bg-white text-[#141416] shadow-xs'
                      : 'text-[#57534E] hover:text-[#141416]'
                  }`}
                >
                  <Sliders size={13} />
                  Size &amp; Art
                </button>
              </div>
            </div>

            {leftTab === 'templates' ? (
              <div className="p-3.5 space-y-3.5">
                {(['A', 'B', 'C'] as const).map((grp) => {
                  const groupTitle =
                    grp === 'A'
                      ? '5-Star Watchlists'
                      : grp === 'B'
                      ? 'Custom Top 4 & 10'
                      : 'Printable Sheets';
                  return (
                    <div key={grp} className="space-y-1">
                      <div className="text-[11px] font-semibold text-[#8C6A1B] px-1">
                        {groupTitle}
                      </div>
                      <div className="space-y-0.5">
                        {PRODUCT_TEMPLATES.filter((t) => t.group === grp).map((tpl) => {
                          const active = tpl.id === activeTemplate.id;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => handleSelectTemplate(tpl.id)}
                              className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                                active
                                  ? 'bg-[#141416] text-white font-medium'
                                  : 'text-[#2E2D2A] hover:bg-[#FAF8F4]'
                              }`}
                            >
                              <span className="truncate">
                                <span className="font-mono opacity-65 mr-1.5">
                                  #{String(tpl.number).padStart(2, '0')}
                                </span>
                                {tpl.shortName}
                              </span>
                              <span className="font-mono text-[10px] opacity-65 shrink-0">
                                {tpl.slotCount}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                <div className="pt-3 border-t border-[#EEEAE1] flex items-center justify-between gap-2 text-[11px] text-[#57534E]">
                  <span className="font-mono truncate">
                    {ratioKey} · {orientationMode}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLeftTab('format')}
                    className="text-[#8C6A1B] font-semibold hover:underline cursor-pointer shrink-0"
                  >
                    Change Size
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-4 text-xs">
                {supportsCountOptions && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#141416]">Movie List Count</span>
                      <span className="font-mono text-[11px] text-[#8C6A1B] font-semibold">
                        {effectiveSlotCount} Films
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-[#EAE5DB] rounded-lg">
                      {(
                        [
                          { id: 'auto', label: 'Auto' },
                          { id: 10, label: 'Top 10' },
                          { id: 20, label: 'Top 20' },
                          { id: 50, label: 'Top 50' },
                          { id: 100, label: 'Top 100' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={String(opt.id)}
                          type="button"
                          onClick={() => handleChangeWatchlistCount(opt.id)}
                          className={`py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            watchlistCountOption === opt.id
                              ? 'bg-white text-[#141416] shadow-xs'
                              : 'text-[#57534E] hover:text-[#141416]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <PosterSizeControls
                  locale={locale}
                  theme="light"
                  compact
                  orientation={orientationMode}
                  ratioId={unifiedRatioId}
                  customWidthIn={customWidthIn}
                  customHeightIn={customHeightIn}
                  onOrientationChange={(nextOrient) => handleOrientationChange(nextOrient)}
                  onRatioChange={(nextRatio) => {
                    handleRatioChange(nextRatio === 'iso-a' ? 'A1' : (nextRatio as PrintRatioKey));
                  }}
                  onCustomSizeChange={(w, h) => {
                    setCustomWidthIn(w);
                    setCustomHeightIn(h);
                    setRatioKey('custom');
                  }}
                  onDownloadPng={handleDownloadPng}
                  onDownloadJpeg={handleDownloadJpeg}
                  exporting={exporting}
                  exportProgress={exportProgress}
                />

                <label className="block space-y-1">
                  <span className="font-semibold text-[#141416]">Frame Preview</span>
                  <select
                    value={frameMode}
                    onChange={(e) => setFrameMode(e.target.value as FrameMockupMode)}
                    className="w-full px-2.5 py-2 border border-[#DDD7CC] rounded-md bg-[#FAF8F4] text-[#141416] text-xs"
                  >
                    <option value="flat">Flat Print Sheet</option>
                    <option value="matte-black">Matte Black Frame</option>
                    <option value="natural-oak">Natural Oak Frame</option>
                    <option value="gallery-white">Gallery White Frame</option>
                  </select>
                </label>

                <div className="space-y-1.5 pt-1 border-t border-[#EEEAE1]">
                  <span className="font-semibold text-[#141416] block">3:4 Slot Artwork</span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAE5DB] rounded-lg">
                    <button
                      type="button"
                      onClick={() => setSlotMode('custom-art')}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        slotMode === 'custom-art'
                          ? 'bg-white text-[#141416] shadow-xs'
                          : 'text-[#57534E]'
                      }`}
                    >
                      IMDb Posters
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlotMode('blank')}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        slotMode === 'blank'
                          ? 'bg-white text-[#141416] shadow-xs'
                          : 'text-[#57534E]'
                      }`}
                    >
                      Blank 3:4
                    </button>
                  </div>
                </div>
              </div>
            )}
          </aside>

          {/* CENTER INTERACTIVE CANVAS */}
          <section className="min-w-0 space-y-3.5">
            <div className="bg-white border border-[#E2DDD3] rounded-xl overflow-hidden">
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-base sm:text-lg font-semibold text-[#141416] truncate">
                    {activeTemplate.name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#636059]">
                    <span className="font-mono">{pageSpec.displayLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-medium text-[#141416]">
                      {effectiveSlotCount} Films
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Rated {ratedCount}/{effectiveSlotCount}</span>
                    {activeTemplate.id !== 'review-log-a4' &&
                      activeTemplate.id !== 'movie-night-tickets-a4' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#8C6A1B]">
                            Posters {syncedPosterCount}/{activeMovies.length}
                          </span>
                        </>
                      )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {activeTemplate.id !== 'review-log-a4' &&
                    activeTemplate.id !== 'movie-night-tickets-a4' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSlotMode('custom-art');
                          syncTemplateFromImdb(activeMovies, true);
                        }}
                        disabled={isSyncingImdb}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[#D4AF37] bg-[#FAF6EA] rounded-md text-[#141416] hover:bg-[#F3EBD2] cursor-pointer whitespace-nowrap disabled:opacity-60"
                        title="Refresh all posters live from IMDb"
                      >
                        <RefreshCw size={12} className={isSyncingImdb ? 'animate-spin' : ''} />
                        {isSyncingImdb ? 'Syncing...' : 'Sync IMDb'}
                      </button>
                    )}

                  <div className="inline-flex items-center border border-[#DDD7CC] rounded-md bg-[#FAF8F4]">
                    <button
                      type="button"
                      onClick={() => setZoomPercent((z) => Math.max(65, z - 15))}
                      className="p-1.5 text-[#57534E] hover:text-[#141416] cursor-pointer"
                      aria-label="Zoom out"
                    >
                      <ZoomOut size={13} />
                    </button>
                    <span className="px-1.5 font-mono text-[11px] text-[#141416]">
                      {zoomPercent}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomPercent((z) => Math.min(145, z + 15))}
                      className="p-1.5 text-[#57534E] hover:text-[#141416] cursor-pointer"
                      aria-label="Zoom in"
                    >
                      <ZoomIn size={13} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetCurrentRatings}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#DDD7CC] rounded-md text-[#57534E] hover:text-[#141416] hover:bg-[#FAF8F4] cursor-pointer whitespace-nowrap"
                    title="Clear star ratings"
                  >
                    <RotateCcw size={12} />
                    Reset
                  </button>
                </div>
              </div>

              {/* Alignment Tool Strip */}
              <div className="px-4 py-2 border-t border-[#EEEAE1] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#57534E]">Alignment Tool</span>
                  <div className="inline-flex items-center p-0.5 bg-[#EAE5DB] rounded-md">
                    {(
                      [
                        { id: 'left', icon: AlignLeft, label: 'Left Align Title' },
                        { id: 'center', icon: AlignCenter, label: 'Center Align Title' },
                        { id: 'right', icon: AlignRight, label: 'Right Align Title' },
                      ] as const
                    ).map(({ id, icon: Icon, label }) => (
                      <button
                        key={id}
                        type="button"
                        aria-label={label}
                        title={label}
                        onClick={() =>
                          setHeaderSettings((prev) => ({ ...prev, titleAlign: id }))
                        }
                        className={`p-1 rounded cursor-pointer transition-colors ${
                          headerSettings.titleAlign === id
                            ? 'bg-white text-[#141416] shadow-xs'
                            : 'text-[#57534E] hover:text-[#141416]'
                        }`}
                      >
                        <Icon size={12} />
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center p-0.5 bg-[#EAE5DB] rounded-md">
                    <button
                      type="button"
                      onClick={() =>
                        setHeaderSettings((prev) => ({
                          ...prev,
                          titlePlacement: 'top',
                          titleOffsetY: 0,
                        }))
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                        headerSettings.titlePlacement === 'top'
                          ? 'bg-white text-[#141416] shadow-xs'
                          : 'text-[#57534E] hover:text-[#141416]'
                      }`}
                    >
                      <ArrowUpToLine size={11} />
                      Top
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setHeaderSettings((prev) => ({
                          ...prev,
                          titlePlacement: 'bottom',
                          titleOffsetY: 0,
                        }))
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                        headerSettings.titlePlacement === 'bottom'
                          ? 'bg-white text-[#141416] shadow-xs'
                          : 'text-[#57534E] hover:text-[#141416]'
                      }`}
                    >
                      <ArrowDownToLine size={11} />
                      Bottom
                    </button>
                  </div>

                  <div className="inline-flex items-center border border-[#DDD7CC] rounded-md bg-white">
                    <button
                      type="button"
                      aria-label="Nudge title left"
                      title="Nudge title left"
                      onClick={() =>
                        setHeaderSettings((prev) => ({
                          ...prev,
                          titleOffsetX: Math.max(-40, prev.titleOffsetX - 2),
                        }))
                      }
                      className="p-1 text-[#57534E] hover:text-[#141416] cursor-pointer"
                    >
                      <ArrowLeft size={11} />
                    </button>
                    <button
                      type="button"
                      aria-label="Nudge title up"
                      title="Nudge title up"
                      onClick={() =>
                        setHeaderSettings((prev) => ({
                          ...prev,
                          titleOffsetY: Math.max(-25, prev.titleOffsetY - 1),
                        }))
                      }
                      className="p-1 text-[#57534E] hover:text-[#141416] cursor-pointer"
                    >
                      <ArrowUp size={11} />
                    </button>
                    <button
                      type="button"
                      aria-label="Nudge title down"
                      title="Nudge title down"
                      onClick={() =>
                        setHeaderSettings((prev) => ({
                          ...prev,
                          titleOffsetY: Math.min(25, prev.titleOffsetY + 1),
                        }))
                      }
                      className="p-1 text-[#57534E] hover:text-[#141416] cursor-pointer"
                    >
                      <ArrowDown size={11} />
                    </button>
                    <button
                      type="button"
                      aria-label="Nudge title right"
                      title="Nudge title right"
                      onClick={() =>
                        setHeaderSettings((prev) => ({
                          ...prev,
                          titleOffsetX: Math.min(40, prev.titleOffsetX + 2),
                        }))
                      }
                      className="p-1 text-[#57534E] hover:text-[#141416] cursor-pointer"
                    >
                      <ArrowRight size={11} />
                    </button>
                  </div>

                  <span className="font-mono text-[11px] text-[#636059]">
                    X:{headerSettings.titleOffsetX}% Y:{headerSettings.titleOffsetY}mm
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setHeaderSettings((prev) => ({
                        ...prev,
                        titleAlign: 'center',
                        titleOffsetX: 0,
                        titleOffsetY: 0,
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#DDD7CC] bg-white text-[#141416] hover:bg-[#EFE9DB] text-[11px] font-medium cursor-pointer"
                  >
                    <Crosshair size={11} />
                    Snap Center
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAlignmentGuides((g) => !g)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium cursor-pointer transition-colors ${
                      showAlignmentGuides
                        ? 'bg-[#141416] text-white border-[#141416]'
                        : 'bg-white text-[#57534E] border-[#DDD7CC] hover:text-[#141416]'
                    }`}
                  >
                    <Ruler size={11} />
                    Guides
                  </button>
                </div>
              </div>
            </div>

            {statusFeedback && (
              <div className="px-4 py-2 bg-[#141416] text-white text-xs font-medium rounded-lg flex items-center justify-between gap-2">
                <span>{statusFeedback}</span>
              </div>
            )}

            <div className="bg-[#EAE5DB] border border-[#DDD7CC] rounded-xl min-h-[680px]">
              <PosterCanvas
                template={activeTemplate}
                effectiveTheme={effectiveTheme}
                movies={activeMovies}
                ratioKey={ratioKey}
                orientationMode={orientationMode}
                customWidthIn={customWidthIn}
                customHeightIn={customHeightIn}
                frameMode={frameMode}
                slotMode={slotMode}
                zoomPercent={zoomPercent}
                selectedSlotId={selectedSlotId}
                customizations={customizations}
                headerSettings={headerSettings}
                passes={passes}
                isSyncingImdb={isSyncingImdb}
                showAlignmentGuides={showAlignmentGuides}
                activeEyedropperKey={activeEyedropperKey}
                onPickEyedropperColor={handlePickEyedropperColor}
                onCancelEyedropper={() => setActiveEyedropperKey(null)}
                onChangeHeader={(patch) =>
                  setHeaderSettings((prev) => ({ ...prev, ...patch }))
                }
                onFocusTitleEditor={() => {
                  setInspectorTab('title');
                  setTimeout(() => {
                    titleInputRef.current?.focus();
                    titleInputRef.current?.select();
                  }, 30);
                }}
                onFocusBrandEditor={() => setInspectorTab('brand')}
                onSelectSlot={(m: MovieItem) => {
                  setSelectedPassId(null);
                  setSelectedSlotId(m.id);
                  setInspectorTab('movies');
                }}
                onRateSlot={handleRateSlot}
                onRatePass={handleRatePass}
                onSelectPass={(p: MovieNightPass) => {
                  setSelectedSlotId(null);
                  setSelectedPassId(p.id);
                  setInspectorTab('movies');
                }}
              />
            </div>
          </section>

          {/* RIGHT PANEL: Focused 4-Tab Studio Inspector */}
          <aside className="bg-white border border-[#E2DDD3] rounded-xl overflow-hidden lg:sticky lg:top-6">
            <div className="p-2 border-b border-[#EEEAE1] bg-[#FAF8F4]">
              <div className="grid grid-cols-4 gap-1 p-1 bg-[#EAE5DB] rounded-lg">
                {(
                  [
                    { id: 'movies', label: 'Movies', icon: Film },
                    { id: 'theme', label: 'Theme', icon: Palette },
                    { id: 'title', label: 'Title', icon: Type },
                    { id: 'brand', label: 'Brand', icon: Tag },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setInspectorTab(id)}
                    className={`py-1.5 px-1 rounded-md text-[11px] font-medium flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                      inspectorTab === id
                        ? 'bg-white text-[#141416] shadow-xs'
                        : 'text-[#57534E] hover:text-[#141416]'
                    }`}
                  >
                    <Icon size={13} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 space-y-4">
              {inspectorTab === 'movies' && (
                <div className="space-y-4 text-xs">
                  <SlotEditorDrawer
                    embedded
                    template={activeTemplate}
                    selectedMovie={selectedMovie}
                    selectedPass={selectedPass}
                    customization={selectedSlotId ? customizations[selectedSlotId] : undefined}
                    onUpdateSlot={handleUpdateSlot}
                    onUpdatePass={handleUpdatePass}
                    onClose={() => {
                      setSelectedSlotId(null);
                      setSelectedPassId(null);
                    }}
                  />

                  {activeTemplate.id !== 'review-log-a4' &&
                    activeTemplate.id !== 'movie-night-tickets-a4' && (
                      <div className="pt-3.5 border-t border-[#EEEAE1] space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-semibold text-[#141416]">
                            IMDb List &amp; Poster Sync
                          </h3>
                          <span className="font-mono text-[11px] text-[#636059]">
                            {syncedPosterCount}/{activeMovies.length}
                          </span>
                        </div>

                        <label className="block">
                          <span className="text-[11px] text-[#636059] font-medium">
                            Load IMDb Curated List
                          </span>
                          <select
                            value={imdbPresetSource}
                            onChange={(e) => handleApplyImdbPreset(e.target.value)}
                            className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded-md bg-[#FAF8F4] text-[#141416] text-xs"
                          >
                            <option value="auto">Template Default IMDb List</option>
                            <option value="dark-100">IMDb Top 100 Classics</option>
                            <option value="couples-50">IMDb Date-Night &amp; Romance 50</option>
                            <option value="horror-50">IMDb Top 50 Horror</option>
                            <option value="scifi-50">IMDb Top 50 Sci-Fi</option>
                            <option value="nostalgia-50">IMDb 90s &amp; 2000s 50</option>
                            <option value="top10-filmstrip">IMDb Top 10 Showcase</option>
                          </select>
                        </label>

                        <form
                          onSubmit={handleImportCustomImdbTokens}
                          className="space-y-1.5 pt-2 border-t border-[#EEEAE1]"
                        >
                          <span className="text-[11px] text-[#636059] font-medium block">
                            Paste IMDb IDs, URLs, or Movie Titles
                          </span>
                          <textarea
                            rows={3}
                            value={imdbImportText}
                            onChange={(e) => setImdbImportText(e.target.value)}
                            placeholder={'tt0111161, tt0068646\nInception, Parasite'}
                            className="w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded-md bg-[#FAF8F4] text-[#141416] text-xs font-mono"
                          />
                          <button
                            type="submit"
                            disabled={isSyncingImdb || !imdbImportText.trim()}
                            className="w-full py-1.5 px-3 bg-[#141416] text-white font-medium rounded-md hover:bg-[#2C2C30] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isSyncingImdb ? 'Pulling from IMDb...' : 'Pull from IMDb & Place Posters'}
                          </button>
                        </form>
                      </div>
                    )}
                </div>
              )}

              {inspectorTab === 'theme' && (
                <ThemeAndTypographyPanel
                  section="theme"
                  headerSettings={headerSettings}
                  defaultTemplateTitle={getDefaultTemplateTitle(activeTemplate, effectiveSlotCount)}
                  effectiveTheme={effectiveTheme}
                  activePresetId={activePresetId}
                  activeEyedropperKey={activeEyedropperKey}
                  titleInputRef={titleInputRef}
                  onChangeHeader={(patch) =>
                    setHeaderSettings((prev) => ({ ...prev, ...patch }))
                  }
                  onSelectThemePreset={handleSelectThemePreset}
                  onChangeColor={handleChangeColor}
                  onToggleEyedropper={handleToggleEyedropper}
                  onResetThemeColors={handleResetThemeColors}
                />
              )}

              {inspectorTab === 'title' && (
                <ThemeAndTypographyPanel
                  section="title"
                  headerSettings={headerSettings}
                  defaultTemplateTitle={getDefaultTemplateTitle(activeTemplate, effectiveSlotCount)}
                  effectiveTheme={effectiveTheme}
                  activePresetId={activePresetId}
                  activeEyedropperKey={activeEyedropperKey}
                  titleInputRef={titleInputRef}
                  onChangeHeader={(patch) =>
                    setHeaderSettings((prev) => ({ ...prev, ...patch }))
                  }
                  onSelectThemePreset={handleSelectThemePreset}
                  onChangeColor={handleChangeColor}
                  onToggleEyedropper={handleToggleEyedropper}
                  onResetThemeColors={handleResetThemeColors}
                />
              )}

              {inspectorTab === 'brand' && (
                <div className="space-y-4">
                  <ThemeAndTypographyPanel
                    section="brand"
                    headerSettings={headerSettings}
                    defaultTemplateTitle={getDefaultTemplateTitle(
                      activeTemplate,
                      effectiveSlotCount
                    )}
                    effectiveTheme={effectiveTheme}
                    activePresetId={activePresetId}
                    activeEyedropperKey={activeEyedropperKey}
                    titleInputRef={titleInputRef}
                    onChangeHeader={(patch) =>
                      setHeaderSettings((prev) => ({ ...prev, ...patch }))
                    }
                    onSelectThemePreset={handleSelectThemePreset}
                    onChangeColor={handleChangeColor}
                    onToggleEyedropper={handleToggleEyedropper}
                    onResetThemeColors={handleResetThemeColors}
                  />

                  {activeTemplate.id === 'couples-50' && (
                    <div className="pt-3 border-t border-[#EEEAE1] text-xs">
                      <label className="block">
                        <span className="text-[11px] text-[#636059] font-medium">
                          Couple Footer Names
                        </span>
                        <input
                          type="text"
                          value={headerSettings.coupleNames}
                          onChange={(e) =>
                            setHeaderSettings((prev) => ({
                              ...prev,
                              coupleNames: e.target.value,
                            }))
                          }
                          className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded-md bg-[#FAF8F4] text-[#141416]"
                        />
                      </label>
                    </div>
                  )}

                  {activeTemplate.group === 'B' && (
                    <div className="pt-3 border-t border-[#EEEAE1] text-xs">
                      <label className="block">
                        <span className="text-[11px] text-[#636059] font-medium">
                          Footer Quote
                        </span>
                        <input
                          type="text"
                          value={headerSettings.footerQuote}
                          onChange={(e) =>
                            setHeaderSettings((prev) => ({
                              ...prev,
                              footerQuote: e.target.value,
                            }))
                          }
                          className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded-md bg-[#FAF8F4] text-[#141416]"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default TopMoviesCreator;
