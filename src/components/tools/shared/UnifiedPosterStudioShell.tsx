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
import QRCode from 'qrcode';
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
  Bold,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  ChevronsUp,
  Clipboard,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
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
  Printer,
  QrCode,
  Redo2,
  RefreshCw,
  RotateCcw,
  Ruler,
  Save,
  ScanEye,
  Search,
  Shuffle,
  Sliders,
  Sparkles,
  Square,
  Strikethrough,
  Trash2,
  Type,
  Underline,
  Undo2,
  Ungroup,
  Unlock,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { NativeToolRunner } from '@/components/tools/NativeToolRunner';
import { PosterSizeControls } from '@/components/tools/shared/PosterSizeControls';
import { UnifiedFontPicker } from '@/components/tools/shared/UnifiedFontPicker';
import { UnifiedShapeSvg } from '@/components/tools/shared/UnifiedShapeSvg';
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
import {
  compositePosterForExport,
  extractDominantColorsFromDataUrl,
} from '@/lib/tools/unified-overlay-renderer';
import { UNIFIED_STUDIO_COPY } from '@/lib/tools/unified-studio-copy';
import {
  alignOverlayLayers,
  applyTextTransformValue,
  buildPosterCssFilter,
  createImageOverlayLayer,
  createOverlayLayerId,
  createQrOverlayLayer,
  createShapeOverlayLayer,
  createTextOverlayLayer,
  DEFAULT_BACKGROUND_SETTINGS,
  DEFAULT_GUIDE_SETTINGS,
  DEFAULT_POSTER_ADJUSTMENTS,
  distributeOverlayLayers,
  duplicateOverlayLayers,
  reorderOverlayLayer,
  UNIFIED_BLEND_MODES,
  UNIFIED_COLOR_PALETTES,
  UNIFIED_FILTER_PRESETS,
  UNIFIED_PAPER_TEXTURES,
  type AlignMode,
  type UnifiedBackgroundSettings,
  type UnifiedBlendMode,
  type UnifiedFrameMode,
  type UnifiedGuideSettings,
  type UnifiedOverlayLayer,
  type UnifiedPosterAdjustments,
  type UnifiedShapeKind,
  type UnifiedStageMode,
  type UnifiedStudioTab,
  type UnifiedTextTransform,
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
  'brushed-gold',
];

const FRAME_CLASSES: Record<UnifiedFrameMode, string> = {
  flat: 'shadow-[0_24px_60px_rgba(0,0,0,0.65)]',
  'matte-black':
    'p-3 bg-[#141416] ring-1 ring-white/10 shadow-[0_28px_70px_rgba(0,0,0,0.78)]',
  'natural-oak':
    'p-3.5 bg-gradient-to-br from-[#D6B083] via-[#C39869] to-[#A77D52] shadow-[0_28px_70px_rgba(0,0,0,0.65)]',
  'gallery-white':
    'p-3.5 bg-[#F5F4F0] ring-1 ring-black/15 shadow-[0_28px_70px_rgba(0,0,0,0.6)]',
  walnut:
    'p-3.5 bg-gradient-to-br from-[#5B3E2B] via-[#4A3122] to-[#362216] shadow-[0_28px_70px_rgba(0,0,0,0.78)]',
  'brushed-gold':
    'p-3 bg-gradient-to-br from-[#E2C275] via-[#C6A24C] to-[#8C6E29] shadow-[0_28px_70px_rgba(0,0,0,0.7)]',
};

const BASIC_SHAPES: Array<{ kind: UnifiedShapeKind; label: string }> = [
  { kind: 'rect', label: 'Rect' },
  { kind: 'rounded-rect', label: 'Card' },
  { kind: 'pill', label: 'Pill' },
  { kind: 'circle', label: 'Circle' },
  { kind: 'triangle', label: 'Triangle' },
  { kind: 'diamond', label: 'Diamond' },
  { kind: 'hexagon', label: 'Hex' },
];

const DIVIDER_SHAPES: Array<{ kind: UnifiedShapeKind; label: string }> = [
  { kind: 'line', label: 'Line' },
  { kind: 'double-line', label: 'Double' },
  { kind: 'dashed-line', label: 'Dashed' },
  { kind: 'frame-border', label: 'Border' },
  { kind: 'double-frame', label: 'Double Fr.' },
  { kind: 'corner-ornament', label: 'Corner' },
];

const STAMP_SHAPES: Array<{ kind: UnifiedShapeKind; label: string }> = [
  { kind: 'star', label: 'Star' },
  { kind: 'sparkle', label: 'Sparkle' },
  { kind: 'heart', label: 'Heart' },
  { kind: 'badge', label: 'Badge' },
  { kind: 'wax-seal', label: 'Seal' },
  { kind: 'stamp-oval', label: 'Stamp' },
  { kind: 'ribbon', label: 'Ribbon' },
  { kind: 'vinyl-mark', label: 'Vinyl' },
  { kind: 'cassette-reel', label: 'Reel' },
  { kind: 'film-strip', label: 'Film' },
];

const WEIGHT_OPTIONS = [300, 400, 500, 600, 700, 800, 900];

const MAT_COLORS = ['#FFFFFF', '#F8F6F1', '#EFE8DC', '#DCE4D6', '#1F2937', '#0D0D0F'];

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
}

