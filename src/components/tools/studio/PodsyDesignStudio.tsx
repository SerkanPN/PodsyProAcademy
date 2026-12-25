'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import {
  resolvePosterDimensions,
  type ResolvedPosterDimensions,
} from '@/lib/tools/poster-dimensions';
import {
  exportCanvasSourceAs300DpiJpeg,
  exportCanvasSourceAsMockupJpeg72,
  exportProceduralPosterAs300DpiPng,
  registerPosterMockupExporter,
} from '@/lib/tools/poster-export';
import { ensureAllUnifiedFontsLoaded } from '@/lib/tools/unified-fonts';
import type { AppLocale } from '@/lib/types';
import { STUDIO_COPY } from './studio-copy';
import { createInitialStudioDocument } from './studio-presets';
import { preloadDocumentImages, renderStudioPoster } from './studio-renderer';
import type {
  SavedStudioEntry,
  StudioContentState,
  StudioDocument,
  StudioLayer,
  StudioLayerType,
  StudioSectionId,
} from './studio-types';
import {
  clearDraftForTool,
  deleteFromGallery,
  loadDraftForTool,
  loadSavedGallery,
  saveDraftForTool,
  saveToGallery,
  uid,
} from './studio-utils';
import { StudioCanvasStage } from './StudioCanvasStage';
import { StudioFixedInspector } from './StudioFixedInspector';
import {
  StudioCropModal,
  StudioFontModal,
  StudioGalleryModal,
  StudioShortcutsModal,
} from './StudioModals';

interface PodsyDesignStudioProps {
  slug: string;
  locale?: AppLocale;
  displayName?: string;
}

const DEFAULT_OPEN_SECTIONS: Record<StudioSectionId, boolean> = {
  history: false,
  templates: true,
  canvas: false,
  transform: false,
  align: false,
  layers: false,
  typography: false,
  colors: false,
  border: false,
  image: false,
  filters: false,
  decor: false,
  slots: false,
  content: true,
};

const MAX_HISTORY = 40;

function cloneDoc(doc: StudioDocument): StudioDocument {
  return JSON.parse(JSON.stringify(doc)) as StudioDocument;
}

