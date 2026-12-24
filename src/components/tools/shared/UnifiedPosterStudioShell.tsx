'use client';

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Bold,
  Camera,
  Check,
  ChevronDown,
  ChevronsDown,
  ChevronsUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Frame,
  Grid,
  Group,
  ImagePlus,
  Italic,
  Layers,
  Lock,
  Maximize2,
  Minus,
  Move,
  Palette,
  Pipette,
  Plus,
  Redo2,
  RefreshCw,
  Ruler,
  Save,
  Search,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Ungroup,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { NativeToolRunner } from '@/components/tools/NativeToolRunner';
import { PosterSizeControls } from '@/components/tools/shared/PosterSizeControls';
import { UnifiedFontPicker } from '@/components/tools/shared/UnifiedFontPicker';
import {
  getToolCategory,
  TOOL_CATEGORY_LABELS,
  TOOL_CATEGORY_ORDER,
} from '@/lib/tools/categories';
import {
  resolvePosterDimensions,
  type PosterOrientation,
  type ResolvedPosterDimensions,
  type UnifiedPosterRatioId,
} from '@/lib/tools/poster-dimensions';
import { captureBestMockupJpeg72Dpi } from '@/lib/tools/poster-export';
import {
  ensureUnifiedFontLoaded,
  getUnifiedFontCssStack,
} from '@/lib/tools/unified-fonts';
import { compositePosterForExport } from '@/lib/tools/unified-overlay-renderer';
import { UNIFIED_STUDIO_COPY } from '@/lib/tools/unified-studio-copy';
import {
  alignOverlayLayers,
  createImageOverlayLayer,
  createOverlayLayerId,
  createShapeOverlayLayer,
  createTextOverlayLayer,
  DEFAULT_GUIDE_SETTINGS,
  distributeOverlayLayers,
  duplicateOverlayLayers,
  reorderOverlayLayer,
  UNIFIED_BLEND_MODES,
  UNIFIED_COLOR_PALETTES,
  UNIFIED_POSTER_FILTER_CSS,
  type AlignMode,
  type UnifiedBlendMode,
  type UnifiedFrameMode,
  type UnifiedGuideSettings,
  type UnifiedOverlayLayer,
  type UnifiedPosterFilter,
  type UnifiedShapeKind,
  type UnifiedStageMode,
  type UnifiedStudioTab,
} from '@/lib/tools/unified-studio-types';
import type { AppLocale, ToolCategory } from '@/lib/types';

export interface UnifiedToolSwitcherItem {
  slug: string;
  title: string;
  category?: string | null;
  categoryLabel?: string | null;
  isNative?: boolean;
  allowed?: boolean;
}

export interface UnifiedPosterStudioHandle {
  captureMockupJpeg72: () => Promise<string | null>;
}

interface UnifiedPosterStudioShellProps {
  activeSlug: string;
  activeTitle: string;
  locale: AppLocale;
  tools: UnifiedToolSwitcherItem[];
  onSelectToolSlug: (slug: string) => void;
  onBackToGrid?: () => void;
  onSendArtworkToMockup?: (dataUrl: string) => void;
  onSaveArtwork?: (dataUrl: string) => void;
  savingDesign?: boolean;
  activeNiche?: string;
  onUploadDirectToMockup?: (dataUrl: string) => void;
}

const FRAME_OPTIONS: UnifiedFrameMode[] = [
  'flat',
  'matte-black',
  'natural-oak',
  'gallery-white',
  'walnut',
];

const FILTER_OPTIONS: UnifiedPosterFilter[] = [
  'none',
  'grayscale',
  'sepia',
  'warm',
  'cool',
  'vintage',
  'high-contrast',
  'muted',
];

const SHAPE_LIBRARY: Array<{ kind: UnifiedShapeKind; label: string }> = [
  { kind: 'rect', label: 'Rect' },
  { kind: 'rounded-rect', label: 'Card' },
  { kind: 'circle', label: 'Circle' },
  { kind: 'pill', label: 'Pill' },
  { kind: 'line', label: 'Line' },
  { kind: 'double-line', label: 'Double' },
  { kind: 'star', label: 'Star' },
  { kind: 'heart', label: 'Heart' },
  { kind: 'badge', label: 'Badge' },
  { kind: 'frame-border', label: 'Border' },
  { kind: 'corner-ornament', label: 'Corner' },
  { kind: 'barcode', label: 'Barcode' },
  { kind: 'vinyl-mark', label: 'Vinyl' },
];

const FRAME_STYLE_CLASSES: Record<UnifiedFrameMode, string> = {
  flat: 'shadow-[0_24px_60px_rgba(0,0,0,0.6)]',
  'matte-black':
    'p-3 bg-[#141416] ring-1 ring-white/10 shadow-[0_28px_70px_rgba(0,0,0,0.75)]',
  'natural-oak':
    'p-3.5 bg-gradient-to-br from-[#D6B083] via-[#C39869] to-[#A77D52] shadow-[0_28px_70px_rgba(0,0,0,0.65)]',
  'gallery-white':
    'p-3.5 bg-[#F5F4F0] ring-1 ring-black/15 shadow-[0_28px_70px_rgba(0,0,0,0.6)]',
  walnut:
    'p-3.5 bg-gradient-to-br from-[#5B3E2B] via-[#4A3122] to-[#362216] shadow-[0_28px_70px_rgba(0,0,0,0.75)]',
};

type DragKind = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate';

interface DragState {
  kind: DragKind;
  layerId: string;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  origRot: number;
  centerX: number;
  centerY: number;
  stageW: number;
  stageH: number;
  moved: boolean;
}

function renderInlineShapeSvg(layer: UnifiedOverlayLayer) {
  const kind = layer.shapeKind || 'rect';
  const fill = layer.bgOpacity > 0 ? layer.color : 'none';
  const stroke = layer.borderWidth > 0 ? layer.borderColor || layer.color : 'none';
  const sw = Math.max(0, layer.borderWidth || 0);

  if (kind === 'circle') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
        <ellipse cx="50" cy="50" rx="48" ry="48" fill={fill} stroke={stroke} strokeWidth={sw} />
      </svg>
    );
  }
  if (kind === 'rounded-rect' || kind === 'pill') {
    const rx = kind === 'pill' ? 50 : Math.min(40, layer.borderRadius || 12);
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
        <rect x="2" y="2" width="96" height="96" rx={rx} fill={fill} stroke={stroke} strokeWidth={sw} />
      </svg>
    );
  }
  if (kind === 'line') {
    return (
      <svg viewBox="0 0 100 12" className="h-full w-full" preserveAspectRatio="none">
        <line x1="0" y1="6" x2="100" y2="6" stroke={layer.color} strokeWidth="4" />
      </svg>
    );
  }
  if (kind === 'double-line') {
    return (
      <svg viewBox="0 0 100 20" className="h-full w-full" preserveAspectRatio="none">
        <line x1="0" y1="5" x2="100" y2="5" stroke={layer.color} strokeWidth="2.5" />
        <line x1="0" y1="15" x2="100" y2="15" stroke={layer.color} strokeWidth="2.5" />
      </svg>
    );
  }
  if (kind === 'star') {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 === 0 ? 48 : 21;
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
    }).join(' ');
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <polygon points={pts} fill={layer.color} stroke={stroke} strokeWidth={sw} />
      </svg>
    );
  }
  if (kind === 'heart') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <path
          d="M50 88 C18 64 4 40 16 20 C26 6 44 10 50 26 C56 10 74 6 84 20 C96 40 82 64 50 88 Z"
          fill={layer.color}
          stroke={stroke}
          strokeWidth={sw}
        />
      </svg>
    );
  }
  if (kind === 'badge') {
    const pts = Array.from({ length: 32 }, (_, i) => {
      const r = i % 2 === 0 ? 48 : 40;
      const a = (Math.PI * i) / 16 - Math.PI / 2;
      return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
    }).join(' ');
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <polygon points={pts} fill={layer.color} />
        <circle cx="50" cy="50" r="32" fill="none" stroke={layer.borderColor || '#FFFFFF'} strokeWidth="3" />
      </svg>
    );
  }
  if (kind === 'frame-border') {
    const fw = Math.max(1.2, Math.min(8, (layer.borderWidth || 3) * 0.7));
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
        <rect x="2" y="2" width="96" height="96" fill="none" stroke={layer.color} strokeWidth={fw} />
        <rect x="6" y="6" width="88" height="88" fill="none" stroke={layer.color} strokeWidth={fw * 0.45} />
      </svg>
    );
  }
  if (kind === 'corner-ornament') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <path d="M10 92 L10 10 L92 10" fill="none" stroke={layer.color} strokeWidth="6" />
        <circle cx="24" cy="24" r="6" fill={layer.color} />
      </svg>
    );
  }
  if (kind === 'barcode') {
    const bars = [2, 1, 3, 1, 2, 1, 1, 4, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2];
    let x = 0;
    const total = bars.reduce((a, v, i) => a + v + (i % 2 === 0 ? 1 : 0.8), 0);
    return (
      <svg viewBox={`0 0 ${total} 30`} className="h-full w-full" preserveAspectRatio="none">
        {bars.map((bw, idx) => {
          const rx = x;
          x += bw + (idx % 2 === 0 ? 1 : 0.8);
          return <rect key={idx} x={rx} y="0" width={bw} height="30" fill={layer.color} />;
        })}
      </svg>
    );
  }
  if (kind === 'vinyl-mark') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <circle cx="50" cy="50" r="48" fill={layer.color} />
        <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="50" cy="50" r="33" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="50" cy="50" r="26" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="50" cy="50" r="16" fill="#F1641E" />
        <circle cx="50" cy="50" r="4.5" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="none">
      <rect x="0" y="0" width="100" height="100" fill={fill} stroke={stroke} strokeWidth={sw} />
    </svg>
  );
}