function getDraftStorageKey(slug: string): string {
  return `podsy_unified_draft_v2_${slug}`;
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
  const L = c.labels;

  const nativeWrapperRef = useRef<HTMLDivElement | null>(null);
  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const canvasStageRef = useRef<HTMLDivElement | null>(null);
  const layerImageInputRef = useRef<HTMLInputElement | null>(null);
  const bgImageInputRef = useRef<HTMLInputElement | null>(null);
  const directUploadRef = useRef<HTMLInputElement | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  // Switcher & panel collapse
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState('');
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  // Studio tabs & stage mode
  const [activeTab, setActiveTab] = useState<UnifiedStudioTab>('tool');
  const [stageMode, setStageMode] = useState<UnifiedStageMode>('tool');
  const [zoom, setZoom] = useState(1);

  // Viewport size measured via ResizeObserver so the poster ALWAYS fits cleanly
  const [stageViewport, setStageViewport] = useState({ w: 720, h: 620 });

  // Snapshot captured from native tool
  const [baseSnapshotUrl, setBaseSnapshotUrl] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Unified size state (3 orientations, 22 ratios + custom inches, 40" min shortest side)
  const [orientation, setOrientation] = useState<PosterOrientation>('portrait');
  const [ratioId, setRatioId] = useState<UnifiedPosterRatioId>('2:3');
  const [customWidthIn, setCustomWidthIn] = useState(40);
  const [customHeightIn, setCustomHeightIn] = useState(60);

  // Export states
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [capturingMockup, setCapturingMockup] = useState(false);

  // Complete FX, Background, Frame & Print Guides
  const [frameMode, setFrameMode] = useState<UnifiedFrameMode>('flat');
  const [adjustments, setAdjustments] = useState<UnifiedPosterAdjustments>(
    DEFAULT_POSTER_ADJUSTMENTS
  );
  const [background, setBackground] = useState<UnifiedBackgroundSettings>(
    DEFAULT_BACKGROUND_SETTINGS
  );
  const [guides, setGuides] = useState<UnifiedGuideSettings>(DEFAULT_GUIDE_SETTINGS);
  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const [snapGuideY, setSnapGuideY] = useState<number | null>(null);

  // Color swatches & dominant poster color extraction
  const [customSwatches, setCustomSwatches] = useState<string[]>([
    '#111111',
    '#F1641E',
    '#D4AF37',
    '#2D5A3D',
    '#F5F2EB',
  ]);
  const [dominantColors, setDominantColors] = useState<string[]>([]);
  const [styleColor, setStyleColor] = useState('#111111');
  const [nudgeStep, setNudgeStep] = useState(1);

  // QR & Barcode builder inputs
  const [qrInput, setQrInput] = useState('https://open.spotify.com');
  const [barcodeCaption, setBarcodeCaption] = useState('0 24981 30042 7');

  // Overlay Layers & Undo/Redo History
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

  const showTempNote = useCallback((msg: string) => {
    setStatusNote(msg);
    window.setTimeout(() => {
      setStatusNote((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  // Measure visible stage viewport for exact fit-to-canvas calculation
  useEffect(() => {
    const el = stageViewportRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 80 && rect.height > 80) {
        setStageViewport({ w: rect.width, h: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [stageMode, panelCollapsed]);

  const previewBox = useMemo(() => {
    const padX = guides.rulers ? 96 : 64;
    const padY = guides.rulers ? 96 : 64;
    const frameExtra = frameMode === 'flat' ? 0 : 28;
    const availW = Math.max(180, stageViewport.w - padX - frameExtra);
    const availH = Math.max(220, Math.min(stageViewport.h - padY - frameExtra, 760));
    const aspect = dims.widthIn / Math.max(0.1, dims.heightIn);
    let w = availW;
    let h = w / aspect;
    if (h > availH) {
      h = availH;
      w = h * aspect;
    }
    return { w: Math.max(120, Math.round(w)), h: Math.max(120, Math.round(h)) };
  }, [stageViewport, dims.widthIn, dims.heightIn, frameMode, guides.rulers]);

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

  // Reset snapshot cleanly when changing tool slug
  useEffect(() => {
    setBaseSnapshotUrl(null);
    setStageMode('tool');
    setStatusNote(null);
    setDominantColors([]);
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

  // Capture base poster cleanly from mounted native tool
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

  const hasCustomCompositing = useMemo(() => {
    const hasLayer = layers.some((l) => l.visible);
    const hasAdj =
      adjustments.brightness !== 100 ||
      adjustments.contrast !== 100 ||
      adjustments.saturation !== 100 ||
      adjustments.hue !== 0 ||
      adjustments.blur > 0 ||
      adjustments.sepia > 0 ||
      adjustments.grayscale > 0 ||
      adjustments.invert > 0 ||
      adjustments.vignette > 0 ||
      adjustments.grain > 0 ||
      adjustments.scratches > 0 ||
      adjustments.texture !== 'none';
    const hasBg =
      background.fillType !== 'poster' ||
      Boolean(background.imageUrl) ||
      background.overlayOpacity > 0 ||
      background.matWidthPct > 0 ||
      background.posterOpacity !== 1;
    return hasLayer || hasAdj || hasBg;
  }, [layers, adjustments, background]);

  const captureCompositedMockup = useCallback(async (): Promise<string | null> => {
    setCapturingMockup(true);
    try {
      // Only recapture live tool if it's currently visible (never from display:none)
      const freshBase =
        stageMode === 'tool' ? (await syncBaseSnapshot()) || baseSnapshotUrl : baseSnapshotUrl;
      if (!freshBase && !hasCustomCompositing) return null;
      if (!hasCustomCompositing) return freshBase;
      const dataUrl = (await compositePosterForExport({
        baseDataUrl: freshBase,
        layers,
        dims,
        adjustments,
        background,
        format: 'mockup72',
      })) as string;
      return dataUrl || freshBase;
    } catch {
      return baseSnapshotUrl;
    } finally {
      setCapturingMockup(false);
    }
  }, [stageMode, syncBaseSnapshot, baseSnapshotUrl, hasCustomCompositing, layers, dims, adjustments, background]);

  useImperativeHandle(
    ref,
    () => ({
      captureMockupJpeg72: captureCompositedMockup,
    }),
    [captureCompositedMockup]
  );

  // Switch cleanly between Tool Editor and Studio Canvas
  const enterCanvasStage = useCallback(async () => {
    if (stageMode === 'tool') {
      // Capture WHILE the native tool is fully visible & laid out!
      await syncBaseSnapshot();
      setStageMode('canvas');
    } else {
      setStageMode('canvas');
    }
  }, [stageMode, syncBaseSnapshot]);

  const handleSelectStageMode = useCallback(
    async (mode: UnifiedStageMode) => {
      if (mode === 'canvas') {
        await enterCanvasStage();
      } else {
        setStageMode('tool');
      }
    },
    [enterCanvasStage]
  );

  const handleSelectTab = useCallback(
    async (tab: UnifiedStudioTab) => {
      setPanelCollapsed(false);
      setActiveTab(tab);
      if (tab !== 'tool' && tab !== 'size' && stageMode !== 'canvas') {
        await enterCanvasStage();
      }
    },
    [stageMode, enterCanvasStage]
  );

  // Force re-sync from Tool Editor (temporarily reveals native tool for clean frame capture)
  const handleForceRefresh = useCallback(async () => {
    if (stageMode === 'tool') {
      await syncBaseSnapshot();
      return;
    }
    setSyncing(true);
    setStageMode('tool');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await syncBaseSnapshot();
    setStageMode('canvas');
    setSyncing(false);
  }, [stageMode, syncBaseSnapshot]);

  // Add Layers
  const handleAddText = useCallback(
    async (presetText?: string, arc = false) => {
      if (stageMode === 'tool') await enterCanvasStage();
      const layer = createTextOverlayLayer({
        name: arc ? 'Curved Text' : 'Text Layer',
        text: presetText || L.placeholderText,
        color: styleColor,
        arcEnabled: arc,
        arcCurve: arc ? 48 : 0,
        y: 50 + (layers.length % 5) * 4 - 8,
      });
      void ensureUnifiedFontLoaded(layer.fontFamily || 'Playfair Display', layer.fontWeight || 700);
      commitLayers((prev) => [...prev, layer]);
      setSelectedIds([layer.id]);
    },
    [stageMode, enterCanvasStage, L.placeholderText, styleColor, layers.length, commitLayers]
  );

  const handleAddBrandBar = useCallback(async () => {
    if (stageMode === 'tool') await enterCanvasStage();
    const layer = createTextOverlayLayer({
      name: 'Brand Signature Bar',
      text: L.brandBarDefault,
      fontFamily: 'Space Mono',
      fontWeight: 600,
      fontSizePct: 2.3,
      letterSpacing: 0.16,
      x: 50,
      y: 94,
      w: 84,
      h: 5.5,
      color: '#FFFFFF',
      bgColor: '#111111',
      bgOpacity: 0.9,
      paddingPct: 0.8,
    });
    void ensureUnifiedFontLoaded('Space Mono', 600);
    commitLayers((prev) => [...prev, layer]);
    setSelectedIds([layer.id]);
  }, [stageMode, enterCanvasStage, L.brandBarDefault, commitLayers]);

  const handleAddShape = useCallback(
    async (kind: UnifiedShapeKind, caption?: string) => {
      if (stageMode === 'tool') await enterCanvasStage();
      const layer = createShapeOverlayLayer(kind, {
        color: styleColor,
        borderColor: styleColor,
        caption: caption ?? (kind === 'barcode' ? barcodeCaption : undefined),
        y: kind === 'frame-border' || kind === 'double-frame' ? 50 : 50 + (layers.length % 4) * 4 - 6,
      });
      commitLayers((prev) => [...prev, layer]);
      setSelectedIds([layer.id]);
    },
    [stageMode, enterCanvasStage, styleColor, barcodeCaption, layers.length, commitLayers]
  );

  const handleAddQrCode = useCallback(async () => {
    const clean = qrInput.trim();
    if (!clean) return;
    if (stageMode === 'tool') await enterCanvasStage();
    try {
      const dataUrl = await QRCode.toDataURL(clean, {
        margin: 1,
        width: 512,
        color: { dark: styleColor || '#111111', light: '#FFFFFF' },
      });
      const layer = createQrOverlayLayer(clean, dataUrl, {
        color: styleColor || '#111111',
        name: `QR · ${clean.replace(/^https?:\/\//, '').slice(0, 14)}`,
      });
      commitLayers((prev) => [...prev, layer]);
      setSelectedIds([layer.id]);
    } catch {
      showTempNote('Could not generate QR code.');
    }
  }, [qrInput, stageMode, enterCanvasStage, styleColor, commitLayers, showTempNote]);

  const handleLayerImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = async () => {
        if (stageMode === 'tool') await enterCanvasStage();
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const layer = createImageOverlayLayer(dataUrl, file.name.replace(/\.[^/.]+$/, ''), aspect);
        commitLayers((prev) => [...prev, layer]);
        setSelectedIds([layer.id]);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      if (stageMode === 'tool') await enterCanvasStage();
      setBackground((prev) => ({ ...prev, imageUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleScanDominantColors = useCallback(async () => {
    const src = stageMode === 'tool' ? (await syncBaseSnapshot()) || baseSnapshotUrl : baseSnapshotUrl;
    if (!src) return;
    const colors = await extractDominantColorsFromDataUrl(src, 6);
    if (colors.length > 0) {
      setDominantColors(colors);
      setCustomSwatches(colors);
    }
  }, [stageMode, syncBaseSnapshot, baseSnapshotUrl]);

  const handleShufflePalette = useCallback(() => {
    const next = UNIFIED_COLOR_PALETTES[Math.floor(Math.random() * UNIFIED_COLOR_PALETTES.length)];
    setCustomSwatches(next.swatches);
    setStyleColor(next.ink);
    setBackground((prev) => ({
      ...prev,
      solidColor: next.bg,
      gradientColorA: next.bg,
      gradientColorB: next.accent,
      matColor: next.mat,
    }));
  }, []);

  const handleSaveDraft = useCallback(() => {
    try {
      const payload = {
        layers,
        adjustments,
        background: { ...background, imageUrl: null }, // keep storage light
        frameMode,
        orientation,
        ratioId,
        customWidthIn,
        customHeightIn,
      };
      localStorage.setItem(getDraftStorageKey(activeSlug), JSON.stringify(payload));
      showTempNote(L.savedNote);
    } catch {
      showTempNote('Could not save draft.');
    }
  }, [activeSlug, layers, adjustments, background, frameMode, orientation, ratioId, customWidthIn, customHeightIn, showTempNote, L.savedNote]);

  const handleLoadDraft = useCallback(() => {
    try {
      const raw = localStorage.getItem(getDraftStorageKey(activeSlug));
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.layers)) setLayers(parsed.layers);
      if (parsed.adjustments) setAdjustments({ ...DEFAULT_POSTER_ADJUSTMENTS, ...parsed.adjustments });
      if (parsed.background) setBackground((prev) => ({ ...prev, ...parsed.background }));
      if (parsed.frameMode) setFrameMode(parsed.frameMode);
      if (parsed.orientation) setOrientation(parsed.orientation);
      if (parsed.ratioId) setRatioId(parsed.ratioId);
      if (parsed.customWidthIn) setCustomWidthIn(parsed.customWidthIn);
      if (parsed.customHeightIn) setCustomHeightIn(parsed.customHeightIn);
      showTempNote(L.loadedNote);
    } catch {
      showTempNote('No saved draft found.');
    }
  }, [activeSlug, showTempNote, L.loadedNote]);

  const handleResetAll = useCallback(() => {
    setHistoryPast((past) => [...past.slice(-29), layers]);
    setHistoryFuture([]);
    setLayers([]);
    setSelectedIds([]);
    setAdjustments(DEFAULT_POSTER_ADJUSTMENTS);
    setBackground(DEFAULT_BACKGROUND_SETTINGS);
    setFrameMode('flat');
    setZoom(1);
  }, [layers]);

  const handleUpdateSelected = useCallback(
    (patch: Partial<UnifiedOverlayLayer>) => {
      if (selectedIds.length === 0) return;
      const targetSet = new Set(selectedIds);
      commitLayers((prev) => prev.map((l) => (targetSet.has(l.id) ? { ...l, ...patch } : l)));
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

  const handleLockAll = useCallback(
    (lock: boolean) => {
      commitLayers((prev) => prev.map((l) => ({ ...l, locked: lock })));
    },
    [commitLayers]
  );

  const handleGroupToggle = useCallback(() => {
    if (selectedIds.length === 0) return;
    const targets = layers.filter((l) => selectedIds.includes(l.id));
    const existingGroup = targets[0]?.groupId;
    const allSame = existingGroup && targets.every((t) => t.groupId === existingGroup);
    if (allSame) {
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

  const handleEyedropper = useCallback(async () => {
    const win = window as unknown as {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    };
    if (!win.EyeDropper) {
      showTempNote(L.eyedropperUnsupported);
      return;
    }
    try {
      const res = await new win.EyeDropper().open();
      if (res?.sRGBHex) {
        const hex = res.sRGBHex.toUpperCase();
        setStyleColor(hex);
        setCustomSwatches((prev) => [hex, ...prev.filter((s) => s !== hex)].slice(0, 8));
        if (selectedIds.length > 0) handleUpdateSelected({ color: hex });
      }
    } catch {
      // User cancelled
    }
  }, [L.eyedropperUnsupported, showTempNote, selectedIds.length, handleUpdateSelected]);

  // Unified Export Handler (PNG 300 / JPG 300 / PDF / SVG / Clipboard)
  const handleExport = useCallback(
    async (
      format: 'png300' | 'jpg300' | 'pdf' | 'svg' | 'clipboard',
      targetDims: ResolvedPosterDimensions = dims
    ) => {
      setExporting(true);
      setExportProgress(0);
      try {
        const freshBase =
          stageMode === 'tool' ? (await syncBaseSnapshot()) || baseSnapshotUrl : baseSnapshotUrl;
        const safeSlug = activeSlug.replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
        await compositePosterForExport({
          baseDataUrl: freshBase,
          layers,
          dims: targetDims,
          adjustments,
          background,
          format,
          filename: `podsypro-${safeSlug}-${targetDims.widthIn}x${targetDims.heightIn}in-300dpi`,
          onProgress: (pct) => setExportProgress(pct),
        });
        if (format === 'clipboard') showTempNote(L.copiedNote);
      } catch {
        showTempNote('Export failed. Sync the poster first and try again.');
      } finally {
        setExporting(false);
        setExportProgress(null);
      }
    },
    [dims, stageMode, syncBaseSnapshot, baseSnapshotUrl, activeSlug, layers, adjustments, background, showTempNote, L.copiedNote]
  );

  // Keyboard shortcuts inside Studio Canvas
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (stageMode !== 'canvas') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && selectedIds.length > 0) {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if (selectedIds.length === 0) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }
      const step = e.shiftKey ? 2.5 : nudgeStep * 0.5;
      if (e.key === 'ArrowLeft') { e.preventDefault(); handleNudge(-step, 0); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); handleNudge(step, 0); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); handleNudge(0, -step); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); handleNudge(0, step); }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stageMode, selectedIds.length, nudgeStep, handleUndo, handleRedo, handleDuplicateSelected, handleDeleteSelected, handleNudge]);

  // Drag / 8-handle resize / rotate
  const startDrag = (e: React.PointerEvent, kind: DragKind, layer: UnifiedOverlayLayer) => {
    if (layer.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const stageEl = canvasStageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();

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
    };
  };

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      const d = dragRef.current;
      if (!d) return;
      if (d.kind === 'rotate') {
        const angle = (Math.atan2(e.clientY - d.centerY, e.clientX - d.centerX) * 180) / Math.PI + 90;
        let snapped = Math.round(angle);
        if (guides.snap) {
          for (const target of [0, 45, 90, 135, 180, -45, -90, -135, -180]) {
            if (Math.abs(snapped - target) <= 4) { snapped = target; break; }
          }
        }
        setLayers((prev) => prev.map((l) => (l.id === d.layerId ? { ...l, rotation: snapped } : l)));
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
          for (const snapPt of [10, 25, 33.33, 50, 66.67, 75, 90]) {
            if (Math.abs(nx - snapPt) < 1.3) { nx = snapPt; gx = snapPt; }
            if (Math.abs(ny - snapPt) < 1.3) { ny = snapPt; gy = snapPt; }
          }
        }
        setSnapGuideX(gx);
        setSnapGuideY(gy);
        setLayers((prev) =>
          prev.map((l) =>
            l.id === d.layerId
              ? {
                  ...l,
                  x: Number(Math.max(0, Math.min(100, nx)).toFixed(2)),
                  y: Number(Math.max(0, Math.min(100, ny)).toFixed(2)),
                }
              : l
          )
        );
        return;
      }

      let nw = d.origW;
      let nh = d.origH;
      let nx = d.origX;
      let ny = d.origY;
      if (d.kind.includes('e')) { nw = Math.max(3, d.origW + dxPct); nx = d.origX + (nw - d.origW) / 2; }
      if (d.kind.includes('w')) { nw = Math.max(3, d.origW - dxPct); nx = d.origX - (nw - d.origW) / 2; }
      if (d.kind.includes('s')) { nh = Math.max(1.5, d.origH + dyPct); ny = d.origY + (nh - d.origH) / 2; }
      if (d.kind.includes('n')) { nh = Math.max(1.5, d.origH - dyPct); ny = d.origY - (nh - d.origH) / 2; }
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

  // Categorized tools for top switcher dropdown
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

  const toggleGuide = (key: keyof UnifiedGuideSettings) => {
    setGuides((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const tabItems: Array<{ id: UnifiedStudioTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'tool', label: c.tabs.tool, Icon: Sliders },
    { id: 'fx', label: c.tabs.fx, Icon: Sparkles },
    { id: 'layers', label: c.tabs.layers, Icon: Layers },
    { id: 'add', label: c.tabs.add, Icon: Plus },
    { id: 'type', label: c.tabs.type, Icon: Type },
    { id: 'align', label: c.tabs.align, Icon: AlignCenter },
    { id: 'size', label: c.tabs.size, Icon: Maximize2 },
  ];

  // Background CSS matching export renderer
  const stageBgStyle = useMemo<React.CSSProperties>(() => {
    if (background.fillType === 'linear') {
      return {
        backgroundImage: `linear-gradient(${background.gradientAngle}deg, ${background.gradientColorA}, ${background.gradientColorB})`,
      };
    }
    if (background.fillType === 'radial') {
      return {
        backgroundImage: `radial-gradient(circle, ${background.gradientColorA}, ${background.gradientColorB})`,
      };
    }
    return {
      backgroundColor: background.fillType === 'solid' ? background.solidColor : '#FFFFFF',
    };
  }, [background]);

  return (
    <div className="flex min-h-[780px] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-[#0B0B0E] text-zinc-100 shadow-sm lg:flex-row dark:border-white/10">
      {/* Hidden File Inputs */}
      <input
        ref={layerImageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleLayerImageUpload}
        className="hidden"
      />
      <input
        ref={bgImageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleBgImageUpload}
        className="hidden"
      />
      {onUploadDirectToMockup && (
        <input
          ref={directUploadRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () => {
              if (typeof r.result === 'string') onUploadDirectToMockup(r.result);
            };
            r.readAsDataURL(f);
            e.target.value = '';
          }}
          className="hidden"
        />
      )}

      {/* ======================================================= */}
      {/* LEFT FIXED UNIFIED PANEL (Collapsible to Slim Rail)     */}
      {/* ======================================================= */}
      <aside
        className={`flex shrink-0 flex-col border-b border-white/10 bg-[#121216] transition-[width] duration-150 lg:border-r lg:border-b-0 ${
          panelCollapsed ? 'w-full lg:w-[54px]' : 'w-full lg:w-[348px] xl:w-[376px]'
        }`}
      >
        {panelCollapsed ? (
          <div className="flex flex-row items-center gap-1 overflow-x-auto p-1.5 lg:flex-col lg:py-2">
            <button
              type="button"
              onClick={() => setPanelCollapsed(false)}
              title={c.expandPanel}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-200 hover:border-[#F1641E]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            {tabItems.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => void handleSelectTab(id)}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                  activeTab === id ? 'bg-[#F1641E] text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        ) : (
          <>
            {/* Top Tool Switcher Dropdown */}
            <div className="border-b border-white/10 p-3" ref={switcherRef}>
              <div className="mb-2 flex items-center justify-between gap-2">
                {onBackToGrid ? (
                  <button
                    type="button"
                    onClick={onBackToGrid}
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-zinc-900 px-2 py-1 text-[11px] font-semibold text-zinc-300 hover:border-white/25 hover:text-white"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    <span>{c.backToAll}</span>
                  </button>
                ) : (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    PodsyPro Studio
                  </span>
                )}
                <div className="flex items-center gap-1.5">
                  {activeNiche && (
                    <span className="max-w-[140px] truncate rounded-md bg-[#F1641E]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FF9B6B]">
                      {activeNiche}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPanelCollapsed(true)}
                    title={c.collapsePanel}
                    className="hidden rounded-md border border-white/10 bg-zinc-900 p-1 text-zinc-400 hover:border-white/25 hover:text-white lg:inline-flex"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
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
                                      if (item.slug !== activeSlug) onSelectToolSlug(item.slug);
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

            {/* 7 Grouped Tool Tabs */}
            <div className="grid grid-cols-7 border-b border-white/10 bg-zinc-950/70 p-1 gap-0.5">
              {tabItems.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => void handleSelectTab(id)}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[9.5px] font-semibold transition ${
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

            {/* Scrollable Panel Body */}
            <div className="max-h-[440px] flex-1 space-y-4 overflow-y-auto p-3 lg:max-h-[calc(100vh-285px)]">
              {/* ============ TOOL TAB ============ */}
              {activeTab === 'tool' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-zinc-900/60 p-2">
                    <button
                      type="button"
                      onClick={() => void handleSelectStageMode('tool')}
                      className={`rounded-lg py-2 text-[11px] font-bold transition ${
                        stageMode === 'tool'
                          ? 'bg-[#F1641E] text-white'
                          : 'border border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {L.openToolEditor}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSelectStageMode('canvas')}
                      className={`rounded-lg py-2 text-[11px] font-bold transition ${
                        stageMode === 'canvas'
                          ? 'bg-[#F1641E] text-white'
                          : 'border border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {L.openCanvasStage}
                    </button>
                  </div>

                  {/* Quick Add All */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {L.quickAdd}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button type="button" onClick={() => void handleAddText()} className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                        <Type className="h-4 w-4 text-[#F1641E]" /><span>{L.addText}</span>
                      </button>
                      <button type="button" onClick={() => void handleAddText('LIMITED EDITION', true)} className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                        <Sparkles className="h-4 w-4 text-[#F1641E]" /><span>{L.addArcText}</span>
                      </button>
                      <button type="button" onClick={() => layerImageInputRef.current?.click()} className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                        <ImagePlus className="h-4 w-4 text-[#F1641E]" /><span>{L.addImage}</span>
                      </button>
                      <button type="button" onClick={() => void handleAddQrCode()} className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                        <QrCode className="h-4 w-4 text-[#F1641E]" /><span>QR Code</span>
                      </button>
                      <button type="button" onClick={() => void handleAddShape('barcode')} className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                        <Minus className="h-4 w-4 rotate-90 text-[#F1641E]" /><span>Barcode</span>
                      </button>
                      <button type="button" onClick={() => void handleAddBrandBar()} className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-zinc-900/70 py-2 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                        <Frame className="h-4 w-4 text-[#F1641E]" /><span>{L.addBrandBar}</span>
                      </button>
                    </div>
                  </div>

                  {/* 10 Ready Themes */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        {L.themes}
                      </span>
                      <button
                        type="button"
                        onClick={handleShufflePalette}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-zinc-950 px-2 py-0.5 text-[10px] font-semibold text-zinc-300 hover:border-[#F1641E]"
                      >
                        <Shuffle className="h-3 w-3 text-[#F1641E]" />
                        <span>{L.shuffle}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {UNIFIED_COLOR_PALETTES.map((pal) => (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={async () => {
                            setCustomSwatches(pal.swatches);
                            setStyleColor(pal.ink);
                            setBackground((prev) => ({
                              ...prev,
                              solidColor: pal.bg,
                              gradientColorA: pal.bg,
                              gradientColorB: pal.accent,
                              matColor: pal.mat,
                            }));
                            if (stageMode === 'tool') await enterCanvasStage();
                          }}
                          className="rounded-lg border border-white/10 bg-zinc-950 p-1.5 text-left hover:border-[#F1641E]"
                        >
                          <div className="mb-1 flex h-2.5 overflow-hidden rounded">
                            {pal.swatches.map((sw) => (
                              <span key={sw} className="flex-1" style={{ backgroundColor: sw }} />
                            ))}
                          </div>
                          <div className="truncate text-[10px] font-semibold text-zinc-300">
                            {pal.name}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Draft Persistence */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button type="button" onClick={handleSaveDraft} className="rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                      {L.saveLocal}
                    </button>
                    <button type="button" onClick={handleLoadDraft} className="rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                      {L.loadLocal}
                    </button>
                    <button type="button" onClick={handleResetAll} className="rounded-lg border border-red-500/30 bg-red-500/10 py-1.5 text-[10px] font-semibold text-red-300 hover:bg-red-500/20">
                      {L.resetProject}
                    </button>
                  </div>
                </div>
              )}

              {/* ============ BG & FX TAB ============ */}
              {activeTab === 'fx' && (
                <div className="space-y-4">
                  {/* Background Fill Engine */}
                  <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {L.bgFill}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          { id: 'poster', label: L.bgPosterOnly },
                          { id: 'solid', label: L.bgSolid },
                          { id: 'linear', label: L.bgLinear },
                          { id: 'radial', label: L.bgRadial },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setBackground((p) => ({ ...p, fillType: opt.id }))}
                          className={`rounded-md py-1.5 text-[10px] font-semibold ${
                            background.fillType === opt.id
                              ? 'bg-[#F1641E] text-white'
                              : 'border border-white/10 bg-zinc-950 text-zinc-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {background.fillType === 'solid' && (
                      <label className="flex items-center justify-between rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-[11px]">
                        <span>Color</span>
                        <input
                          type="color"
                          value={background.solidColor}
                          onChange={(e) => setBackground((p) => ({ ...p, solidColor: e.target.value }))}
                          className="h-5 w-8 cursor-pointer bg-transparent"
                        />
                      </label>
                    )}
                    {(background.fillType === 'linear' || background.fillType === 'radial') && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="flex items-center justify-between rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[10px]">
                            <span>Start</span>
                            <input type="color" value={background.gradientColorA} onChange={(e) => setBackground((p) => ({ ...p, gradientColorA: e.target.value }))} className="h-5 w-6 bg-transparent" />
                          </label>
                          <label className="flex items-center justify-between rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[10px]">
                            <span>End</span>
                            <input type="color" value={background.gradientColorB} onChange={(e) => setBackground((p) => ({ ...p, gradientColorB: e.target.value }))} className="h-5 w-6 bg-transparent" />
                          </label>
                        </div>
                        {background.fillType === 'linear' && (
                          <div>
                            <div className="flex justify-between text-[10px] text-zinc-400">
                              <span>{L.angle}</span>
                              <span className="font-mono">{background.gradientAngle}°</span>
                            </div>
                            <input type="range" min={0} max={360} value={background.gradientAngle} onChange={(e) => setBackground((p) => ({ ...p, gradientAngle: Number(e.target.value) }))} className="w-full accent-[#F1641E]" />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Background Photo */}
                    <div className="border-t border-white/10 pt-2 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.bgImage}</span>
                        <div className="flex gap-1">
                          <button type="button" onClick={() => bgImageInputRef.current?.click()} className="inline-flex items-center gap-1 rounded bg-zinc-950 border border-white/15 px-2 py-1 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                            <Upload className="h-3 w-3" /><span>{L.uploadBg}</span>
                          </button>
                          {background.imageUrl && (
                            <button type="button" onClick={() => setBackground((p) => ({ ...p, imageUrl: null }))} className="rounded bg-red-500/15 px-2 py-1 text-[10px] text-red-300">
                              {L.clearBg}
                            </button>
                          )}
                        </div>
                      </div>
                      {background.imageUrl && (
                        <div className="space-y-1.5 text-[10px]">
                          <div className="flex justify-between"><span>{L.opacity}</span><span>{Math.round(background.imageOpacity * 100)}%</span></div>
                          <input type="range" min={0} max={1} step={0.02} value={background.imageOpacity} onChange={(e) => setBackground((p) => ({ ...p, imageOpacity: Number(e.target.value) }))} className="w-full accent-[#F1641E]" />
                          <div className="flex justify-between"><span>Zoom</span><span>{background.imageZoom.toFixed(2)}×</span></div>
                          <input type="range" min={1} max={2.5} step={0.05} value={background.imageZoom} onChange={(e) => setBackground((p) => ({ ...p, imageZoom: Number(e.target.value) }))} className="w-full accent-[#F1641E]" />
                          <div className="flex justify-between"><span>{L.blur}</span><span>{background.imageBlur}px</span></div>
                          <input type="range" min={0} max={16} value={background.imageBlur} onChange={(e) => setBackground((p) => ({ ...p, imageBlur: Number(e.target.value) }))} className="w-full accent-[#F1641E]" />
                        </div>
                      )}
                      <div>
                        <div className="flex justify-between text-[10px] text-zinc-400">
                          <span>{L.overlayColor}</span>
                          <span>{Math.round(background.overlayOpacity * 100)}%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input type="color" value={background.overlayColor} onChange={(e) => setBackground((p) => ({ ...p, overlayColor: e.target.value }))} className="h-5 w-7 bg-transparent" />
                          <input type="range" min={0} max={0.85} step={0.02} value={background.overlayOpacity} onChange={(e) => setBackground((p) => ({ ...p, overlayOpacity: Number(e.target.value) }))} className="flex-1 accent-[#F1641E]" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <div>
                          <div className="flex justify-between text-[10px] text-zinc-400">
                            <span>{L.posterOpacity}</span>
                            <span>{Math.round(background.posterOpacity * 100)}%</span>
                          </div>
                          <input type="range" min={0.1} max={1} step={0.02} value={background.posterOpacity} onChange={(e) => setBackground((p) => ({ ...p, posterOpacity: Number(e.target.value) }))} className="w-full accent-[#F1641E]" />
                        </div>
                        <div>
                          <span className="block text-[10px] text-zinc-400 mb-1">{L.posterFit}</span>
                          <div className="grid grid-cols-2 gap-1">
                            {(['contain', 'cover'] as const).map((fit) => (
                              <button key={fit} type="button" onClick={() => setBackground((p) => ({ ...p, posterFit: fit }))} className={`rounded py-1 text-[10px] font-semibold capitalize ${background.posterFit === fit ? 'bg-[#F1641E] text-white' : 'border border-white/10 bg-zinc-950 text-zinc-400'}`}>
                                {fit}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Mat / Passepartout */}
                  <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      <span>{L.matTitle}</span>
                      <span className="font-mono text-zinc-200">{background.matWidthPct}%</span>
                    </div>
                    <input type="range" min={0} max={16} step={0.5} value={background.matWidthPct} onChange={(e) => setBackground((p) => ({ ...p, matWidthPct: Number(e.target.value) }))} className="w-full accent-[#F1641E]" />
                    <div className="flex items-center gap-1.5">
                      {MAT_COLORS.map((hex) => (
                        <button key={hex} type="button" onClick={() => setBackground((p) => ({ ...p, matColor: hex }))} className={`h-6 w-6 rounded-md border ${background.matColor === hex ? 'border-[#F1641E] ring-1 ring-[#F1641E]' : 'border-white/20'}`} style={{ backgroundColor: hex }} />
                      ))}
                      <input type="color" value={background.matColor} onChange={(e) => setBackground((p) => ({ ...p, matColor: e.target.value }))} className="ml-auto h-6 w-7 cursor-pointer bg-transparent" />
                    </div>
                  </div>

                  {/* Color & Image Adjustments */}
                  <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        {L.filterPresets}
                      </span>
                      <button type="button" onClick={() => setAdjustments(DEFAULT_POSTER_ADJUSTMENTS)} className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-white">
                        <RotateCcw className="h-3 w-3" /><span>{L.resetFx}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {UNIFIED_FILTER_PRESETS.map((preset) => (
                        <button key={preset.id} type="button" onClick={() => setAdjustments((p) => ({ ...p, ...preset.patch }))} className="rounded border border-white/10 bg-zinc-950 py-1 text-[9.5px] font-semibold text-zinc-300 hover:border-[#F1641E] hover:text-white">
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1.5 pt-1 text-[10px]">
                      {(
                        [
                          { key: 'brightness', label: L.brightness, min: 50, max: 180, unit: '%' },
                          { key: 'contrast', label: L.contrast, min: 50, max: 180, unit: '%' },
                          { key: 'saturation', label: L.saturation, min: 0, max: 200, unit: '%' },
                          { key: 'hue', label: L.hue, min: -180, max: 180, unit: '°' },
                          { key: 'blur', label: L.blur, min: 0, max: 12, unit: 'px' },
                          { key: 'sepia', label: L.sepia, min: 0, max: 100, unit: '%' },
                          { key: 'grayscale', label: L.grayscale, min: 0, max: 100, unit: '%' },
                          { key: 'invert', label: L.invert, min: 0, max: 100, unit: '%' },
                        ] as const
                      ).map((sl) => (
                        <div key={sl.key}>
                          <div className="flex justify-between text-zinc-400">
                            <span>{sl.label}</span>
                            <span className="font-mono text-zinc-200">
                              {adjustments[sl.key]}{sl.unit}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={sl.min}
                            max={sl.max}
                            value={adjustments[sl.key]}
                            onChange={(e) =>
                              setAdjustments((p) => ({ ...p, [sl.key]: Number(e.target.value) }))
                            }
                            className="w-full accent-[#F1641E]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Paper Texture, Grain, Vignette, Scratches */}
                  <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {L.textureTitle}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {UNIFIED_PAPER_TEXTURES.map((tex) => (
                        <button
                          key={tex.id}
                          type="button"
                          onClick={() => setAdjustments((p) => ({ ...p, texture: tex.id }))}
                          className={`rounded border py-1 text-[9.5px] font-semibold ${
                            adjustments.texture === tex.id
                              ? 'border-[#F1641E] bg-[#F1641E] text-white'
                              : 'border-white/10 bg-zinc-950 text-zinc-300'
                          }`}
                        >
                          {tex.label}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1.5 text-[10px]">
                      {(
                        [
                          { key: 'grain', label: L.grain },
                          { key: 'vignette', label: L.vignette },
                          { key: 'scratches', label: L.scratches },
                        ] as const
                      ).map((sl) => (
                        <div key={sl.key}>
                          <div className="flex justify-between text-zinc-400">
                            <span>{sl.label}</span>
                            <span className="font-mono text-zinc-200">{adjustments[sl.key]}%</span>
                          </div>
                          <input type="range" min={0} max={100} value={adjustments[sl.key]} onChange={(e) => setAdjustments((p) => ({ ...p, [sl.key]: Number(e.target.value) }))} className="w-full accent-[#F1641E]" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Frame Mockup Preview */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {L.frameTitle}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {FRAME_OPTIONS.map((fm) => (
                        <button
                          key={fm}
                          type="button"
                          onClick={() => setFrameMode(fm)}
                          className={`rounded-lg border px-2 py-1.5 text-[10px] font-semibold ${
                            frameMode === fm
                              ? 'border-[#F1641E] bg-[#F1641E] text-white'
                              : 'border-white/10 bg-zinc-950 text-zinc-300'
                          }`}
                        >
                          {c.frames[fm]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ============ LAYERS TAB ============ */}
              {activeTab === 'layers' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    <button type="button" onClick={() => void handleAddText()} className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#F1641E] py-2 text-[11px] font-bold text-white hover:bg-[#D95314]">
                      <Type className="h-3.5 w-3.5" /><span>{L.addText}</span>
                    </button>
                    <button type="button" onClick={() => layerImageInputRef.current?.click()} className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-zinc-900 py-2 text-[11px] font-bold text-zinc-100 hover:border-[#F1641E]">
                      <ImagePlus className="h-3.5 w-3.5" /><span>{L.addImage}</span>
                    </button>
                    <button type="button" onClick={() => void handleAddBrandBar()} className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-zinc-900 py-2 text-[11px] font-bold text-zinc-100 hover:border-[#F1641E]">
                      <Frame className="h-3.5 w-3.5" /><span>Bar</span>
                    </button>
                  </div>

                  {layers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-zinc-900/70 p-2">
                      <button type="button" onClick={() => handleLockAll(true)} className="rounded border border-white/10 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-300 hover:border-[#F1641E]">
                        {L.lockAll}
                      </button>
                      <button type="button" onClick={() => handleLockAll(false)} className="rounded border border-white/10 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-300 hover:border-[#F1641E]">
                        {L.unlockAll}
                      </button>
                      {selectedIds.length > 0 && (
                        <>
                          <button type="button" onClick={handleGroupToggle} className="inline-flex items-center gap-1 rounded border border-white/10 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-200 hover:border-[#F1641E]">
                            {selectedLayer?.groupId ? <Ungroup className="h-3 w-3" /> : <Group className="h-3 w-3" />}
                            <span>{selectedLayer?.groupId ? L.ungroup : L.group}</span>
                          </button>
                          <button type="button" onClick={handleDuplicateSelected} className="rounded border border-white/10 bg-zinc-950 p-1 text-zinc-200 hover:border-[#F1641E]">
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={handleDeleteSelected} className="rounded border border-red-500/30 bg-red-500/10 p-1 text-red-300">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {layers.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 bg-zinc-950/60 p-5 text-center text-[11px] leading-relaxed text-zinc-500">
                      {L.emptyLayers}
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
                                  prev.includes(layer.id) ? prev.filter((id) => id !== layer.id) : [...prev, layer.id]
                                );
                              } else {
                                setSelectedIds([layer.id]);
                              }
                            }}
                            className={`cursor-pointer rounded-xl border p-2 transition ${
                              isSelected ? 'border-[#F1641E] bg-[#F1641E]/15' : 'border-white/10 bg-zinc-950/80 hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/5 text-[#F1641E]">
                                {layer.type === 'text' ? <Type className="h-3.5 w-3.5" /> : layer.type === 'qr' ? <QrCode className="h-3.5 w-3.5" /> : layer.type === 'image' ? <ImagePlus className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
                              </span>
                              {editingLayerId === layer.id ? (
                                <input
                                  type="text"
                                  value={layer.name}
                                  autoFocus
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) =>
                                    commitLayers((prev) => prev.map((l) => (l.id === layer.id ? { ...l, name: e.target.value } : l)), true)
                                  }
                                  onBlur={() => setEditingLayerId(null)}
                                  onKeyDown={(e) => { if (e.key === 'Enter') setEditingLayerId(null); }}
                                  className="min-w-0 flex-1 rounded bg-zinc-900 px-1.5 py-0.5 text-xs text-white focus:outline-none"
                                />
                              ) : (
                                <button
                                  type="button"
                                  onDoubleClick={(e) => { e.stopPropagation(); setEditingLayerId(layer.id); }}
                                  className="min-w-0 flex-1 truncate text-left text-xs font-semibold text-zinc-100"
                                >
                                  {layer.name}
                                </button>
                              )}
                              {layer.groupId && <span className="rounded bg-white/10 px-1 text-[9px] font-bold">G</span>}
                              <button type="button" onClick={(e) => { e.stopPropagation(); commitLayers((prev) => prev.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l))); }} className="rounded p-1 text-zinc-400 hover:bg-white/10">
                                {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-zinc-600" />}
                              </button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); commitLayers((prev) => prev.map((l) => (l.id === layer.id ? { ...l, locked: !l.locked } : l))); }} className="rounded p-1 text-zinc-400 hover:bg-white/10">
                                {layer.locked ? <Lock className="h-3.5 w-3.5 text-amber-400" /> : <Unlock className="h-3.5 w-3.5" />}
                              </button>
                            </div>
                            {isSelected && (
                              <div className="mt-2 grid grid-cols-4 gap-1 border-t border-white/10 pt-2">
                                {(['front', 'up', 'down', 'back'] as const).map((dir) => (
                                  <button key={dir} type="button" onClick={(e) => { e.stopPropagation(); commitLayers((prev) => reorderOverlayLayer(prev, layer.id, dir)); }} className="inline-flex items-center justify-center rounded bg-zinc-900 py-1 text-[10px] font-semibold capitalize text-zinc-300 hover:bg-white/10">
                                    {dir === 'front' ? <ChevronsUp className="h-3 w-3" /> : dir === 'up' ? <ArrowUp className="h-3 w-3" /> : dir === 'down' ? <ArrowDown className="h-3 w-3" /> : <ChevronsDown className="h-3 w-3" />}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {selectedLayer && (
                    <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                      <div>
                        <div className="mb-1 flex justify-between text-[10px] text-zinc-400">
                          <span>{L.opacity}</span>
                          <span className="font-mono">{Math.round(selectedLayer.opacity * 100)}%</span>
                        </div>
                        <input type="range" min={0.05} max={1} step={0.01} value={selectedLayer.opacity} onChange={(e) => handleUpdateSelected({ opacity: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] text-zinc-400">{L.blendMode}</label>
                        <select value={selectedLayer.blendMode} onChange={(e) => handleUpdateSelected({ blendMode: e.target.value as UnifiedBlendMode })} className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white">
                          {UNIFIED_BLEND_MODES.map((bm) => (
                            <option key={bm.value} value={bm.value}>{bm.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ============ ADD TAB (QR, Barcode, Shapes, Dividers, Stamps) ============ */}
              {activeTab === 'add' && (
                <div className="space-y-4">
                  {/* Real Scannable QR Code */}
                  <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      <QrCode className="h-3.5 w-3.5 text-[#F1641E]" />
                      <span>{L.qrTitle}</span>
                    </div>
                    <input type="text" value={qrInput} onChange={(e) => setQrInput(e.target.value)} placeholder={L.qrPlaceholder} className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-[#F1641E] focus:outline-none" />
                    <button type="button" onClick={() => void handleAddQrCode()} className="w-full rounded-lg bg-[#F1641E] py-1.5 text-xs font-bold text-white hover:bg-[#D95314]">
                      {L.addQr}
                    </button>
                  </div>

                  {/* Barcode */}
                  <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.barcodeTitle}</div>
                    <input type="text" value={barcodeCaption} onChange={(e) => setBarcodeCaption(e.target.value)} placeholder={L.barcodeCaption} className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#F1641E] focus:outline-none" />
                    <button type="button" onClick={() => void handleAddShape('barcode', barcodeCaption)} className="w-full rounded-lg border border-white/15 bg-zinc-950 py-1.5 text-xs font-semibold text-zinc-100 hover:border-[#F1641E]">
                      {L.addBarcode}
                    </button>
                  </div>

                  {/* Shapes */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.shapesTitle}</div>
                    <div className="grid grid-cols-4 gap-1">
                      {BASIC_SHAPES.map((s) => (
                        <button key={s.kind} type="button" onClick={() => void handleAddShape(s.kind)} className="rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-[10px] font-semibold text-zinc-300 hover:border-[#F1641E] hover:text-white">
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dividers & Borders */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.dividersTitle}</div>
                    <div className="grid grid-cols-3 gap-1">
                      {DIVIDER_SHAPES.map((s) => (
                        <button key={s.kind} type="button" onClick={() => void handleAddShape(s.kind)} className="rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-[10px] font-semibold text-zinc-300 hover:border-[#F1641E] hover:text-white">
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Stamps, Badges & Music/Movie Stickers */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.stampsTitle}</div>
                    <div className="grid grid-cols-4 gap-1">
                      {STAMP_SHAPES.map((s) => (
                        <button key={s.kind} type="button" onClick={() => void handleAddShape(s.kind)} className="rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-[10px] font-semibold text-zinc-300 hover:border-[#F1641E] hover:text-white">
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ============ TYPE & COLORS TAB ============ */}
              {activeTab === 'type' && (
                <div className="space-y-3.5">
                  {selectedLayer?.type === 'text' && (
                    <div className="space-y-2.5 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                      <textarea rows={2} value={selectedLayer.text || ''} onChange={(e) => handleUpdateSelected({ text: e.target.value })} className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-[#F1641E] focus:outline-none" />
                      <div className="flex flex-wrap items-center gap-1">
                        <select value={selectedLayer.fontWeight || 700} onChange={(e) => handleUpdateSelected({ fontWeight: Number(e.target.value) })} className="rounded-md border border-white/10 bg-zinc-950 px-1.5 py-1 text-[10px] text-white">
                          {WEIGHT_OPTIONS.map((w) => (
                            <option key={w} value={w}>{w}</option>
                          ))}
                        </select>
                        <button type="button" onClick={() => handleUpdateSelected({ fontWeight: (selectedLayer.fontWeight || 700) >= 700 ? 400 : 700 })} className={`rounded border p-1 ${((selectedLayer.fontWeight || 700) >= 700) ? 'border-[#F1641E] bg-[#F1641E] text-white' : 'border-white/10 bg-zinc-950 text-zinc-300'}`}><Bold className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => handleUpdateSelected({ italic: !selectedLayer.italic })} className={`rounded border p-1 ${selectedLayer.italic ? 'border-[#F1641E] bg-[#F1641E] text-white' : 'border-white/10 bg-zinc-950 text-zinc-300'}`}><Italic className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => handleUpdateSelected({ underline: !selectedLayer.underline })} className={`rounded border p-1 ${selectedLayer.underline ? 'border-[#F1641E] bg-[#F1641E] text-white' : 'border-white/10 bg-zinc-950 text-zinc-300'}`}><Underline className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => handleUpdateSelected({ strikethrough: !selectedLayer.strikethrough })} className={`rounded border p-1 ${selectedLayer.strikethrough ? 'border-[#F1641E] bg-[#F1641E] text-white' : 'border-white/10 bg-zinc-950 text-zinc-300'}`}><Strikethrough className="h-3.5 w-3.5" /></button>
                        <div className="ml-auto flex gap-0.5">
                          {(['left', 'center', 'right'] as const).map((al) => (
                            <button key={al} type="button" onClick={() => handleUpdateSelected({ textAlign: al })} className={`rounded border p-1 ${selectedLayer.textAlign === al ? 'border-[#F1641E] bg-[#F1641E] text-white' : 'border-white/10 bg-zinc-950 text-zinc-300'}`}>
                              {al === 'left' ? <AlignLeft className="h-3.5 w-3.5" /> : al === 'center' ? <AlignCenter className="h-3.5 w-3.5" /> : <AlignRight className="h-3.5 w-3.5" />}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-1">
                        {(['none', 'uppercase', 'lowercase', 'capitalize'] as UnifiedTextTransform[]).map((tf) => (
                          <button key={tf} type="button" onClick={() => handleUpdateSelected({ textTransform: tf })} className={`rounded border py-1 text-[9.5px] font-semibold ${selectedLayer.textTransform === tf ? 'border-[#F1641E] bg-[#F1641E] text-white' : 'border-white/10 bg-zinc-950 text-zinc-300'}`}>
                            {tf === 'none' ? 'Aa' : tf === 'uppercase' ? 'AA' : tf === 'lowercase' ? 'aa' : 'Title'}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                        <div>
                          <label className="block text-zinc-400">{L.size}</label>
                          <input type="number" min={1} max={30} step={0.3} value={selectedLayer.fontSizePct ?? 5} onChange={(e) => handleUpdateSelected({ fontSizePct: Number(e.target.value) || 4 })} className="w-full rounded border border-white/10 bg-zinc-950 px-1.5 py-1 font-mono text-white" />
                        </div>
                        <div>
                          <label className="block text-zinc-400">{L.tracking}</label>
                          <input type="number" min={-0.1} max={0.8} step={0.02} value={selectedLayer.letterSpacing ?? 0} onChange={(e) => handleUpdateSelected({ letterSpacing: Number(e.target.value) || 0 })} className="w-full rounded border border-white/10 bg-zinc-950 px-1.5 py-1 font-mono text-white" />
                        </div>
                        <div>
                          <label className="block text-zinc-400">{L.lineHeight}</label>
                          <input type="number" min={0.75} max={2.5} step={0.05} value={selectedLayer.lineHeight ?? 1.15} onChange={(e) => handleUpdateSelected({ lineHeight: Number(e.target.value) || 1.15 })} className="w-full rounded border border-white/10 bg-zinc-950 px-1.5 py-1 font-mono text-white" />
                        </div>
                      </div>

                      {/* Text Outline / Stroke */}
                      <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2 text-[10px]">
                        <label className="flex items-center justify-between rounded border border-white/10 bg-zinc-950 px-2 py-1">
                          <span>{L.outline}</span>
                          <input type="color" value={selectedLayer.strokeColor} onChange={(e) => handleUpdateSelected({ strokeColor: e.target.value })} className="h-4 w-5 bg-transparent" />
                        </label>
                        <input type="number" min={0} max={14} step={0.5} value={selectedLayer.strokeWidth} onChange={(e) => handleUpdateSelected({ strokeWidth: Number(e.target.value) || 0 })} className="rounded border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-white" />
                      </div>

                      {/* Curved / Arc Text */}
                      <div className="border-t border-white/10 pt-2 space-y-1.5">
                        <label className="flex items-center justify-between text-[11px] font-semibold text-zinc-200">
                          <span>{L.arcText}</span>
                          <input type="checkbox" checked={Boolean(selectedLayer.arcEnabled)} onChange={(e) => handleUpdateSelected({ arcEnabled: e.target.checked })} className="accent-[#F1641E]" />
                        </label>
                        {selectedLayer.arcEnabled && (
                          <div>
                            <div className="flex justify-between text-[10px] text-zinc-400">
                              <span>{L.arcCurve}</span>
                              <span className="font-mono">{selectedLayer.arcCurve ?? 42}°</span>
                            </div>
                            <input type="range" min={-140} max={140} value={selectedLayer.arcCurve ?? 42} onChange={(e) => handleUpdateSelected({ arcCurve: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Full 191 Unified Font Picker */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {L.fontTitle}
                    </div>
                    <UnifiedFontPicker
                      value={selectedLayer?.fontFamily || 'Playfair Display'}
                      locale={locale}
                      compact
                      onChange={async (family) => {
                        if (selectedLayer?.type === 'text') {
                          handleUpdateSelected({ fontFamily: family });
                        } else {
                          if (stageMode === 'tool') await enterCanvasStage();
                          const layer = createTextOverlayLayer({ text: L.placeholderText, fontFamily: family, color: styleColor });
                          commitLayers((prev) => [...prev, layer]);
                          setSelectedIds([layer.id]);
                        }
                      }}
                    />
                  </div>

                  {/* Colors, Dominant Scan, Eyedropper, Shadow & Box */}
                  <div className="space-y-2.5 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        {L.boxColors}
                      </span>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => void handleScanDominantColors()} title={L.scanColors} className="inline-flex items-center gap-1 rounded border border-white/15 bg-zinc-950 px-2 py-0.5 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                          <ScanEye className="h-3 w-3 text-[#F1641E]" /><span>Scan</span>
                        </button>
                        <button type="button" onClick={() => void handleEyedropper()} className="inline-flex items-center gap-1 rounded border border-white/15 bg-zinc-950 px-2 py-0.5 text-[10px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                          <Pipette className="h-3 w-3 text-[#F1641E]" /><span>{L.eyedropper}</span>
                        </button>
                      </div>
                    </div>

                    {dominantColors.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {dominantColors.map((hex) => (
                          <button key={hex} type="button" onClick={() => { setStyleColor(hex); if (selectedIds.length > 0) handleUpdateSelected({ color: hex }); }} title={hex} className="h-6 w-6 rounded-md border border-white/25 hover:scale-110" style={{ backgroundColor: hex }} />
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                      <label className="flex items-center justify-between rounded border border-white/10 bg-zinc-950 px-2 py-1">
                        <span>Color</span>
                        <input type="color" value={selectedLayer?.color || styleColor} onChange={(e) => { setStyleColor(e.target.value); if (selectedIds.length > 0) handleUpdateSelected({ color: e.target.value }); }} className="h-5 w-6 bg-transparent" />
                      </label>
                      <label className="flex items-center justify-between rounded border border-white/10 bg-zinc-950 px-2 py-1">
                        <span>Box Fill</span>
                        <input type="color" value={selectedLayer?.bgColor || '#FFFFFF'} onChange={(e) => handleUpdateSelected({ bgColor: e.target.value, bgOpacity: selectedLayer?.bgOpacity || 0.9 })} className="h-5 w-6 bg-transparent" />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {customSwatches.map((hex) => (
                        <button key={hex} type="button" onClick={() => { setStyleColor(hex); if (selectedIds.length > 0) handleUpdateSelected({ color: hex }); }} title={hex} className="h-5 w-5 rounded border border-white/20" style={{ backgroundColor: hex }} />
                      ))}
                    </div>

                    {selectedLayer && (
                      <div className="space-y-2 border-t border-white/10 pt-2 text-[10px]">
                        <div>
                          <div className="flex justify-between text-zinc-400"><span>Box Opacity</span><span>{Math.round(selectedLayer.bgOpacity * 100)}%</span></div>
                          <input type="range" min={0} max={1} step={0.05} value={selectedLayer.bgOpacity} onChange={(e) => handleUpdateSelected({ bgOpacity: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <div><label className="block text-zinc-400">{L.border}</label><input type="number" min={0} max={24} value={selectedLayer.borderWidth} onChange={(e) => handleUpdateSelected({ borderWidth: Number(e.target.value) || 0 })} className="w-full rounded border border-white/10 bg-zinc-950 px-1.5 py-1 font-mono text-white" /></div>
                          <div><label className="block text-zinc-400">{L.radius}</label><input type="number" min={0} max={120} value={selectedLayer.borderRadius} onChange={(e) => handleUpdateSelected({ borderRadius: Number(e.target.value) || 0 })} className="w-full rounded border border-white/10 bg-zinc-950 px-1.5 py-1 font-mono text-white" /></div>
                          <div><label className="block text-zinc-400">B.Col</label><input type="color" value={selectedLayer.borderColor} onChange={(e) => handleUpdateSelected({ borderColor: e.target.value })} className="h-6 w-full rounded border border-white/10 bg-zinc-950" /></div>
                        </div>
                        <label className="flex items-center justify-between text-[11px] font-semibold text-zinc-200">
                          <span>{L.shadow}</span>
                          <input type="checkbox" checked={selectedLayer.shadow} onChange={(e) => handleUpdateSelected({ shadow: e.target.checked })} className="accent-[#F1641E]" />
                        </label>
                        {selectedLayer.shadow && (
                          <div className="grid grid-cols-3 gap-1.5">
                            <div><label className="block text-zinc-400">{L.shadowBlur}</label><input type="number" min={0} max={60} value={selectedLayer.shadowBlur} onChange={(e) => handleUpdateSelected({ shadowBlur: Number(e.target.value) || 0 })} className="w-full rounded border border-white/10 bg-zinc-950 px-1.5 py-1 font-mono text-white" /></div>
                            <div><label className="block text-zinc-400">Sh.X</label><input type="number" min={-40} max={40} value={selectedLayer.shadowX} onChange={(e) => handleUpdateSelected({ shadowX: Number(e.target.value) || 0 })} className="w-full rounded border border-white/10 bg-zinc-950 px-1.5 py-1 font-mono text-white" /></div>
                            <div><label className="block text-zinc-400">Sh.Y</label><input type="number" min={-40} max={40} value={selectedLayer.shadowY} onChange={(e) => handleUpdateSelected({ shadowY: Number(e.target.value) || 0 })} className="w-full rounded border border-white/10 bg-zinc-950 px-1.5 py-1 font-mono text-white" /></div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ============ ALIGN, TRANSFORM & GUIDES TAB ============ */}
              {activeTab === 'align' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.alignTitle}</div>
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
                        <button key={mode} type="button" disabled={selectedIds.length === 0} onClick={() => handleAlign(mode)} className="flex items-center justify-center rounded-lg border border-white/10 bg-zinc-950 py-2 text-zinc-200 hover:border-[#F1641E] disabled:opacity-35">
                          <Icon className="h-4 w-4" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.distributeTitle}</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" disabled={selectedIds.length < 3} onClick={() => handleDistribute('horizontal')} className="rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E] disabled:opacity-35">Distribute H</button>
                      <button type="button" disabled={selectedIds.length < 3} onClick={() => handleDistribute('vertical')} className="rounded-lg border border-white/10 bg-zinc-950 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E] disabled:opacity-35">Distribute V</button>
                    </div>
                    {selectedIds.length < 3 && <p className="text-[10px] text-zinc-500">{L.distributeHint}</p>}
                  </div>

                  {selectedLayer ? (
                    <div className="space-y-2.5 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.transformTitle}</div>
                      <div className="grid grid-cols-3 gap-1">
                        <button type="button" onClick={() => handleUpdateSelected({ flipX: !selectedLayer.flipX })} className={`inline-flex items-center justify-center gap-1 rounded border py-1.5 text-[10px] font-semibold ${selectedLayer.flipX ? 'border-[#F1641E] bg-[#F1641E] text-white' : 'border-white/10 bg-zinc-950 text-zinc-300'}`}>
                          <FlipHorizontal2 className="h-3.5 w-3.5" /><span>{L.flipH}</span>
                        </button>
                        <button type="button" onClick={() => handleUpdateSelected({ flipY: !selectedLayer.flipY })} className={`inline-flex items-center justify-center gap-1 rounded border py-1.5 text-[10px] font-semibold ${selectedLayer.flipY ? 'border-[#F1641E] bg-[#F1641E] text-white' : 'border-white/10 bg-zinc-950 text-zinc-300'}`}>
                          <FlipVertical2 className="h-3.5 w-3.5" /><span>{L.flipV}</span>
                        </button>
                        <button type="button" onClick={() => handleUpdateSelected({ x: 50, y: 50 })} className="inline-flex items-center justify-center gap-1 rounded border border-white/10 bg-zinc-950 py-1.5 text-[10px] font-semibold text-zinc-300 hover:border-[#F1641E]">
                          <Move className="h-3.5 w-3.5" /><span>{L.center}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                        {(['x', 'y', 'w', 'h'] as const).map((k) => (
                          <div key={k}>
                            <label className="block uppercase text-zinc-500">{k} %</label>
                            <input type="number" step={0.5} value={selectedLayer[k]} onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v)) handleUpdateSelected({ [k]: v }); }} className="w-full rounded border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-white" />
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1.5 text-[10px]">
                        <div>
                          <div className="flex justify-between text-zinc-400"><span>{L.rotation}</span><span className="font-mono">{selectedLayer.rotation}°</span></div>
                          <input type="range" min={-180} max={180} value={selectedLayer.rotation} onChange={(e) => handleUpdateSelected({ rotation: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="flex justify-between text-zinc-400"><span>{L.skewX}</span><span className="font-mono">{selectedLayer.skewX}°</span></div>
                            <input type="range" min={-35} max={35} value={selectedLayer.skewX} onChange={(e) => handleUpdateSelected({ skewX: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                          </div>
                          <div>
                            <div className="flex justify-between text-zinc-400"><span>{L.skewY}</span><span className="font-mono">{selectedLayer.skewY}°</span></div>
                            <input type="range" min={-35} max={35} value={selectedLayer.skewY} onChange={(e) => handleUpdateSelected({ skewY: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.nudgeTitle}</span>
                          <div className="flex gap-1">
                            {[0.25, 1, 3].map((st) => (
                              <button key={st} type="button" onClick={() => setNudgeStep(st)} className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] ${nudgeStep === st ? 'bg-[#F1641E] text-white' : 'bg-zinc-950 text-zinc-400'}`}>
                                {st}%
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          <button type="button" onClick={() => handleNudge(-nudgeStep, 0)} className="flex justify-center rounded border border-white/10 bg-zinc-950 py-1.5 hover:border-[#F1641E]"><ArrowLeft className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => handleNudge(0, -nudgeStep)} className="flex justify-center rounded border border-white/10 bg-zinc-950 py-1.5 hover:border-[#F1641E]"><ArrowUp className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => handleNudge(0, nudgeStep)} className="flex justify-center rounded border border-white/10 bg-zinc-950 py-1.5 hover:border-[#F1641E]"><ArrowDown className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => handleNudge(nudgeStep, 0)} className="flex justify-center rounded border border-white/10 bg-zinc-950 py-1.5 hover:border-[#F1641E]"><ArrowRight className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-white/15 bg-zinc-950/60 p-4 text-center text-[11px] text-zinc-500">
                      {L.selectLayerHint}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{L.guidesTitle}</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { key: 'snap', label: L.snap },
                          { key: 'grid', label: L.grid },
                          { key: 'thirds', label: L.thirds },
                          { key: 'centerGuides', label: L.centerGuides },
                          { key: 'rulers', label: L.rulers },
                          { key: 'safeArea', label: L.safeArea },
                          { key: 'bleed', label: L.bleed },
                          { key: 'cropMarks', label: L.cropMarks },
                        ] as const
                      ).map((item) => (
                        <button key={item.key} type="button" onClick={() => toggleGuide(item.key)} className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold ${guides[item.key] ? 'border-[#F1641E] bg-[#F1641E]/20 text-white' : 'border-white/10 bg-zinc-950 text-zinc-400'}`}>
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ============ SIZE & FULL EXPORT SUITE TAB ============ */}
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
                    onDownloadPng={(targetDims) => handleExport('png300', targetDims)}
                    onDownloadJpeg={(targetDims) => handleExport('jpg300', targetDims)}
                    exporting={exporting}
                    exportProgress={exportProgress}
                  />

                  <div className="space-y-1.5 rounded-xl border border-white/10 bg-zinc-900/60 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {L.exportsTitle}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" disabled={exporting} onClick={() => void handleExport('pdf')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-zinc-950 py-2 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E] disabled:opacity-50">
                        <FileText className="h-3.5 w-3.5 text-[#F1641E]" /><span>{L.exportPdf}</span>
                      </button>
                      <button type="button" disabled={exporting} onClick={() => void handleExport('svg')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-zinc-950 py-2 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E] disabled:opacity-50">
                        <FileCode2 className="h-3.5 w-3.5 text-[#F1641E]" /><span>{L.exportSvg}</span>
                      </button>
                      <button type="button" disabled={exporting} onClick={() => void handleExport('clipboard')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-zinc-950 py-2 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E] disabled:opacity-50">
                        <Clipboard className="h-3.5 w-3.5 text-[#F1641E]" /><span>{L.copyClipboard}</span>
                      </button>
                      <button type="button" onClick={() => window.print()} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-zinc-950 py-2 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E]">
                        <Printer className="h-3.5 w-3.5 text-[#F1641E]" /><span>{L.printPoster}</span>
                      </button>
                    </div>
                  </div>

                  {onUploadDirectToMockup && (
                    <button type="button" onClick={() => directUploadRef.current?.click()} className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 py-2 text-xs font-semibold text-zinc-200 hover:border-[#F1641E]">
                      <ImagePlus className="h-3.5 w-3.5" /><span>{L.uploadDirect}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Persistent Footer Bar */}
            <div className="space-y-2 border-t border-white/10 bg-zinc-950/90 p-3">
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={handleUndo} disabled={historyPast.length === 0} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-zinc-900 py-1.5 text-[11px] font-semibold text-zinc-200 disabled:opacity-35">
                  <Undo2 className="h-3.5 w-3.5" /><span>{L.undo}</span>
                </button>
                <button type="button" onClick={handleRedo} disabled={historyFuture.length === 0} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-zinc-900 py-1.5 text-[11px] font-semibold text-zinc-200 disabled:opacity-35">
                  <Redo2 className="h-3.5 w-3.5" /><span>{L.redo}</span>
                </button>
                <button type="button" onClick={() => void handleExport('png300', dims)} disabled={exporting} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-zinc-900 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-[#F1641E] disabled:opacity-50">
                  <Download className="h-3.5 w-3.5" /><span>{exporting ? (exportProgress !== null ? `${exportProgress}%` : '...') : '300 DPI'}</span>
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                {onSaveArtwork && (
                  <button type="button" disabled={savingDesign || capturingMockup} onClick={async () => { const u = await captureCompositedMockup(); if (u) onSaveArtwork(u); }} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-100 hover:border-[#F1641E] disabled:opacity-60">
                    <Save className="h-3.5 w-3.5" /><span>{savingDesign ? L.saving : L.save}</span>
                  </button>
                )}
                {onSendArtworkToMockup && (
                  <button type="button" disabled={capturingMockup} onClick={async () => { const u = await captureCompositedMockup(); if (u) onSendArtworkToMockup(u); }} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F1641E] px-3 py-2 text-xs font-bold text-white hover:bg-[#D95314] disabled:opacity-60">
                    <Camera className="h-3.5 w-3.5" /><span>{capturingMockup ? L.preparing : L.sendMockup}</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </aside>

      {/* ======================================================= */}
      {/* RIGHT FIXED LIVE CANVAS STAGE                           */}
      {/* ======================================================= */}
      <section className="flex min-w-0 flex-1 flex-col bg-[#0A0A0D]">
        {/* Stage Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#101014] px-3 py-2">
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => void handleSelectStageMode('tool')} className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${stageMode === 'tool' ? 'bg-[#F1641E] text-white' : 'border border-white/10 bg-zinc-950 text-zinc-300 hover:text-white'}`}>
              {c.stageModes.tool}
            </button>
            <button type="button" onClick={() => void handleSelectStageMode('canvas')} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${stageMode === 'canvas' ? 'bg-[#F1641E] text-white' : 'border border-white/10 bg-zinc-950 text-zinc-300 hover:text-white'}`}>
              <Layers className="h-3.5 w-3.5" />
              <span>{c.stageModes.canvas}</span>
              {layers.length > 0 && <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px]">{layers.length}</span>}
            </button>
            <button type="button" onClick={() => void handleForceRefresh()} disabled={syncing} className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:border-[#F1641E] disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? c.stageModes.refreshing : c.stageModes.refresh}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {stageMode === 'canvas' && (
              <>
                <button type="button" onClick={() => toggleGuide('grid')} title={L.grid} className={`rounded-lg border p-1.5 ${guides.grid ? 'border-[#F1641E] bg-[#F1641E]/20 text-white' : 'border-white/10 bg-zinc-950 text-zinc-400'}`}>
                  <Grid className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => toggleGuide('rulers')} title={L.rulers} className={`rounded-lg border p-1.5 ${guides.rulers ? 'border-[#F1641E] bg-[#F1641E]/20 text-white' : 'border-white/10 bg-zinc-950 text-zinc-400'}`}>
                  <Ruler className="h-3.5 w-3.5" />
                </button>
                <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-950 px-1.5 py-1">
                  <button type="button" onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))} className="p-0.5 text-zinc-400 hover:text-white"><ZoomOut className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => setZoom(1)} className="w-10 text-center font-mono text-[10px] tabular-nums text-zinc-200">{Math.round(zoom * 100)}%</button>
                  <button type="button" onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))} className="p-0.5 text-zinc-400 hover:text-white"><ZoomIn className="h-3.5 w-3.5" /></button>
                </div>
              </>
            )}
            <span className="hidden rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 font-mono text-[10px] tabular-nums text-zinc-400 sm:inline-block">
              {dims.widthIn}&quot; × {dims.heightIn}&quot; · 300 DPI
            </span>
          </div>
        </div>

        {statusNote && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs text-amber-200">
            {statusNote}
          </div>
        )}

        {/* Stage Body — Clean visibility toggle */}
        <div ref={stageViewportRef} className="relative flex-1 overflow-auto">
          <div
            ref={nativeWrapperRef}
            className={stageMode === 'tool' ? 'min-h-[680px] w-full' : 'hidden'}
          >
            <NativeToolRunner slug={activeSlug} locale={locale} />
          </div>

          {stageMode === 'canvas' && (
            <div className="flex min-h-[680px] w-full items-center justify-center p-8">
              {!baseSnapshotUrl && !hasCustomCompositing ? (
                <div className="max-w-md space-y-3 rounded-2xl border border-dashed border-white/15 bg-zinc-950/80 p-8 text-center">
                  <Layers className="mx-auto h-8 w-8 text-[#F1641E]" />
                  <h3 className="font-display text-sm font-bold text-white">{L.noSnapshotTitle}</h3>
                  <p className="text-xs leading-relaxed text-zinc-400">{L.noSnapshotDesc}</p>
                  <button type="button" onClick={() => void handleForceRefresh()} className="inline-flex items-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white hover:bg-[#D95314]">
                    <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    <span>{L.captureNow}</span>
                  </button>
                </div>
              ) : (
                <div
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  className="relative transition-transform duration-150"
                >
                  {/* Rulers */}
                  {guides.rulers && (
                    <>
                      <div className="pointer-events-none absolute -top-5 right-0 left-0 flex justify-between font-mono text-[9px] text-zinc-500">
                        {[0, 25, 50, 75, 100].map((p) => (
                          <span key={p}>{((dims.widthIn * p) / 100).toFixed(0)}&quot;</span>
                        ))}
                      </div>
                      <div className="pointer-events-none absolute top-0 bottom-0 -left-7 flex flex-col justify-between font-mono text-[9px] text-zinc-500">
                        {[0, 25, 50, 75, 100].map((p) => (
                          <span key={p}>{((dims.heightIn * p) / 100).toFixed(0)}&quot;</span>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Frame Mockup Container */}
                  <div className={`relative transition-all ${FRAME_CLASSES[frameMode]}`}>
                    <div
                      ref={canvasStageRef}
                      onPointerDown={() => setSelectedIds([])}
                      style={{
                        width: `${previewBox.w}px`,
                        height: `${previewBox.h}px`,
                        ...stageBgStyle,
                      }}
                      className="relative overflow-hidden select-none"
                    >
                      {/* Optional Background Image */}
                      {background.imageUrl && (
                        <img
                          src={background.imageUrl}
                          alt="Background"
                          draggable={false}
                          style={{
                            opacity: background.imageOpacity,
                            filter: background.imageBlur > 0 ? `blur(${background.imageBlur}px)` : undefined,
                            objectFit: background.imageFit,
                            transform: `scale(${background.imageZoom}) translate(${background.imagePanX}%, ${background.imagePanY}%)`,
                          }}
                          className="pointer-events-none absolute inset-0 h-full w-full"
                        />
                      )}

                      {/* Overlay Wash */}
                      {background.overlayOpacity > 0 && (
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{ backgroundColor: background.overlayColor, opacity: background.overlayOpacity }}
                        />
                      )}

                      {/* Mat / Passepartout + Base Poster Artwork */}
                      <div
                        className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        style={
                          background.matWidthPct > 0
                            ? {
                                padding: `${(background.matWidthPct / 100) * previewBox.w}px`,
                                backgroundColor: background.matColor,
                              }
                            : undefined
                        }
                      >
                        {baseSnapshotUrl ? (
                          <img
                            src={baseSnapshotUrl}
                            alt={activeTitle}
                            draggable={false}
                            style={{
                              opacity: background.posterOpacity,
                              objectFit: background.posterFit,
                              filter: buildPosterCssFilter(adjustments),
                            }}
                            className={`h-full w-full ${background.matWidthPct > 0 ? 'shadow-inner ring-1 ring-black/15' : ''}`}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                            {activeTitle}
                          </div>
                        )}
                      </div>

                      {/* Procedural Paper Texture Previews */}
                      {adjustments.texture === 'cream' && <div className="pointer-events-none absolute inset-0 bg-[#EBDEC2]/25 mix-blend-multiply" />}
                      {adjustments.texture === 'newsprint' && <div className="pointer-events-none absolute inset-0 bg-[#DACEB4]/35 mix-blend-multiply" />}
                      {adjustments.texture === 'matte' && <div className="pointer-events-none absolute inset-0 bg-[#F4F0E8]/15" />}
                      {adjustments.texture === 'blueprint' && (
                        <div
                          className="pointer-events-none absolute inset-0 bg-[#0F2A4A]/30 mix-blend-multiply"
                          style={{
                            backgroundImage:
                              'linear-gradient(to right, rgba(180,220,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(180,220,255,0.22) 1px, transparent 1px)',
                            backgroundSize: '20px 20px',
                          }}
                        />
                      )}
                      {adjustments.texture === 'canvas' && (
                        <div
                          className="pointer-events-none absolute inset-0 opacity-40"
                          style={{
                            backgroundImage:
                              'repeating-linear-gradient(0deg, rgba(120,110,95,0.12) 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, rgba(120,110,95,0.12) 0 1px, transparent 1px 4px)',
                          }}
                        />
                      )}
                      {adjustments.texture === 'dots' && (
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            backgroundImage: 'radial-gradient(rgba(20,20,22,0.16) 1px, transparent 1px)',
                            backgroundSize: '10px 10px',
                          }}
                        />
                      )}

                      {/* Film Grain SVG Overlay */}
                      {adjustments.grain > 0 && (
                        <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity: (adjustments.grain / 100) * 0.42 }}>
                          <filter id="podsy-grain-fx">
                            <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" stitchTiles="stitch" />
                          </filter>
                          <rect width="100%" height="100%" filter="url(#podsy-grain-fx)" />
                        </svg>
                      )}

                      {/* Vintage Scratches Overlay */}
                      {adjustments.scratches > 0 && (
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            opacity: (adjustments.scratches / 100) * 0.35,
                            backgroundImage:
                              'repeating-linear-gradient(88deg, transparent 0 42px, rgba(255,248,235,0.65) 42px 43px, transparent 43px 137px)',
                          }}
                        />
                      )}

                      {/* Vignette Overlay */}
                      {adjustments.vignette > 0 && (
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background: `radial-gradient(circle, rgba(0,0,0,0) 42%, rgba(0,0,0,${(adjustments.vignette / 100) * 0.78}) 100%)`,
                          }}
                        />
                      )}

                      {/* Guides */}
                      {guides.grid && (
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            backgroundImage:
                              'linear-gradient(to right, rgba(241,100,30,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(241,100,30,0.2) 1px, transparent 1px)',
                            backgroundSize: '10% 10%',
                          }}
                        />
                      )}
                      {guides.thirds && (
                        <div className="pointer-events-none absolute inset-0">
                          <div className="absolute top-0 bottom-0 left-1/3 w-px bg-sky-400/55" />
                          <div className="absolute top-0 bottom-0 left-2/3 w-px bg-sky-400/55" />
                          <div className="absolute top-1/3 right-0 left-0 h-px bg-sky-400/55" />
                          <div className="absolute top-2/3 right-0 left-0 h-px bg-sky-400/55" />
                        </div>
                      )}
                      {guides.bleed && <div className="pointer-events-none absolute inset-[2%] border border-dashed border-red-500/75" />}
                      {guides.safeArea && <div className="pointer-events-none absolute inset-[6%] border border-dashed border-emerald-500/80" />}
                      {guides.cropMarks && (
                        <div className="pointer-events-none absolute inset-0">
                          <span className="absolute top-2 left-2 h-4 w-4 border-t-2 border-l-2 border-black/75" />
                          <span className="absolute top-2 right-2 h-4 w-4 border-t-2 border-r-2 border-black/75" />
                          <span className="absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2 border-black/75" />
                          <span className="absolute right-2 bottom-2 h-4 w-4 border-r-2 border-b-2 border-black/75" />
                        </div>
                      )}
                      {guides.centerGuides && snapGuideX !== null && (
                        <div style={{ left: `${snapGuideX}%` }} className="pointer-events-none absolute top-0 bottom-0 z-30 w-px bg-amber-400" />
                      )}
                      {guides.centerGuides && snapGuideY !== null && (
                        <div style={{ top: `${snapGuideY}%` }} className="pointer-events-none absolute right-0 left-0 z-30 h-px bg-amber-400" />
                      )}

                      {/* Interactive Overlay Layers */}
                      {layers.map((layer) => {
                        if (!layer.visible) return null;
                        const selected = selectedIds.includes(layer.id);
                        const fontSizePx = ((layer.fontSizePct || 4) / 100) * previewBox.w;
                        const padPx = ((layer.paddingPct ?? 1.2) / 100) * previewBox.w;
                        const blendCss = layer.blendMode === 'source-over' ? 'normal' : layer.blendMode;
                        const transformedText = applyTextTransformValue(layer.text || '', layer.textTransform);
                        const pathId = `arc-${layer.id}`;
                        const curveOffset = Math.max(-70, Math.min(70, (layer.arcCurve ?? 42) * 0.55));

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
                              transform: `translate(-50%, -50%) rotate(${layer.rotation}deg) skew(${layer.skewX}deg, ${layer.skewY}deg) scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`,
                              filter: layer.shadow
                                ? `drop-shadow(${layer.shadowX * 0.5}px ${layer.shadowY * 0.5}px ${Math.max(2, layer.shadowBlur * 0.5)}px ${layer.shadowColor})`
                                : undefined,
                            }}
                            className={`absolute flex items-center justify-center ${
                              layer.locked ? 'cursor-not-allowed' : 'cursor-move'
                            } ${selected ? 'z-20 ring-1 ring-[#F1641E]' : 'z-10'}`}
                          >
                            {layer.type === 'text' && layer.arcEnabled && (
                              <svg viewBox="0 0 360 120" className="h-full w-full overflow-visible">
                                <defs>
                                  <path id={pathId} d={`M 20 ${78 - curveOffset * 0.25} Q 180 ${78 - curveOffset * 1.45} 340 ${78 - curveOffset * 0.25}`} fill="none" />
                                </defs>
                                <text
                                  fill={layer.color}
                                  stroke={layer.strokeWidth > 0 ? layer.strokeColor : 'none'}
                                  strokeWidth={layer.strokeWidth * 0.7}
                                  paintOrder="stroke"
                                  style={{
                                    fontFamily: getUnifiedFontCssStack(layer.fontFamily || 'Playfair Display'),
                                    fontWeight: layer.fontWeight || 700,
                                    fontStyle: layer.italic ? 'italic' : 'normal',
                                    fontSize: `${Math.max(12, fontSizePx * 1.35)}px`,
                                    letterSpacing: `${layer.letterSpacing || 0}em`,
                                  }}
                                >
                                  <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
                                    {transformedText}
                                  </textPath>
                                </text>
                              </svg>
                            )}

                            {layer.type === 'text' && !layer.arcEnabled && (
                              <div
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  padding: `${padPx}px`,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent:
                                    layer.textAlign === 'left' ? 'flex-start' : layer.textAlign === 'right' ? 'flex-end' : 'center',
                                  backgroundColor:
                                    layer.bgOpacity > 0
                                      ? `${layer.bgColor}${Math.round(layer.bgOpacity * 255).toString(16).padStart(2, '0')}`
                                      : 'transparent',
                                  border: layer.borderWidth > 0 ? `${layer.borderWidth}px solid ${layer.borderColor}` : 'none',
                                  borderRadius: `${layer.borderRadius}px`,
                                  fontFamily: getUnifiedFontCssStack(layer.fontFamily || 'Playfair Display'),
                                  fontWeight: layer.fontWeight || 700,
                                  fontStyle: layer.italic ? 'italic' : 'normal',
                                  textDecoration:
                                    [layer.underline ? 'underline' : '', layer.strikethrough ? 'line-through' : '']
                                      .filter(Boolean)
                                      .join(' ') || 'none',
                                  fontSize: `${fontSizePx}px`,
                                  letterSpacing: `${layer.letterSpacing || 0}em`,
                                  lineHeight: layer.lineHeight || 1.15,
                                  textAlign: layer.textAlign || 'center',
                                  color: layer.color,
                                  WebkitTextStroke:
                                    layer.strokeWidth > 0
                                      ? `${Math.max(0.5, layer.strokeWidth * 0.4)}px ${layer.strokeColor}`
                                      : undefined,
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-word',
                                  overflow: 'hidden',
                                }}
                              >
                                {transformedText}
                              </div>
                            )}

                            {layer.type === 'qr' && layer.qrDataUrl && (
                              <div
                                className="flex h-full w-full items-center justify-center p-1"
                                style={{
                                  backgroundColor: layer.bgOpacity > 0 ? layer.bgColor : 'transparent',
                                  borderRadius: `${layer.borderRadius}px`,
                                }}
                              >
                                <img src={layer.qrDataUrl} alt={layer.name} draggable={false} className="h-full w-full object-contain" />
                              </div>
                            )}

                            {layer.type === 'image' && layer.imageUrl && (
                              <img
                                src={layer.imageUrl}
                                alt={layer.name}
                                draggable={false}
                                style={{
                                  borderRadius: `${layer.borderRadius}px`,
                                  border: layer.borderWidth > 0 ? `${layer.borderWidth}px solid ${layer.borderColor}` : 'none',
                                  objectFit: layer.objectFit || 'contain',
                                }}
                                className="pointer-events-none h-full w-full"
                              />
                            )}

                            {layer.type === 'shape' && <UnifiedShapeSvg layer={layer} />}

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
                                  title={L.rotation}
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