function buildDefaultLayer(
  type: StudioLayerType,
  doc: StudioDocument,
  extra?: Partial<StudioLayer>
): StudioLayer {
  const base: StudioLayer = {
    id: uid(type),
    name: type.replace('-', ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
    type,
    x: 50,
    y: 50,
    w: type === 'divider' ? 56 : type === 'brand-bar' ? 88 : type === 'stripes' ? 92 : 34,
    h: type === 'divider' ? 4 : type === 'brand-bar' ? 7 : type === 'player-bar' ? 14 : type === 'soundwave' ? 14 : type === 'stripes' ? 10 : 12,
    offsetX: 0,
    offsetY: 0,
    scale: 100,
    rotation: 0,
    opacity: 100,
    flipH: false,
    flipV: false,
    visible: true,
    locked: false,
    blendMode: 'source-over',
    text:
      type === 'text'
        ? 'NEW HEADLINE'
        : type === 'arc-text'
        ? 'CURVED EDITION'
        : type === 'badge'
        ? 'LIMITED'
        : type === 'brand-bar'
        ? doc.content.brandBarText
        : undefined,
    fontFamily: type === 'arc-text' ? doc.fonts.spiral : doc.fonts.title,
    fontSize: type === 'text' ? 38 : 26,
    fontWeight: 700,
    fontStyle: 'normal',
    textAlign: 'center',
    letterSpacing: 1.5,
    lineHeight: 1.2,
    textCase: 'none',
    textColor: doc.colors.ink,
    fill: doc.colors.accent,
    stroke: doc.colors.ink,
    strokeWidth: 0,
    borderStyle: 'solid',
    borderRadius: 8,
    groupId: null,
    shadowEnabled: false,
    shadowColor: '#000000',
    shadowOpacity: 28,
    shadowBlur: 12,
    shadowX: 0,
    shadowY: 4,
    shapeKind: 'rounded-rect',
    iconKind: 'star',
    arcCurve: 140,
    rating: 5,
    qrValue: doc.content.qrUrl || 'https://podsy.pro',
    barcodeValue: doc.content.barcodeValue || '880202648219',
    playerTitle: doc.content.songTitle,
    playerArtist: doc.content.artist,
    playerProgress: doc.content.playerProgress,
    stripeColors: doc.content.stripeColors,
    waveColors: doc.content.waveColors,
  };
  return { ...base, ...extra };
}

export function PodsyDesignStudio({
  slug,
  locale = 'en',
  displayName,
}: PodsyDesignStudioProps) {
  const safeLocale: AppLocale = locale === 'tr' || locale === 'id' ? locale : 'en';
  const copy = STUDIO_COPY[safeLocale];

  const [doc, setDoc] = useState<StudioDocument>(() =>
    createInitialStudioDocument(slug, displayName)
  );
  const [history, setHistory] = useState<StudioDocument[]>(() => [
    createInitialStudioDocument(slug, displayName),
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [openSections, setOpenSections] = useState<Record<StudioSectionId, boolean>>(
    DEFAULT_OPEN_SECTIONS
  );

  // Recovery & Modals
  const [recoveryDraft, setRecoveryDraft] = useState<StudioDocument | null>(null);
  const [fontModalTarget, setFontModalTarget] = useState<
    keyof StudioDocument['fonts'] | 'layer' | null
  >(null);
  const [cropModalTarget, setCropModalTarget] = useState<'base' | 'layer' | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryEntries, setGalleryEntries] = useState<SavedStudioEntry[]>([]);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [eyedropperTarget, setEyedropperTarget] = useState<string | null>(null);

  // Export feedback
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const docRef = useRef(doc);
  docRef.current = doc;
  const historyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load unified fonts and check saved draft/gallery on mount
  useEffect(() => {
    ensureAllUnifiedFontsLoaded();
    setGalleryEntries(loadSavedGallery());
    const draft = loadDraftForTool(slug);
    if (draft && draft.updatedAt > 0) {
      setRecoveryDraft(draft);
    }
  }, [slug]);

  // Debounced autosave draft
  useEffect(() => {
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      saveDraftForTool(doc);
    }, 600);
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [doc]);

  // Commit history snapshot cleanly
  const pushHistory = useCallback((snapshot: StudioDocument) => {
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      const next = [...sliced, cloneDoc(snapshot)].slice(-MAX_HISTORY);
      setHistoryIndex(next.length - 1);
      return next;
    });
  }, [historyIndex]);

  const applyDocChange = useCallback(
    (updater: (prev: StudioDocument) => StudioDocument, recordHistory = true) => {
      setDoc((prev) => {
        const next = updater(prev);
        next.updatedAt = Date.now();
        if (recordHistory) {
          if (historyTimerRef.current) clearTimeout(historyTimerRef.current);
          historyTimerRef.current = setTimeout(() => {
            pushHistory(next);
          }, 180);
        }
        return next;
      });
    },
    [pushHistory]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setDoc(cloneDoc(history[nextIdx]));
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setDoc(cloneDoc(history[nextIdx]));
  }, [history, historyIndex]);

  const handleScrubHistory = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= history.length) return;
      setHistoryIndex(idx);
      setDoc(cloneDoc(history[idx]));
    },
    [history]
  );

  // Patch helpers
  const onPatchDoc = useCallback(
    (patch: Partial<StudioDocument>) => {
      applyDocChange((prev) => ({ ...prev, ...patch }));
    },
    [applyDocChange]
  );

  const onPatchContent = useCallback(
    (patch: Partial<StudioContentState>) => {
      applyDocChange((prev) => ({
        ...prev,
        content: { ...prev.content, ...patch },
      }));
    },
    [applyDocChange]
  );

  const onPatchColors = useCallback(
    (patch: Partial<StudioDocument['colors']>) => {
      applyDocChange((prev) => ({
        ...prev,
        colors: { ...prev.colors, ...patch },
      }));
    },
    [applyDocChange]
  );

  const onPatchFonts = useCallback(
    (patch: Partial<StudioDocument['fonts']>) => {
      applyDocChange((prev) => ({
        ...prev,
        fonts: { ...prev.fonts, ...patch },
      }));
    },
    [applyDocChange]
  );

  const onPatchFilters = useCallback(
    (patch: Partial<StudioDocument['filters']>) => {
      applyDocChange((prev) => ({
        ...prev,
        filters: { ...prev.filters, ...patch },
      }));
    },
    [applyDocChange]
  );

  const onPatchBorderShadow = useCallback(
    (patch: Partial<StudioDocument['borderShadow']>) => {
      applyDocChange((prev) => ({
        ...prev,
        borderShadow: { ...prev.borderShadow, ...patch },
      }));
    },
    [applyDocChange]
  );

  const onPatchView = useCallback(
    (patch: Partial<StudioDocument['view']>) => {
      applyDocChange((prev) => ({
        ...prev,
        view: { ...prev.view, ...patch },
      }));
    },
    [applyDocChange]
  );

  const onPatchBg = useCallback(
    (patch: Partial<StudioDocument['bg']>) => {
      applyDocChange((prev) => ({
        ...prev,
        bg: { ...prev.bg, ...patch },
      }));
    },
    [applyDocChange]
  );

  // Layer actions
  const onAddLayer = useCallback(
    (type: StudioLayerType, extra?: Partial<StudioLayer>) => {
      let addedId = '';
      applyDocChange((prev) => {
        const layer = buildDefaultLayer(type, prev, extra);
        addedId = layer.id;
        return { ...prev, layers: [...prev.layers, layer] };
      });
      if (addedId) setSelectedLayerIds([addedId]);
    },
    [applyDocChange]
  );

  const onUpdateLayer = useCallback(
    (id: string, patch: Partial<StudioLayer>, recordHistory = true) => {
      applyDocChange(
        (prev) => ({
          ...prev,
          layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        }),
        recordHistory
      );
    },
    [applyDocChange]
  );

  const onDeleteSelected = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    applyDocChange((prev) => ({
      ...prev,
      layers: prev.layers.filter((l) => !selectedLayerIds.includes(l.id)),
    }));
    setSelectedLayerIds([]);
  }, [applyDocChange, selectedLayerIds]);

  const onDuplicateSelected = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    const newIds: string[] = [];
    applyDocChange((prev) => {
      const clones = prev.layers
        .filter((l) => selectedLayerIds.includes(l.id))
        .map((l) => {
          const nid = uid(l.type);
          newIds.push(nid);
          return {
            ...l,
            id: nid,
            name: `${l.name} Copy`,
            x: Math.min(95, l.x + 3),
            y: Math.min(95, l.y + 3),
          };
        });
      return { ...prev, layers: [...prev.layers, ...clones] };
    });
    if (newIds.length) setSelectedLayerIds(newIds);
  }, [applyDocChange, selectedLayerIds]);

  const onOrderLayer = useCallback(
    (dir: 'front' | 'up' | 'down' | 'back') => {
      const id = selectedLayerIds[0];
      if (!id) return;
      applyDocChange((prev) => {
        const idx = prev.layers.findIndex((l) => l.id === id);
        if (idx === -1) return prev;
        const arr = [...prev.layers];
        const [item] = arr.splice(idx, 1);
        if (dir === 'front') arr.push(item);
        else if (dir === 'back') arr.unshift(item);
        else if (dir === 'up') arr.splice(Math.min(arr.length, idx + 1), 0, item);
        else arr.splice(Math.max(0, idx - 1), 0, item);
        return { ...prev, layers: arr };
      });
    },
    [applyDocChange, selectedLayerIds]
  );

  const onAlignSelected = useCallback(
    (
      mode:
        | 'left'
        | 'cx'
        | 'right'
        | 'top'
        | 'cy'
        | 'bottom'
        | 'center'
        | 'dist-h'
        | 'dist-v'
    ) => {
      if (selectedLayerIds.length === 0) return;
      applyDocChange((prev) => {
        const sel = prev.layers.filter((l) => selectedLayerIds.includes(l.id));
        if (mode === 'dist-h' && sel.length >= 3) {
          const sorted = [...sel].sort((a, b) => a.x - b.x);
          const minX = sorted[0].x;
          const maxX = sorted[sorted.length - 1].x;
          const step = (maxX - minX) / (sorted.length - 1);
          const map = new Map(sorted.map((s, i) => [s.id, minX + step * i]));
          return {
            ...prev,
            layers: prev.layers.map((l) => (map.has(l.id) ? { ...l, x: map.get(l.id)! } : l)),
          };
        }
        if (mode === 'dist-v' && sel.length >= 3) {
          const sorted = [...sel].sort((a, b) => a.y - b.y);
          const minY = sorted[0].y;
          const maxY = sorted[sorted.length - 1].y;
          const step = (maxY - minY) / (sorted.length - 1);
          const map = new Map(sorted.map((s, i) => [s.id, minY + step * i]));
          return {
            ...prev,
            layers: prev.layers.map((l) => (map.has(l.id) ? { ...l, y: map.get(l.id)! } : l)),
          };
        }
        return {
          ...prev,
          layers: prev.layers.map((l) => {
            if (!selectedLayerIds.includes(l.id)) return l;
            if (mode === 'left') return { ...l, x: Math.max(l.w / 2, 10) };
            if (mode === 'cx') return { ...l, x: 50 };
            if (mode === 'right') return { ...l, x: Math.min(100 - l.w / 2, 90) };
            if (mode === 'top') return { ...l, y: Math.max(l.h / 2, 8) };
            if (mode === 'cy') return { ...l, y: 50 };
            if (mode === 'bottom') return { ...l, y: Math.min(100 - l.h / 2, 92) };
            if (mode === 'center') return { ...l, x: 50, y: 50 };
            return l;
          }),
        };
      });
    },
    [applyDocChange, selectedLayerIds]
  );

  const onGroupSelected = useCallback(
    (group: boolean) => {
      const gid: string | null = group ? uid('grp') : null;
      applyDocChange((prev) => ({
        ...prev,
        layers: prev.layers.map((l) =>
          selectedLayerIds.includes(l.id) ? { ...l, groupId: gid } : l
        ),
      }));
    },
    [applyDocChange, selectedLayerIds]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (mod && ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        onDuplicateSelected();
        return;
      }
      if (e.key.toLowerCase() === 'g' && !mod) {
        e.preventDefault();
        onPatchView({ showGrid: !docRef.current.view.showGrid });
        return;
      }
      if (e.key.toLowerCase() === 'r' && !mod) {
        e.preventDefault();
        onPatchView({ showRulers: !docRef.current.view.showRulers });
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerIds.length > 0) {
        e.preventDefault();
        onDeleteSelected();
        return;
      }
      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
        selectedLayerIds.length > 0
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 5 : 1;
        applyDocChange((prev) => ({
          ...prev,
          layers: prev.layers.map((l) => {
            if (!selectedLayerIds.includes(l.id) || l.locked) return l;
            if (e.key === 'ArrowLeft') return { ...l, x: l.x - step };
            if (e.key === 'ArrowRight') return { ...l, x: l.x + step };
            if (e.key === 'ArrowUp') return { ...l, y: l.y - step };
            return { ...l, y: l.y + step };
          }),
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    onDuplicateSelected,
    onDeleteSelected,
    onPatchView,
    selectedLayerIds,
    applyDocChange,
  ]);

  // Register global 72 DPI JPEG Mockup Studio exporter
  useEffect(() => {
    const unregister = registerPosterMockupExporter(async () => {
      const current = docRef.current;
      const dims = resolvePosterDimensions(
        current.ratioId,
        current.orientation,
        current.customWidthIn,
        current.customHeightIn
      );
      const off = document.createElement('canvas');
      off.width = Math.min(3200, Math.max(1200, dims.px72.w));
      off.height = Math.round(off.width / dims.aspectRatio);
      const ctx = off.getContext('2d');
      if (!ctx) return null;
      const images = await preloadDocumentImages(current);
      renderStudioPoster(ctx, off.width, off.height, current, images);
      const url = await exportCanvasSourceAsMockupJpeg72(off, dims, 0.92, current.bg.color || '#ffffff');
      off.width = 0;
      off.height = 0;
      return url;
    });
    return unregister;
  }, []);

  // True 300 DPI PNG / JPEG export handlers
  const handleExportPng = useCallback(async (dims: ResolvedPosterDimensions) => {
    setExporting(true);
    setExportProgress(5);
    try {
      const current = docRef.current;
      const images = await preloadDocumentImages(current);
      await exportProceduralPosterAs300DpiPng(
        dims,
        (ctx, totalW, totalH) => {
          renderStudioPoster(ctx, totalW, totalH, current, images);
        },
        `${current.toolSlug}-${dims.widthIn}x${dims.heightIn}in-300dpi.png`,
        (pct) => setExportProgress(pct)
      );
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  }, []);

  const handleExportJpeg = useCallback(async (dims: ResolvedPosterDimensions) => {
    setExporting(true);
    setExportProgress(20);
    try {
      const current = docRef.current;
      const images = await preloadDocumentImages(current);
      const maxEdge = 4800;
      const w = dims.aspectRatio >= 1 ? maxEdge : Math.round(maxEdge * dims.aspectRatio);
      const h = dims.aspectRatio >= 1 ? Math.round(maxEdge / dims.aspectRatio) : maxEdge;
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d');
      if (ctx) {
        renderStudioPoster(ctx, w, h, current, images);
        setExportProgress(65);
        await exportCanvasSourceAs300DpiJpeg(
          off,
          dims,
          `${current.toolSlug}-${dims.widthIn}x${dims.heightIn}in-300dpi.jpg`,
          0.94,
          current.bg.color || '#ffffff'
        );
      }
      off.width = 0;
      off.height = 0;
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  }, []);

  // Capture current design thumbnail into one of 8 Multi-Slot frames
  const handleCaptureCurrentToSlot = useCallback(
    async (idx: number) => {
      const current = docRef.current;
      const off = document.createElement('canvas');
      off.width = 480;
      off.height = Math.round(480 / resolvePosterDimensions(current.ratioId, current.orientation, current.customWidthIn, current.customHeightIn).aspectRatio);
      const ctx = off.getContext('2d');
      if (!ctx) return;
      const images = await preloadDocumentImages({ ...current, multiSlotMode: false });
      renderStudioPoster(ctx, off.width, off.height, { ...current, multiSlotMode: false }, images);
      const thumb = off.toDataURL('image/jpeg', 0.8);
      off.width = 0;
      off.height = 0;
      applyDocChange((prev) => ({
        ...prev,
        slots: prev.slots.map((sl, i) =>
          i === idx
            ? { ...sl, imageUrl: thumb, title: prev.content.title || `Print ${i + 1}`, toolSlug: prev.toolSlug }
            : sl
        ),
      }));
    },
    [applyDocChange]
  );

  // Save current design to local gallery collection
  const handleSaveToGallery = useCallback((name: string) => {
    const current = docRef.current;
    let thumb = '';
    const live = canvasRef.current;
    if (live && live.width > 0 && live.height > 0) {
      const t = document.createElement('canvas');
      t.width = 180;
      t.height = Math.round((180 * live.height) / live.width);
      const ctx = t.getContext('2d');
      if (ctx) {
        ctx.drawImage(live, 0, 0, t.width, t.height);
        thumb = t.toDataURL('image/jpeg', 0.72);
      }
    }
    const entry: SavedStudioEntry = {
      id: uid('saved'),
      name,
      toolSlug: current.toolSlug,
      thumbnail: thumb,
      updatedAt: Date.now(),
      doc: cloneDoc(current),
    };
    setGalleryEntries(saveToGallery(entry));
  }, []);

  // Native Eyedropper API fallback to canvas click pick
  const handleStartEyedropper = useCallback(async (target: string) => {
    const win = window as unknown as {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    };
    if (typeof win.EyeDropper === 'function') {
      try {
        const res = await new win.EyeDropper().open();
        if (res?.sRGBHex) {
          onPatchColors({ [target]: res.sRGBHex });
          return;
        }
      } catch {
        // User cancelled or unsupported — fall back to stage picker
      }
    }
    setEyedropperTarget(target);
  }, [onPatchColors]);

  const currentFontValue = useMemo(() => {
    if (!fontModalTarget) return 'Oswald';
    if (fontModalTarget === 'layer') {
      const sel = doc.layers.find((l) => l.id === selectedLayerIds[0]);
      return sel?.fontFamily || 'Oswald';
    }
    return doc.fonts[fontModalTarget] || 'Oswald';
  }, [fontModalTarget, doc.fonts, doc.layers, selectedLayerIds]);

  const selectedLayer = useMemo(
    () => (selectedLayerIds[0] ? doc.layers.find((l) => l.id === selectedLayerIds[0]) || null : null),
    [doc.layers, selectedLayerIds]
  );

  const handleResetDesign = useCallback(() => {
    const fresh = createInitialStudioDocument(slug, displayName);
    setDoc(fresh);
    setHistory([cloneDoc(fresh)]);
    setHistoryIndex(0);
    setSelectedLayerIds([]);
    clearDraftForTool(slug);
  }, [slug, displayName]);

  return (
    <div className="relative flex w-full flex-col overflow-hidden bg-[#0E0E10] text-zinc-100">
      {/* Session Recovery Banner */}
      {recoveryDraft && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-950/40 px-4 py-2 text-xs text-amber-100">
          <span className="flex items-center gap-2 font-medium">
            <History className="h-3.5 w-3.5 text-amber-400" />
            <span>{copy.recoverDesc}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDoc(cloneDoc(recoveryDraft));
                setHistory([cloneDoc(recoveryDraft)]);
                setHistoryIndex(0);
                setRecoveryDraft(null);
              }}
              className="rounded-md bg-[#F1641E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#D95314]"
            >
              {copy.recoverBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                clearDraftForTool(slug);
                setRecoveryDraft(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-900/40"
            >
              <RotateCcw className="h-3 w-3" />
              {copy.discardBtn}
            </button>
            <button
              type="button"
              onClick={() => setRecoveryDraft(null)}
              className="rounded p-0.5 text-amber-300 hover:text-white"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Fixed Unified Studio Shell: Permanent 14-Block Inspector (Left) + Crisp Canvas 2D Stage (Right) */}
      <div className="flex min-h-[620px] w-full flex-col lg:flex-row">
        <StudioFixedInspector
          doc={doc}
          copy={copy}
          locale={safeLocale}
          selectedLayerIds={selectedLayerIds}
          onSelectLayers={setSelectedLayerIds}
          openSections={openSections}
          onToggleSection={(id) =>
            setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }))
          }
          onPatchDoc={onPatchDoc}
          onPatchContent={onPatchContent}
          onPatchColors={onPatchColors}
          onPatchFonts={onPatchFonts}
          onPatchFilters={onPatchFilters}
          onPatchBorderShadow={onPatchBorderShadow}
          onPatchView={onPatchView}
          onPatchBg={onPatchBg}
          onAddLayer={onAddLayer}
          onUpdateLayer={(id, patch) => onUpdateLayer(id, patch, true)}
          onDeleteSelected={onDeleteSelected}
          onDuplicateSelected={onDuplicateSelected}
          onOrderLayer={onOrderLayer}
          onAlignSelected={onAlignSelected}
          onGroupSelected={onGroupSelected}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={historyIndex > 0}
          canRedo={historyIndex < history.length - 1}
          historyIndex={historyIndex}
          historyLength={history.length}
          onScrubHistory={handleScrubHistory}
          onOpenFontModal={(target) => setFontModalTarget(target)}
          onOpenCropModal={(target) => setCropModalTarget(target)}
          onOpenGallery={() => setGalleryOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onResetDesign={handleResetDesign}
          onStartEyedropper={handleStartEyedropper}
          onExportPng={handleExportPng}
          onExportJpeg={handleExportJpeg}
          exporting={exporting}
          exportProgress={exportProgress}
          onCaptureCurrentToSlot={handleCaptureCurrentToSlot}
        />

        <StudioCanvasStage
          doc={doc}
          copy={copy}
          canvasRef={canvasRef}
          selectedLayerIds={selectedLayerIds}
          onSelectLayers={setSelectedLayerIds}
          onUpdateLayer={onUpdateLayer}
          onPatchView={onPatchView}
          onToggleMultiSlot={(multiSlotMode) => onPatchDoc({ multiSlotMode })}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={historyIndex > 0}
          canRedo={historyIndex < history.length - 1}
          eyedropperActive={Boolean(eyedropperTarget)}
          onEyedropperPick={(hex) => {
            if (eyedropperTarget) {
              onPatchColors({ [eyedropperTarget]: hex });
            }
            setEyedropperTarget(null);
          }}
          onEyedropperCancel={() => setEyedropperTarget(null)}
        />
      </div>

      {/* Unified Modals */}
      <StudioFontModal
        open={Boolean(fontModalTarget)}
        value={currentFontValue}
        locale={safeLocale}
        copy={copy}
        onSelect={(family) => {
          if (fontModalTarget === 'layer' && selectedLayer) {
            onUpdateLayer(selectedLayer.id, { fontFamily: family }, true);
          } else if (fontModalTarget && fontModalTarget !== 'layer') {
            onPatchFonts({ [fontModalTarget]: family });
          }
        }}
        onClose={() => setFontModalTarget(null)}
      />

      <StudioCropModal
        open={Boolean(cropModalTarget)}
        copy={copy}
        cropX={doc.view.artworkCropX}
        cropY={doc.view.artworkCropY}
        cropW={doc.view.artworkCropW}
        cropH={doc.view.artworkCropH}
        imageUrl={
          cropModalTarget === 'layer' && selectedLayer?.imageUrl
            ? selectedLayer.imageUrl
            : doc.content.photoUrl
        }
        onApply={(next) => {
          onPatchView({
            artworkCropX: next.cropX,
            artworkCropY: next.cropY,
            artworkCropW: next.cropW,
            artworkCropH: next.cropH,
          });
        }}
        onClose={() => setCropModalTarget(null)}
      />

      <StudioGalleryModal
        open={galleryOpen}
        copy={copy}
        entries={galleryEntries}
        currentName={doc.content.title || doc.name}
        onSaveCurrent={handleSaveToGallery}
        onLoad={(loadedDoc) => {
          setDoc(cloneDoc(loadedDoc));
          pushHistory(loadedDoc);
        }}
        onDelete={(id) => setGalleryEntries(deleteFromGallery(id))}
        onClose={() => setGalleryOpen(false)}
      />

      <StudioShortcutsModal
        open={shortcutsOpen}
        copy={copy}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}

export default PodsyDesignStudio;