export const UnifiedPosterStudioShell = forwardRef<
  UnifiedPosterStudioHandle,
  UnifiedPosterStudioShellProps
>(function UnifiedPosterStudioShell(
  {
    activeSlug,
    activeTitle,
    locale,
    tools,
    onSelectToolSlug,
    onBackToGrid,
    onSendArtworkToMockup,
    onSaveArtwork,
    savingDesign = false,
    activeNiche,
    onUploadDirectToMockup,
  },
  ref
) {
  const c = UNIFIED_STUDIO_COPY[locale] || UNIFIED_STUDIO_COPY.en;

  const nativeWrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasStageRef = useRef<HTMLDivElement | null>(null);
  const layerImageInputRef = useRef<HTMLInputElement | null>(null);
  const directUploadRef = useRef<HTMLInputElement | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  // Switcher dropdown state
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState('');

  // Studio layout & tab state
  const [activeTab, setActiveTab] = useState<UnifiedStudioTab>('design');
  const [stageMode, setStageMode] = useState<UnifiedStageMode>('tool');
  const [zoom, setZoom] = useState(1);

  // Poster snapshot captured from the active native tool
  const [baseSnapshotUrl, setBaseSnapshotUrl] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Unified size state (3 orientations, 22 ratios + custom inches, 40" min shortest edge)
  const [orientation, setOrientation] = useState<PosterOrientation>('portrait');
  const [ratioId, setRatioId] = useState<UnifiedPosterRatioId>('2:3');
  const [customWidthIn, setCustomWidthIn] = useState(40);
  const [customHeightIn, setCustomHeightIn] = useState(60);

  // Export progress state
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [capturingMockup, setCapturingMockup] = useState(false);

  // Appearance & print guides
  const [frameMode, setFrameMode] = useState<UnifiedFrameMode>('flat');
  const [posterFilter, setPosterFilter] = useState<UnifiedPosterFilter>('none');
  const [guides, setGuides] = useState<UnifiedGuideSettings>(DEFAULT_GUIDE_SETTINGS);
  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const [snapGuideY, setSnapGuideY] = useState<number | null>(null);
  const [customSwatches, setCustomSwatches] = useState<string[]>([
    '#111111',
    '#F1641E',
    '#D4AF37',
    '#2D5A3D',
    '#F5F2EB',
  ]);
  const [styleColor, setStyleColor] = useState('#111111');

  // Unified overlay layers + Undo/Redo history
  const [layers, setLayers] = useState<UnifiedOverlayLayer[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [historyPast, setHistoryPast] = useState<UnifiedOverlayLayer[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<UnifiedOverlayLayer[][]>([]);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);

  const dims: ResolvedPosterDimensions = useMemo(
    () => resolvePosterDimensions(ratioId, orientation, customWidthIn, customHeightIn),
    [ratioId, orientation, customWidthIn, customHeightIn]
  );

  const selectedLayer = useMemo(() => {
    if (selectedIds.length === 0) return null;
    return layers.find((l) => l.id === selectedIds[selectedIds.length - 1]) || null;
  }, [layers, selectedIds]);

  const commitLayers = useCallback(
    (updater: (prev: UnifiedOverlayLayer[]) => UnifiedOverlayLayer[], skipHistory = false) => {
      setLayers((prev) => {
        const next = updater(prev);
        if (!skipHistory) {
          setHistoryPast((past) => [...past.slice(-29), prev]);
          setHistoryFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setHistoryFuture((fut) => [layers, ...fut.slice(0, 29)]);
      setLayers(previous);
      return past.slice(0, -1);
    });
  }, [layers]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((fut) => {
      if (fut.length === 0) return fut;
      const next = fut[0];
      setHistoryPast((past) => [...past.slice(-29), layers]);
      setLayers(next);
      return fut.slice(1);
    });
  }, [layers]);

  const showTempNote = useCallback((msg: string) => {
    setStatusNote(msg);
    window.setTimeout(() => {
      setStatusNote((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  // Reset snapshot when switching tools so users always see the new tool cleanly
  useEffect(() => {
    setBaseSnapshotUrl(null);
    setStageMode('tool');
    setStatusNote(null);
  }, [activeSlug]);

  // Close tool switcher dropdown on outside click
  useEffect(() => {
    if (!switcherOpen) return;
    function onDocClick(e: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [switcherOpen]);

  // Capture base poster from the currently mounted native tool
  const syncBaseSnapshot = useCallback(async (): Promise<string | null> => {
    setSyncing(true);
    try {
      const dataUrl = await captureBestMockupJpeg72Dpi(nativeWrapperRef.current);
      if (dataUrl && dataUrl.length > 120) {
        setBaseSnapshotUrl(dataUrl);
        return dataUrl;
      }
      return null;
    } catch {
      return null;
    } finally {
      setSyncing(false);
    }
  }, []);

  // Auto-detect native tool physical dimensions when syncing
  const captureCompositedMockup = useCallback(async (): Promise<string | null> => {
    setCapturingMockup(true);
    try {
      const freshBase = (await syncBaseSnapshot()) || baseSnapshotUrl;
      const hasOverlays = layers.some((l) => l.visible) || posterFilter !== 'none';
      if (!hasOverlays) {
        return freshBase;
      }
      const dataUrl = (await compositePosterForExport({
        baseDataUrl: freshBase,
        layers,
        dims,
        filter: posterFilter,
        format: 'mockup72',
      })) as string;
      return dataUrl || freshBase;
    } catch {
      return baseSnapshotUrl;
    } finally {
      setCapturingMockup(false);
    }
  }, [syncBaseSnapshot, baseSnapshotUrl, layers, dims, posterFilter]);

  useImperativeHandle(
    ref,
    () => ({
      captureMockupJpeg72: captureCompositedMockup,
    }),
    [captureCompositedMockup]
  );

  // Switch tab & auto-sync snapshot when jumping into overlay editing tabs
  const handleSelectStageMode = useCallback(
    async (mode: UnifiedStageMode) => {
      setStageMode(mode);
      if (mode === 'canvas') {
        await syncBaseSnapshot();
      }
    },
    [syncBaseSnapshot]
  );

  const handleSelectTab = useCallback(
    async (tab: UnifiedStudioTab) => {
      setActiveTab(tab);
      if (tab === 'layers' || tab === 'align' || tab === 'style') {
        if (stageMode !== 'canvas') {
          setStageMode('canvas');
          await syncBaseSnapshot();
        }
      }
    },
    [stageMode, syncBaseSnapshot]
  );

  // Add overlay layers
  const handleAddText = useCallback(
    (presetText?: string) => {
      const layer = createTextOverlayLayer({
        text: presetText || c.layers.placeholderText,
        color: styleColor,
        y: 50 + (layers.length % 5) * 4 - 8,
      });
      void ensureUnifiedFontLoaded(layer.fontFamily || 'Playfair Display', layer.fontWeight || 700);
      commitLayers((prev) => [...prev, layer]);
      setSelectedIds([layer.id]);
      if (stageMode !== 'canvas') {
        setStageMode('canvas');
        void syncBaseSnapshot();
      }
    },
    [c.layers.placeholderText, styleColor, layers.length, commitLayers, stageMode, syncBaseSnapshot]
  );

  const handleAddShape = useCallback(
    (kind: UnifiedShapeKind) => {
      const layer = createShapeOverlayLayer(kind, {
        color: styleColor,
        borderColor: styleColor,
        y: kind === 'frame-border' ? 50 : 50 + (layers.length % 4) * 4 - 6,
      });
      commitLayers((prev) => [...prev, layer]);
      setSelectedIds([layer.id]);
      if (stageMode !== 'canvas') {
        setStageMode('canvas');
        void syncBaseSnapshot();
      }
    },
    [styleColor, layers.length, commitLayers, stageMode, syncBaseSnapshot]
  );

  const handleLayerImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const layer = createImageOverlayLayer(dataUrl, file.name.replace(/\.[^/.]+$/, ''), aspect);
        commitLayers((prev) => [...prev, layer]);
        setSelectedIds([layer.id]);
        if (stageMode !== 'canvas') {
          setStageMode('canvas');
          void syncBaseSnapshot();
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUpdateSelected = useCallback(
    (patch: Partial<UnifiedOverlayLayer>) => {
      if (selectedIds.length === 0) return;
      const targetSet = new Set(selectedIds);
      commitLayers((prev) =>
        prev.map((l) => (targetSet.has(l.id) ? { ...l, ...patch } : l))
      );
    },
    [selectedIds, commitLayers]
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const targetSet = new Set(selectedIds);
    commitLayers((prev) => prev.filter((l) => !targetSet.has(l.id)));
    setSelectedIds([]);
  }, [selectedIds, commitLayers]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const { layers: next, newIds } = duplicateOverlayLayers(layers, selectedIds);
    commitLayers(() => next);
    setSelectedIds(newIds);
  }, [layers, selectedIds, commitLayers]);

  const handleGroupToggle = useCallback(() => {
    if (selectedIds.length === 0) return;
    const targets = layers.filter((l) => selectedIds.includes(l.id));
    const existingGroup = targets[0]?.groupId;
    const allSameGroup = existingGroup && targets.every((t) => t.groupId === existingGroup);
    if (allSameGroup) {
      const targetSet = new Set(selectedIds);
      commitLayers((prev) => prev.map((l) => (targetSet.has(l.id) ? { ...l, groupId: null } : l)));
    } else if (selectedIds.length >= 2) {
      const gid = createOverlayLayerId('grp');
      const targetSet = new Set(selectedIds);
      commitLayers((prev) => prev.map((l) => (targetSet.has(l.id) ? { ...l, groupId: gid } : l)));
    }
  }, [layers, selectedIds, commitLayers]);

  const handleAlign = useCallback(
    (mode: AlignMode) => {
      if (selectedIds.length === 0) return;
      commitLayers((prev) => alignOverlayLayers(prev, selectedIds, mode));
    },
    [selectedIds, commitLayers]
  );

  const handleDistribute = useCallback(
    (axis: 'horizontal' | 'vertical') => {
      if (selectedIds.length < 3) return;
      commitLayers((prev) => distributeOverlayLayers(prev, selectedIds, axis));
    },
    [selectedIds, commitLayers]
  );

  const handleNudge = useCallback(
    (dx: number, dy: number) => {
      if (selectedIds.length === 0) return;
      const targetSet = new Set(selectedIds);
      commitLayers((prev) =>
        prev.map((l) =>
          targetSet.has(l.id) && !l.locked
            ? {
                ...l,
                x: Number(Math.max(0, Math.min(100, l.x + dx)).toFixed(2)),
                y: Number(Math.max(0, Math.min(100, l.y + dy)).toFixed(2)),
              }
            : l
        )
      );
    },
    [selectedIds, commitLayers]
  );

  // Native Eyedropper API
  const handleEyedropper = useCallback(async () => {
    const win = window as unknown as {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    };
    if (!win.EyeDropper) {
      showTempNote(c.style.eyedropperUnsupported);
      return;
    }
    try {
      const picker = new win.EyeDropper();
      const res = await picker.open();
      if (res?.sRGBHex) {
        const hex = res.sRGBHex.toUpperCase();
        setStyleColor(hex);
        setCustomSwatches((prev) => [hex, ...prev.filter((s) => s !== hex)].slice(0, 8));
        if (selectedIds.length > 0) handleUpdateSelected({ color: hex });
      }
    } catch {
      // User cancelled eyedropper
    }
  }, [c.style.eyedropperUnsupported, showTempNote, selectedIds.length, handleUpdateSelected]);

  // Unified 300 DPI PNG / JPEG download compositing base poster + overlays
  const handleUnifiedDownload = useCallback(
    async (format: 'png300' | 'jpg300', targetDims: ResolvedPosterDimensions) => {
      setExporting(true);
      setExportProgress(0);
      try {
        const freshBase = (await syncBaseSnapshot()) || baseSnapshotUrl;
        const safeSlug = activeSlug.replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
        await compositePosterForExport({
          baseDataUrl: freshBase,
          layers,
          dims: targetDims,
          filter: posterFilter,
          format,
          filename: `podsypro-${safeSlug}-${targetDims.widthIn}x${targetDims.heightIn}in-300dpi`,
          onProgress: (pct) => setExportProgress(pct),
        });
      } catch {
        showTempNote('Export failed. Please try syncing the canvas first.');
      } finally {
        setExporting(false);
        setExportProgress(null);
      }
    },
    [syncBaseSnapshot, baseSnapshotUrl, activeSlug, layers, posterFilter, showTempNote]
  );

  // Keyboard shortcuts when editing unified canvas stage
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (stageMode !== 'canvas') return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (stageMode !== 'canvas') return;
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && selectedIds.length > 0) {
        if (stageMode !== 'canvas') return;
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if (stageMode !== 'canvas' || selectedIds.length === 0) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }
      const step = e.shiftKey ? 2 : 0.35;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleNudge(-step, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNudge(step, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleNudge(0, -step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleNudge(0, step);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stageMode, selectedIds.length, handleUndo, handleRedo, handleDuplicateSelected, handleDeleteSelected, handleNudge]);

  // Pointer drag / resize / rotate on canvas overlay layers
  const startDrag = (
    e: React.PointerEvent,
    kind: DragKind,
    layer: UnifiedOverlayLayer
  ) => {
    if (layer.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const stageEl = canvasStageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();

    // Multi-select support
    if (e.shiftKey && kind === 'move') {
      setSelectedIds((prev) =>
        prev.includes(layer.id) ? prev.filter((id) => id !== layer.id) : [...prev, layer.id]
      );
      return;
    }
    if (!selectedIds.includes(layer.id)) {
      if (layer.groupId) {
        setSelectedIds(layers.filter((l) => l.groupId === layer.groupId).map((l) => l.id));
      } else {
        setSelectedIds([layer.id]);
      }
    }

    setHistoryPast((past) => [...past.slice(-29), layers]);
    setHistoryFuture([]);

    dragRef.current = {
      kind,
      layerId: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origW: layer.w,
      origH: layer.h,
      origRot: layer.rotation,
      centerX: rect.left + (layer.x / 100) * rect.width,
      centerY: rect.top + (layer.y / 100) * rect.height,
      stageW: rect.width,
      stageH: rect.height,
      moved: false,
    };
  };

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      const d = dragRef.current;
      if (!d) return;
      d.moved = true;

      if (d.kind === 'rotate') {
        const angle =
          (Math.atan2(e.clientY - d.centerY, e.clientX - d.centerX) * 180) / Math.PI + 90;
        let snapped = Math.round(angle);
        if (guides.snap) {
          for (const target of [0, 45, 90, 135, 180, -45, -90, -135, -180]) {
            if (Math.abs(snapped - target) <= 4) {
              snapped = target;
              break;
            }
          }
        }
        setLayers((prev) =>
          prev.map((l) => (l.id === d.layerId ? { ...l, rotation: snapped } : l))
        );
        return;
      }

      const dxPct = ((e.clientX - d.startX) / Math.max(1, d.stageW)) * 100;
      const dyPct = ((e.clientY - d.startY) / Math.max(1, d.stageH)) * 100;

      if (d.kind === 'move') {
        let nx = d.origX + dxPct;
        let ny = d.origY + dyPct;
        let gx: number | null = null;
        let gy: number | null = null;
        if (guides.snap) {
          for (const snapPt of [10, 25, 50, 75, 90]) {
            if (Math.abs(nx - snapPt) < 1.4) {
              nx = snapPt;
              gx = snapPt;
            }
            if (Math.abs(ny - snapPt) < 1.4) {
              ny = snapPt;
              gy = snapPt;
            }
          }
        }
        setSnapGuideX(gx);
        setSnapGuideY(gy);
        const targetDx = nx - d.origX;
        const targetDy = ny - d.origY;
        setLayers((prev) =>
          prev.map((l) =>
            l.id === d.layerId
              ? {
                  ...l,
                  x: Number(Math.max(0, Math.min(100, d.origX + targetDx)).toFixed(2)),
                  y: Number(Math.max(0, Math.min(100, d.origY + targetDy)).toFixed(2)),
                }
              : l
          )
        );
        return;
      }

      // 8-handle resize
      let nw = d.origW;
      let nh = d.origH;
      let nx = d.origX;
      let ny = d.origY;

      if (d.kind.includes('e')) {
        nw = Math.max(3, d.origW + dxPct);
        nx = d.origX + (nw - d.origW) / 2;
      }
      if (d.kind.includes('w')) {
        nw = Math.max(3, d.origW - dxPct);
        nx = d.origX - (nw - d.origW) / 2;
      }
      if (d.kind.includes('s')) {
        nh = Math.max(1.5, d.origH + dyPct);
        ny = d.origY + (nh - d.origH) / 2;
      }
      if (d.kind.includes('n')) {
        nh = Math.max(1.5, d.origH - dyPct);
        ny = d.origY - (nh - d.origH) / 2;
      }

      setLayers((prev) =>
        prev.map((l) =>
          l.id === d.layerId
            ? {
                ...l,
                x: Number(nx.toFixed(2)),
                y: Number(ny.toFixed(2)),
                w: Number(Math.min(100, nw).toFixed(2)),
                h: Number(Math.min(100, nh).toFixed(2)),
              }
            : l
        )
      );
    }

    function onPointerUp() {
      dragRef.current = null;
      setSnapGuideX(null);
      setSnapGuideY(null);
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [guides.snap]);

  // Categorized tool list for top dropdown switcher
  const groupedSwitcherTools = useMemo(() => {
    const q = switcherQuery.trim().toLowerCase();
    const map = new Map<ToolCategory, UnifiedToolSwitcherItem[]>();
    for (const item of tools) {
      if (item.allowed === false || item.isNative === false) continue;
      const cat = getToolCategory(item.slug, item.category);
      const catLabel = item.categoryLabel || TOOL_CATEGORY_LABELS[cat][locale];
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.slug.toLowerCase().includes(q) &&
        !catLabel.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = map.get(cat) || [];
      list.push(item);
      map.set(cat, list);
    }
    return TOOL_CATEGORY_ORDER.filter((cat) => (map.get(cat)?.length || 0) > 0).map((cat) => ({
      cat,
      label: TOOL_CATEGORY_LABELS[cat][locale],
      items: map.get(cat) || [],
    }));
  }, [tools, switcherQuery, locale]);

  // Aspect box dimensions inside right stage
  const aspectRatio = dims.widthIn / Math.max(0.1, dims.heightIn);
  const stageMaxH = 560;
  const stageBaseH = aspectRatio >= 1 ? Math.round(520 / aspectRatio) : stageMaxH;
  const stageBaseW = Math.round(stageBaseH * aspectRatio);

  const toggleGuide = (key: keyof UnifiedGuideSettings) => {
    setGuides((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDirectUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadDirectToMockup) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadDirectToMockup(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex min-h-[780px] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-[#0B0B0E] text-zinc-100 shadow-sm lg:flex-row dark:border-white/10">
      {/* Hidden file inputs */}
      <input
        ref={layerImageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleLayerImageUpload}
        className="hidden"
      />
      {onUploadDirectToMockup && (
        <input
          ref={directUploadRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleDirectUpload}
          className="hidden"
        />
      )}

      {/* ======================================================= */}
      {/* LEFT FIXED UNIFIED TOOLS PANEL                          */}
      {/* ======================================================= */}
      <aside className="flex w-full shrink-0 flex-col border-b border-white/10 bg-[#121216] lg:w-[348px] lg:border-r lg:border-b-0 xl:w-[372px]">
        {/* Top Tool Switcher Dropdown */}
        <div className="border-b border-white/10 p-3" ref={switcherRef}>
          <div className="mb-2 flex items-center justify-between gap-2">
            {onBackToGrid ? (
              <button
                type="button"
                onClick={onBackToGrid}
                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-zinc-900 px-2 py-1 text-[11px] font-semibold text-zinc-300 transition hover:border-white/25 hover:text-white"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>{c.backToAll}</span>
              </button>
            ) : (
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                PodsyPro Studio
              </span>
            )}
            {activeNiche && (
              <span className="truncate rounded-md bg-[#F1641E]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FF9B6B]">
                {activeNiche}
              </span>
            )}
          </div>

          <div className="relative">
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              {c.switchTool}
            </label>
            <button
              type="button"
              onClick={() => setSwitcherOpen((open) => !open)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-left text-xs font-semibold text-white transition hover:border-[#F1641E]/70"
            >
              <span className="truncate">{activeTitle}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                  switcherOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {switcherOpen && (
              <div className="absolute right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-white/15 bg-[#16161B] shadow-2xl">
                <div className="border-b border-white/10 p-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="search"
                      value={switcherQuery}
                      onChange={(e) => setSwitcherQuery(e.target.value)}
                      placeholder={c.searchTools}
                      autoFocus
                      className="w-full rounded-lg border border-white/10 bg-zinc-950 py-1.5 pr-2.5 pl-8 text-xs text-white placeholder:text-zinc-500 focus:border-[#F1641E] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="max-h-72 overflow-y-auto p-1.5">
                  {groupedSwitcherTools.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-zinc-500">
                      {c.noToolsFound}
                    </div>
                  ) : (
                    groupedSwitcherTools.map((group) => (
                      <div key={group.cat} className="mb-2 last:mb-0">
                        <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                          {group.label}
                        </div>
                        <div className="space-y-0.5">
                          {group.items.map((item) => {
                            const active = item.slug === activeSlug;
                            return (
                              <button
                                key={item.slug}
                                type="button"
                                onClick={() => {
                                  setSwitcherOpen(false);
                                  setSwitcherQuery('');
                                  if (item.slug !== activeSlug) {
                                    onSelectToolSlug(item.slug);
                                  }
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                                  active
                                    ? 'bg-[#F1641E] font-bold text-white'
                                    : 'text-zinc-200 hover:bg-white/5'
                                }`}
                              >
                                <span className="truncate">{item.title}</span>
                                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Grouped Unified Tool Tabs */}
        <div className="grid grid-cols-5 border-b border-white/10 bg-zinc-950/60 p-1">
          {(
            [
              { id: 'design', label: c.tabs.design, Icon: Sliders },
              { id: 'layers', label: c.tabs.layers, Icon: Layers },
              { id: 'align', label: c.tabs.align, Icon: AlignCenter },
              { id: 'style', label: c.tabs.style, Icon: Palette },
              { id: 'size', label: c.tabs.size, Icon: Maximize2 },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => void handleSelectTab(id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[10px] font-semibold transition ${
                  active
                    ? 'bg-[#F1641E] text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Panel Scroll Body */}
        <div className="max-h-[420px] flex-1 space-y-4 overflow-y-auto p-3.5 lg:max-h-[calc(100vh-270px)]">
          {/* -------------------- DESIGN TAB -------------------- */}
          {activeTab === 'design' && (
            <div className="space-y-4">
              <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                <p className="text-[11px] leading-relaxed text-zinc-300">
                  {stageMode === 'tool' ? c.design.modeHintTool : c.design.modeHintCanvas}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleSelectStageMode('tool')}
                    className={`rounded-lg px-2.5 py-2 text-[11px] font-bold transition ${
                      stageMode === 'tool'
                        ? 'bg-[#F1641E] text-white'
                        : 'border border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    {c.design.openToolEditor}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSelectStageMode('canvas')}
                    className={`rounded-lg px-2.5 py-2 text-[11px] font-bold transition ${
                      stageMode === 'canvas'
                        ? 'bg-[#F1641E] text-white'
                        : 'border border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    {c.design.openCanvasStage}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {c.design.quickAdd}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAddText()}
                    className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2.5 text-[10px] font-semibold text-zinc-200 transition hover:border-[#F1641E] hover:text-white"
                  >
                    <Type className="h-4 w-4 text-[#F1641E]" />
                    <span>{c.design.addText}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => layerImageInputRef.current?.click()}
                    className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2.5 text-[10px] font-semibold text-zinc-200 transition hover:border-[#F1641E] hover:text-white"
                  >
                    <ImagePlus className="h-4 w-4 text-[#F1641E]" />
                    <span>{c.design.addImage}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddShape('double-line')}
                    className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2.5 text-[10px] font-semibold text-zinc-200 transition hover:border-[#F1641E] hover:text-white"
                  >
                    <Minus className="h-4 w-4 text-[#F1641E]" />
                    <span>{c.design.addDivider}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddShape('frame-border')}
                    className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2.5 text-[10px] font-semibold text-zinc-200 transition hover:border-[#F1641E] hover:text-white"
                  >
                    <Frame className="h-4 w-4 text-[#F1641E]" />
                    <span>{c.design.addFrame}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddShape('barcode')}
                    className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2.5 text-[10px] font-semibold text-zinc-200 transition hover:border-[#F1641E] hover:text-white"
                  >
                    <ArrowUpDown className="h-4 w-4 rotate-90 text-[#F1641E]" />
                    <span>{c.design.addBarcode}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddShape('badge')}
                    className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2.5 text-[10px] font-semibold text-zinc-200 transition hover:border-[#F1641E] hover:text-white"
                  >
                    <Sparkles className="h-4 w-4 text-[#F1641E]" />
                    <span>{c.design.addBadge}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {c.design.framePreview}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {FRAME_OPTIONS.map((fm) => (
                    <button
                      key={fm}
                      type="button"
                      onClick={() => {
                        setFrameMode(fm);
                        if (stageMode !== 'canvas') void handleSelectStageMode('canvas');
                      }}
                      className={`rounded-lg border px-2 py-1.5 text-[10px] font-semibold transition ${
                        frameMode === fm
                          ? 'border-[#F1641E] bg-[#F1641E] text-white'
                          : 'border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {c.frames[fm]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {c.design.posterFilter}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {FILTER_OPTIONS.map((fl) => (
                    <button
                      key={fl}
                      type="button"
                      onClick={() => {
                        setPosterFilter(fl);
                        if (stageMode !== 'canvas') void handleSelectStageMode('canvas');
                      }}
                      className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition ${
                        posterFilter === fl
                          ? 'border-[#F1641E] bg-[#F1641E] text-white'
                          : 'border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {c.filters[fl]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* -------------------- LAYERS TAB -------------------- */}
          {activeTab === 'layers' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddText()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] py-2 text-xs font-bold text-white transition hover:bg-[#D95314]"
                >
                  <Type className="h-3.5 w-3.5" />
                  <span>{c.layers.addText}</span>
                </button>
                <button
                  type="button"
                  onClick={() => layerImageInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-zinc-900 py-2 text-xs font-bold text-zinc-100 transition hover:border-[#F1641E]"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{c.layers.addImage}</span>
                </button>
              </div>

              {/* Shapes & Stickers grid */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {c.layers.shapesTitle}
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {SHAPE_LIBRARY.map((s) => (
                    <button
                      key={s.kind}
                      type="button"
                      onClick={() => handleAddShape(s.kind)}
                      className="rounded-lg border border-white/10 bg-zinc-950 px-1.5 py-1.5 text-[10px] font-semibold text-zinc-300 transition hover:border-[#F1641E] hover:text-white"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bulk selection actions */}
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-zinc-900/70 p-2">
                  <span className="mr-auto font-mono text-[10px] font-semibold text-zinc-400">
                    {selectedIds.length} {c.layers.selectedCount}
                  </span>
                  <button
                    type="button"
                    onClick={handleGroupToggle}
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-zinc-950 px-2 py-1 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]"
                  >
                    {selectedLayer?.groupId ? (
                      <Ungroup className="h-3 w-3" />
                    ) : (
                      <Group className="h-3 w-3" />
                    )}
                    <span>{selectedLayer?.groupId ? c.layers.ungroup : c.layers.group}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicateSelected}
                    title={c.layers.duplicate}
                    className="rounded-md border border-white/10 bg-zinc-950 p-1 text-zinc-200 hover:border-[#F1641E]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    title={c.layers.delete}
                    className="rounded-md border border-red-500/30 bg-red-500/10 p-1 text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Layer stack (topmost first) */}
              {layers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 bg-zinc-950/60 p-5 text-center text-[11px] leading-relaxed text-zinc-500">
                  {c.layers.empty}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {[...layers].reverse().map((layer) => {
                    const isSelected = selectedIds.includes(layer.id);
                    return (
                      <div
                        key={layer.id}
                        onClick={(e) => {
                          if (e.shiftKey) {
                            setSelectedIds((prev) =>
                              prev.includes(layer.id)
                                ? prev.filter((id) => id !== layer.id)
                                : [...prev, layer.id]
                            );
                          } else {
                            setSelectedIds([layer.id]);
                          }
                        }}
                        className={`cursor-pointer rounded-xl border p-2 transition ${
                          isSelected
                            ? 'border-[#F1641E] bg-[#F1641E]/15'
                            : 'border-white/10 bg-zinc-950/80 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/5 text-[#F1641E]">
                            {layer.type === 'text' ? (
                              <Type className="h-3.5 w-3.5" />
                            ) : layer.type === 'image' ? (
                              <ImagePlus className="h-3.5 w-3.5" />
                            ) : (
                              <Square className="h-3.5 w-3.5" />
                            )}
                          </span>

                          {editingLayerId === layer.id ? (
                            <input
                              type="text"
                              value={layer.name}
                              autoFocus
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                commitLayers(
                                  (prev) =>
                                    prev.map((l) =>
                                      l.id === layer.id ? { ...l, name: e.target.value } : l
                                    ),
                                  true
                                )
                              }
                              onBlur={() => setEditingLayerId(null)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') setEditingLayerId(null);
                              }}
                              className="min-w-0 flex-1 rounded bg-zinc-900 px-1.5 py-0.5 text-xs text-white focus:outline-none"
                            />
                          ) : (
                            <button
                              type="button"
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                setEditingLayerId(layer.id);
                              }}
                              className="min-w-0 flex-1 truncate text-left text-xs font-semibold text-zinc-100"
                            >
                              {layer.name}
                            </button>
                          )}

                          {layer.groupId && (
                            <span className="rounded bg-white/10 px-1 text-[9px] font-bold text-zinc-300">
                              G
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              commitLayers((prev) =>
                                prev.map((l) =>
                                  l.id === layer.id ? { ...l, visible: !l.visible } : l
                                )
                              );
                            }}
                            className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                          >
                            {layer.visible ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 text-zinc-600" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              commitLayers((prev) =>
                                prev.map((l) =>
                                  l.id === layer.id ? { ...l, locked: !l.locked } : l
                                )
                              );
                            }}
                            className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                          >
                            {layer.locked ? (
                              <Lock className="h-3.5 w-3.5 text-amber-400" />
                            ) : (
                              <Unlock className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>

                        {isSelected && (
                          <div className="mt-2 grid grid-cols-4 gap-1 border-t border-white/10 pt-2">
                            {(
                              [
                                { dir: 'front', Icon: ChevronsUp, label: c.layers.front },
                                { dir: 'up', Icon: ArrowUp, label: c.layers.up },
                                { dir: 'down', Icon: ArrowDown, label: c.layers.down },
                                { dir: 'back', Icon: ChevronsDown, label: c.layers.back },
                              ] as const
                            ).map(({ dir, Icon, label }) => (
                              <button
                                key={dir}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  commitLayers((prev) => reorderOverlayLayer(prev, layer.id, dir));
                                }}
                                className="inline-flex items-center justify-center gap-0.5 rounded bg-zinc-900 py-1 text-[10px] font-semibold text-zinc-300 hover:bg-white/10 hover:text-white"
                              >
                                <Icon className="h-3 w-3" />
                                <span>{label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Selected layer opacity & blend mode */}
              {selectedLayer && (
                <div className="space-y-2.5 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      <span>{c.layers.opacity}</span>
                      <span className="font-mono tabular-nums text-zinc-200">
                        {Math.round(selectedLayer.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.01}
                      value={selectedLayer.opacity}
                      onChange={(e) =>
                        handleUpdateSelected({ opacity: parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#F1641E]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {c.layers.blendMode}
                    </label>
                    <select
                      value={selectedLayer.blendMode}
                      onChange={(e) =>
                        handleUpdateSelected({ blendMode: e.target.value as UnifiedBlendMode })
                      }
                      className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-[#F1641E] focus:outline-none"
                    >
                      {UNIFIED_BLEND_MODES.map((bm) => (
                        <option key={bm.value} value={bm.value}>
                          {bm.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* -------------------- ALIGN TAB -------------------- */}
          {activeTab === 'align' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {c.align.alignTitle}
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {(
                    [
                      { mode: 'left', Icon: AlignStartVertical },
                      { mode: 'center-x', Icon: AlignCenterVertical },
                      { mode: 'right', Icon: AlignEndVertical },
                      { mode: 'top', Icon: AlignStartHorizontal },
                      { mode: 'center-y', Icon: AlignCenterHorizontal },
                      { mode: 'bottom', Icon: AlignEndHorizontal },
                    ] as const
                  ).map(({ mode, Icon }) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={selectedIds.length === 0}
                      onClick={() => handleAlign(mode)}
                      className="flex items-center justify-center rounded-lg border border-white/10 bg-zinc-950 py-2 text-zinc-200 transition hover:border-[#F1641E] hover:text-white disabled:opacity-40"
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {c.align.distributeTitle}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={selectedIds.length < 3}
                    onClick={() => handleDistribute('horizontal')}
                    className="rounded-lg border border-white/10 bg-zinc-950 py-2 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E] disabled:opacity-40"
                  >
                    Distribute H
                  </button>
                  <button
                    type="button"
                    disabled={selectedIds.length < 3}
                    onClick={() => handleDistribute('vertical')}
                    className="rounded-lg border border-white/10 bg-zinc-950 py-2 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E] disabled:opacity-40"
                  >
                    Distribute V
                  </button>
                </div>
                {selectedIds.length < 3 && (
                  <p className="text-[10px] text-zinc-500">{c.align.distributeHint}</p>
                )}
              </div>

              {selectedLayer ? (
                <div className="space-y-3 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {c.align.transformTitle}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleUpdateSelected({ flipX: !selectedLayer.flipX })}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[10px] font-semibold ${
                        selectedLayer.flipX
                          ? 'border-[#F1641E] bg-[#F1641E] text-white'
                          : 'border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                      <span>{c.align.flipX}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateSelected({ flipY: !selectedLayer.flipY })}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[10px] font-semibold ${
                        selectedLayer.flipY
                          ? 'border-[#F1641E] bg-[#F1641E] text-white'
                          : 'border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <FlipVertical2 className="h-3.5 w-3.5" />
                      <span>{c.align.flipY}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateSelected({ x: 50, y: 50 })}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-[10px] font-semibold text-zinc-300 hover:border-[#F1641E]"
                    >
                      <Move className="h-3.5 w-3.5" />
                      <span>{c.align.centerBoth}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { key: 'x', label: 'X %', val: selectedLayer.x },
                        { key: 'y', label: 'Y %', val: selectedLayer.y },
                        { key: 'w', label: 'W %', val: selectedLayer.w },
                        { key: 'h', label: 'H %', val: selectedLayer.h },
                      ] as const
                    ).map((field) => (
                      <div key={field.key}>
                        <label className="mb-0.5 block text-[10px] text-zinc-500">{field.label}</label>
                        <input
                          type="number"
                          step={0.5}
                          value={field.val}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (Number.isFinite(v)) handleUpdateSelected({ [field.key]: v });
                          }}
                          className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-xs tabular-nums text-white focus:border-[#F1641E] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      <span>{c.align.rotation}</span>
                      <span className="font-mono tabular-nums text-zinc-200">
                        {selectedLayer.rotation}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={selectedLayer.rotation}
                      onChange={(e) =>
                        handleUpdateSelected({ rotation: parseInt(e.target.value, 10) || 0 })
                      }
                      className="w-full accent-[#F1641E]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {c.align.nudgeTitle}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      <button
                        type="button"
                        onClick={() => handleNudge(-0.5, 0)}
                        className="flex items-center justify-center rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-zinc-200 hover:border-[#F1641E]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNudge(0, -0.5)}
                        className="flex items-center justify-center rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-zinc-200 hover:border-[#F1641E]"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNudge(0, 0.5)}
                        className="flex items-center justify-center rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-zinc-200 hover:border-[#F1641E]"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNudge(0.5, 0)}
                        className="flex items-center justify-center rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-zinc-200 hover:border-[#F1641E]"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/15 bg-zinc-950/60 p-4 text-center text-[11px] text-zinc-500">
                  {c.align.selectLayerHint}
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {c.align.guidesTitle}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { key: 'snap', label: c.align.snap },
                      { key: 'grid', label: c.align.grid },
                      { key: 'centerGuides', label: c.align.centerGuides },
                      { key: 'rulers', label: c.align.rulers },
                      { key: 'safeArea', label: c.align.safeArea },
                      { key: 'bleed', label: c.align.bleed },
                      { key: 'cropMarks', label: c.align.cropMarks },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleGuide(item.key)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        guides[item.key]
                          ? 'border-[#F1641E] bg-[#F1641E]/20 text-white'
                          : 'border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* -------------------- STYLE TAB -------------------- */}
          {activeTab === 'style' && (
            <div className="space-y-4">
              {selectedLayer?.type === 'text' && (
                <div className="space-y-2.5 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {c.style.textContent}
                    </label>
                    <textarea
                      rows={2}
                      value={selectedLayer.text || ''}
                      onChange={(e) => handleUpdateSelected({ text: e.target.value })}
                      className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-[#F1641E] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelected({
                          fontWeight: (selectedLayer.fontWeight || 700) >= 700 ? 400 : 700,
                        })
                      }
                      className={`rounded-md border p-1.5 ${
                        (selectedLayer.fontWeight || 700) >= 700
                          ? 'border-[#F1641E] bg-[#F1641E] text-white'
                          : 'border-white/10 bg-zinc-950 text-zinc-300'
                      }`}
                    >
                      <Bold className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateSelected({ italic: !selectedLayer.italic })}
                      className={`rounded-md border p-1.5 ${
                        selectedLayer.italic
                          ? 'border-[#F1641E] bg-[#F1641E] text-white'
                          : 'border-white/10 bg-zinc-950 text-zinc-300'
                      }`}
                    >
                      <Italic className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateSelected({ uppercase: !selectedLayer.uppercase })}
                      className={`rounded-md border px-2 py-1 text-[10px] font-bold ${
                        selectedLayer.uppercase
                          ? 'border-[#F1641E] bg-[#F1641E] text-white'
                          : 'border-white/10 bg-zinc-950 text-zinc-300'
                      }`}
                    >
                      AA
                    </button>
                    <div className="ml-auto flex gap-1">
                      {(
                        [
                          { val: 'left', Icon: AlignLeft },
                          { val: 'center', Icon: AlignCenter },
                          { val: 'right', Icon: AlignRight },
                        ] as const
                      ).map(({ val, Icon }) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleUpdateSelected({ textAlign: val })}
                          className={`rounded-md border p-1.5 ${
                            selectedLayer.textAlign === val
                              ? 'border-[#F1641E] bg-[#F1641E] text-white'
                              : 'border-white/10 bg-zinc-950 text-zinc-300'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] text-zinc-400">
                        {c.style.size}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={28}
                        step={0.4}
                        value={selectedLayer.fontSizePct ?? 5}
                        onChange={(e) =>
                          handleUpdateSelected({ fontSizePct: parseFloat(e.target.value) || 4 })
                        }
                        className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] text-zinc-400">
                        {c.style.tracking}
                      </label>
                      <input
                        type="number"
                        min={-0.1}
                        max={0.6}
                        step={0.02}
                        value={selectedLayer.letterSpacing ?? 0}
                        onChange={(e) =>
                          handleUpdateSelected({
                            letterSpacing: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] text-zinc-400">
                        {c.style.lineHeight}
                      </label>
                      <input
                        type="number"
                        min={0.8}
                        max={2.4}
                        step={0.05}
                        value={selectedLayer.lineHeight ?? 1.15}
                        onChange={(e) =>
                          handleUpdateSelected({ lineHeight: parseFloat(e.target.value) || 1.15 })
                        }
                        className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Unified Font Catalog (ALWAYS accessible) */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {c.style.fontTitle}
                </div>
                <UnifiedFontPicker
                  value={selectedLayer?.fontFamily || 'Playfair Display'}
                  locale={locale}
                  compact
                  onChange={(family) => {
                    if (selectedLayer?.type === 'text') {
                      handleUpdateSelected({ fontFamily: family });
                    } else {
                      const layer = createTextOverlayLayer({
                        text: c.layers.placeholderText,
                        fontFamily: family,
                        color: styleColor,
                      });
                      commitLayers((prev) => [...prev, layer]);
                      setSelectedIds([layer.id]);
                    }
                  }}
                />
              </div>

              {/* Colors, Box, Border & Eyedropper */}
              <div className="space-y-2.5 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {c.style.colorsTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleEyedropper()}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-zinc-950 px-2 py-1 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]"
                  >
                    <Pipette className="h-3 w-3 text-[#F1641E]" />
                    <span>{c.style.eyedropper}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                    <input
                      type="color"
                      value={selectedLayer?.color || styleColor}
                      onChange={(e) => {
                        setStyleColor(e.target.value);
                        if (selectedIds.length > 0) handleUpdateSelected({ color: e.target.value });
                      }}
                      className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="truncate">{c.style.primaryColor}</span>
                  </label>

                  <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-950 px-2 py-1.5 text-[11px] text-zinc-300">
                    <input
                      type="color"
                      value={selectedLayer?.bgColor || '#FFFFFF'}
                      onChange={(e) =>
                        handleUpdateSelected({
                          bgColor: e.target.value,
                          bgOpacity: selectedLayer?.bgOpacity ? selectedLayer.bgOpacity : 0.9,
                        })
                      }
                      className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="truncate">{c.style.bgColor}</span>
                  </label>
                </div>

                {/* Custom Swatches */}
                <div className="flex flex-wrap gap-1.5">
                  {customSwatches.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        setStyleColor(hex);
                        if (selectedIds.length > 0) handleUpdateSelected({ color: hex });
                      }}
                      title={hex}
                      className="h-6 w-6 rounded-md border border-white/20 transition hover:scale-110"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                {/* Curated Palette Presets */}
                <div className="space-y-1">
                  <div className="text-[10px] text-zinc-500">{c.style.palettesTitle}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {UNIFIED_COLOR_PALETTES.map((pal) => (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => {
                          setCustomSwatches(pal.swatches);
                          setStyleColor(pal.swatches[0]);
                          if (selectedIds.length > 0) handleUpdateSelected({ color: pal.swatches[0] });
                        }}
                        className="rounded-lg border border-white/10 bg-zinc-950 p-1.5 text-left hover:border-[#F1641E]"
                      >
                        <div className="mb-1 flex h-2.5 overflow-hidden rounded">
                          {pal.swatches.map((sw) => (
                            <span key={sw} className="flex-1" style={{ backgroundColor: sw }} />
                          ))}
                        </div>
                        <div className="truncate text-[10px] font-medium text-zinc-300">
                          {pal.name}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {selectedLayer && (
                  <div className="space-y-2 border-t border-white/10 pt-2">
                    <div>
                      <div className="mb-0.5 flex justify-between text-[10px] text-zinc-400">
                        <span>{c.style.bgOpacity}</span>
                        <span className="font-mono">{Math.round(selectedLayer.bgOpacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={selectedLayer.bgOpacity}
                        onChange={(e) =>
                          handleUpdateSelected({ bgOpacity: parseFloat(e.target.value) })
                        }
                        className="w-full accent-[#F1641E]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-0.5 block text-[10px] text-zinc-400">
                          {c.style.border}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={24}
                          value={selectedLayer.borderWidth}
                          onChange={(e) =>
                            handleUpdateSelected({ borderWidth: parseInt(e.target.value, 10) || 0 })
                          }
                          className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] text-zinc-400">
                          {c.style.radius}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          value={selectedLayer.borderRadius}
                          onChange={(e) =>
                            handleUpdateSelected({ borderRadius: parseInt(e.target.value, 10) || 0 })
                          }
                          className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-xs text-white"
                        />
                      </div>
                    </div>
                    <label className="flex items-center justify-between text-xs text-zinc-300">
                      <span>{c.style.shadow}</span>
                      <input
                        type="checkbox"
                        checked={selectedLayer.shadow}
                        onChange={(e) => handleUpdateSelected({ shadow: e.target.checked })}
                        className="accent-[#F1641E]"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* -------------------- SIZE TAB -------------------- */}
          {activeTab === 'size' && (
            <div className="space-y-3">
              <PosterSizeControls
                locale={locale}
                theme="dark"
                orientation={orientation}
                ratioId={ratioId}
                customWidthIn={customWidthIn}
                customHeightIn={customHeightIn}
                onOrientationChange={setOrientation}
                onRatioChange={setRatioId}
                onCustomSizeChange={(w, h) => {
                  setCustomWidthIn(w);
                  setCustomHeightIn(h);
                }}
                onDownloadPng={(targetDims) => handleUnifiedDownload('png300', targetDims)}
                onDownloadJpeg={(targetDims) => handleUnifiedDownload('jpg300', targetDims)}
                exporting={exporting}
                exportProgress={exportProgress}
              />
              {onUploadDirectToMockup && (
                <button
                  type="button"
                  onClick={() => directUploadRef.current?.click()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 py-2 text-xs font-semibold text-zinc-200 hover:border-[#F1641E]"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Upload Poster Image to Mockup</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Persistent Footer Actions */}
        <div className="space-y-2 border-t border-white/10 bg-zinc-950/90 p-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyPast.length === 0}
              title={c.footer.undo}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-zinc-900 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-white/25 disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>{c.footer.undo}</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyFuture.length === 0}
              title={c.footer.redo}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-zinc-900 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-white/25 disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
              <span>{c.footer.redo}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleUnifiedDownload('png300', dims)}
              disabled={exporting}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-zinc-900 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting ? (exportProgress !== null ? `${exportProgress}%` : '...') : '300 DPI'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {onSaveArtwork && (
              <button
                type="button"
                disabled={savingDesign || capturingMockup}
                onClick={async () => {
                  const dataUrl = await captureCompositedMockup();
                  if (dataUrl) onSaveArtwork(dataUrl);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-100 hover:border-[#F1641E] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingDesign ? c.footer.saving : c.footer.save}</span>
              </button>
            )}
            {onSendArtworkToMockup && (
              <button
                type="button"
                disabled={capturingMockup}
                onClick={async () => {
                  const dataUrl = await captureCompositedMockup();
                  if (dataUrl) onSendArtworkToMockup(dataUrl);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F1641E] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-60"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{capturingMockup ? c.footer.preparing : c.footer.sendMockup}</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* ======================================================= */}
      {/* RIGHT FIXED CANVAS STAGE                                */}
      {/* ======================================================= */}
      <section className="flex min-w-0 flex-1 flex-col bg-[#0A0A0D]">
        {/* Stage Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#101014] px-3 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleSelectStageMode('tool')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                stageMode === 'tool'
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-white/10 bg-zinc-950 text-zinc-300 hover:text-white'
              }`}
            >
              {c.stageModes.tool}
            </button>
            <button
              type="button"
              onClick={() => void handleSelectStageMode('canvas')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                stageMode === 'canvas'
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-white/10 bg-zinc-950 text-zinc-300 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{c.stageModes.canvas}</span>
              {layers.length > 0 && (
                <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px]">
                  {layers.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => void syncBaseSnapshot()}
              disabled={syncing}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:border-[#F1641E] hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? c.stageModes.refreshing : c.stageModes.refresh}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {stageMode === 'canvas' && (
              <>
                <button
                  type="button"
                  onClick={() => toggleGuide('grid')}
                  title={c.align.grid}
                  className={`rounded-lg border p-1.5 ${
                    guides.grid
                      ? 'border-[#F1641E] bg-[#F1641E]/20 text-white'
                      : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Grid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleGuide('rulers')}
                  title={c.align.rulers}
                  className={`rounded-lg border p-1.5 ${
                    guides.rulers
                      ? 'border-[#F1641E] bg-[#F1641E]/20 text-white'
                      : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Ruler className="h-3.5 w-3.5" />
                </button>
                <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-950 px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                    className="p-0.5 text-zinc-400 hover:text-white"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="w-10 text-center font-mono text-[10px] tabular-nums text-zinc-200"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
                    className="p-0.5 text-zinc-400 hover:text-white"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
            <span className="hidden rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-[10px] tabular-nums text-zinc-400 sm:inline-block">
              {dims.widthIn}&quot; × {dims.heightIn}&quot; · 300 DPI
            </span>
          </div>
        </div>

        {statusNote && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
            {statusNote}
          </div>
        )}

        {/* Stage Body — ALWAYS keeps NativeToolRunner mounted to preserve state */}
        <div className="relative flex-1 overflow-auto">
          <div
            ref={nativeWrapperRef}
            className={stageMode === 'tool' ? 'min-h-[680px] w-full' : 'pointer-events-none fixed top-0 -left-[12000px] w-[1280px] opacity-0'}
            aria-hidden={stageMode !== 'tool'}
          >
            <NativeToolRunner slug={activeSlug} locale={locale} />
          </div>

          {stageMode === 'canvas' && (
            <div className="flex min-h-[680px] w-full flex-col items-center justify-center p-8">
              {!baseSnapshotUrl && layers.length === 0 ? (
                <div className="max-w-md space-y-3 rounded-2xl border border-dashed border-white/15 bg-zinc-950/80 p-8 text-center">
                  <Layers className="mx-auto h-8 w-8 text-[#F1641E]" />
                  <h3 className="font-display text-sm font-bold text-white">
                    {c.design.noSnapshotTitle}
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-400">
                    {c.design.noSnapshotDesc}
                  </p>
                  <button
                    type="button"
                    onClick={() => void syncBaseSnapshot()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white hover:bg-[#D95314]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    <span>{c.design.captureNow}</span>
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="relative transition-transform duration-150"
                >
                  {/* Rulers */}
                  {guides.rulers && (
                    <>
                      <div className="pointer-events-none absolute -top-5 right-0 left-0 flex justify-between font-mono text-[9px] text-zinc-500">
                        {[0, 25, 50, 75, 100].map((p) => (
                          <span key={p}>
                            {((dims.widthIn * p) / 100).toFixed(0)}&quot;
                          </span>
                        ))}
                      </div>
                      <div className="pointer-events-none absolute top-0 bottom-0 -left-7 flex flex-col justify-between font-mono text-[9px] text-zinc-500">
                        {[0, 25, 50, 75, 100].map((p) => (
                          <span key={p}>
                            {((dims.heightIn * p) / 100).toFixed(0)}&quot;
                          </span>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Frame Mockup Container */}
                  <div className={`relative transition-all ${FRAME_STYLE_CLASSES[frameMode]}`}>
                    <div
                      ref={canvasStageRef}
                      onPointerDown={() => setSelectedIds([])}
                      style={{
                        width: `${stageBaseW}px`,
                        height: `${stageBaseH}px`,
                      }}
                      className="relative overflow-hidden bg-white select-none"
                    >
                      {/* Base Poster Image + Filter */}
                      {baseSnapshotUrl ? (
                        <img
                          src={baseSnapshotUrl}
                          alt={activeTitle}
                          draggable={false}
                          style={{
                            filter: UNIFIED_POSTER_FILTER_CSS[posterFilter],
                          }}
                          className="pointer-events-none h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-neutral-100 text-xs text-neutral-400">
                          {activeTitle}
                        </div>
                      )}

                      {/* Grid Overlay */}
                      {guides.grid && (
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            backgroundImage:
                              'linear-gradient(to right, rgba(241,100,30,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(241,100,30,0.18) 1px, transparent 1px)',
                            backgroundSize: '10% 10%',
                          }}
                        />
                      )}

                      {/* Safe Area & Bleed Guides */}
                      {guides.bleed && (
                        <div className="pointer-events-none absolute inset-[2%] border border-dashed border-red-500/70" />
                      )}
                      {guides.safeArea && (
                        <div className="pointer-events-none absolute inset-[6%] border border-dashed border-emerald-500/80" />
                      )}

                      {/* Crop Marks */}
                      {guides.cropMarks && (
                        <div className="pointer-events-none absolute inset-0">
                          <span className="absolute top-2 left-2 h-4 w-4 border-t-2 border-l-2 border-black/70" />
                          <span className="absolute top-2 right-2 h-4 w-4 border-t-2 border-r-2 border-black/70" />
                          <span className="absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2 border-black/70" />
                          <span className="absolute right-2 bottom-2 h-4 w-4 border-r-2 border-b-2 border-black/70" />
                        </div>
                      )}

                      {/* Golden Snap Guides */}
                      {guides.centerGuides && snapGuideX !== null && (
                        <div
                          style={{ left: `${snapGuideX}%` }}
                          className="pointer-events-none absolute top-0 bottom-0 z-30 w-px bg-amber-400"
                        />
                      )}
                      {guides.centerGuides && snapGuideY !== null && (
                        <div
                          style={{ top: `${snapGuideY}%` }}
                          className="pointer-events-none absolute right-0 left-0 z-30 h-px bg-amber-400"
                        />
                      )}

                      {/* Interactive Overlay Layers */}
                      {layers.map((layer) => {
                        if (!layer.visible) return null;
                        const selected = selectedIds.includes(layer.id);
                        const fontSizePx = ((layer.fontSizePct || 4) / 100) * stageBaseW;
                        const padPx = ((layer.paddingPct ?? 1.2) / 100) * stageBaseW;
                        const blendCss =
                          layer.blendMode === 'source-over' ? 'normal' : layer.blendMode;

                        return (
                          <div
                            key={layer.id}
                            onPointerDown={(e) => startDrag(e, 'move', layer)}
                            style={{
                              left: `${layer.x}%`,
                              top: `${layer.y}%`,
                              width: `${layer.w}%`,
                              height: `${layer.h}%`,
                              opacity: layer.opacity,
                              mixBlendMode: blendCss as React.CSSProperties['mixBlendMode'],
                              transform: `translate(-50%, -50%) rotate(${layer.rotation}deg) scale(${
                                layer.flipX ? -1 : 1
                              }, ${layer.flipY ? -1 : 1})`,
                              filter: layer.shadow
                                ? `drop-shadow(0 4px ${Math.max(4, layer.shadowBlur * 0.6)}px ${layer.shadowColor})`
                                : undefined,
                            }}
                            className={`absolute flex items-center justify-center ${
                              layer.locked ? 'cursor-not-allowed' : 'cursor-move'
                            } ${selected ? 'z-20 ring-1 ring-[#F1641E]' : 'z-10'}`}
                          >
                            {layer.type === 'text' && (
                              <div
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  padding: `${padPx}px`,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent:
                                    layer.textAlign === 'left'
                                      ? 'flex-start'
                                      : layer.textAlign === 'right'
                                        ? 'flex-end'
                                        : 'center',
                                  backgroundColor:
                                    layer.bgOpacity > 0
                                      ? `${layer.bgColor}${Math.round(layer.bgOpacity * 255)
                                          .toString(16)
                                          .padStart(2, '0')}`
                                      : 'transparent',
                                  border:
                                    layer.borderWidth > 0
                                      ? `${layer.borderWidth}px solid ${layer.borderColor}`
                                      : 'none',
                                  borderRadius: `${layer.borderRadius}px`,
                                  fontFamily: getUnifiedFontCssStack(
                                    layer.fontFamily || 'Playfair Display'
                                  ),
                                  fontWeight: layer.fontWeight || 700,
                                  fontStyle: layer.italic ? 'italic' : 'normal',
                                  fontSize: `${fontSizePx}px`,
                                  letterSpacing: `${layer.letterSpacing || 0}em`,
                                  lineHeight: layer.lineHeight || 1.15,
                                  textTransform: layer.uppercase ? 'uppercase' : 'none',
                                  textAlign: layer.textAlign || 'center',
                                  color: layer.color,
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-word',
                                  overflow: 'hidden',
                                }}
                              >
                                {layer.text}
                              </div>
                            )}

                            {layer.type === 'image' && layer.imageUrl && (
                              <img
                                src={layer.imageUrl}
                                alt={layer.name}
                                draggable={false}
                                style={{
                                  borderRadius: `${layer.borderRadius}px`,
                                  border:
                                    layer.borderWidth > 0
                                      ? `${layer.borderWidth}px solid ${layer.borderColor}`
                                      : 'none',
                                  objectFit: layer.objectFit || 'contain',
                                }}
                                className="pointer-events-none h-full w-full"
                              />
                            )}

                            {layer.type === 'shape' && renderInlineShapeSvg(layer)}

                            {/* Selection Resize & Rotate Handles */}
                            {selected && !layer.locked && (
                              <>
                                {(
                                  [
                                    { kind: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                                    { kind: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                                    { kind: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                                    { kind: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize' },
                                    { kind: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                                    { kind: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                                    { kind: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                                    { kind: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize' },
                                  ] as const
                                ).map((h) => (
                                  <span
                                    key={h.kind}
                                    onPointerDown={(e) => startDrag(e, h.kind, layer)}
                                    className={`absolute h-2.5 w-2.5 rounded-full border border-[#F1641E] bg-white shadow ${h.cls}`}
                                  />
                                ))}
                                <span
                                  onPointerDown={(e) => startDrag(e, 'rotate', layer)}
                                  title={c.align.rotation}
                                  className="absolute -top-6 left-1/2 h-3.5 w-3.5 -translate-x-1/2 cursor-grab rounded-full border-2 border-[#F1641E] bg-white shadow active:cursor-grabbing"
                                />
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
});
