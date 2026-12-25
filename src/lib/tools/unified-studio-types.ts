export type UnifiedStudioTab =
  | 'tool'
  | 'fx'
  | 'layers'
  | 'add'
  | 'type'
  | 'align'
  | 'size';

export type UnifiedStageMode = 'tool' | 'canvas';

export type UnifiedLayerType = 'text' | 'image' | 'shape' | 'qr';

export type UnifiedShapeKind =
  | 'rect'
  | 'rounded-rect'
  | 'pill'
  | 'circle'
  | 'triangle'
  | 'diamond'
  | 'hexagon'
  | 'line'
  | 'double-line'
  | 'dashed-line'
  | 'frame-border'
  | 'double-frame'
  | 'corner-ornament'
  | 'star'
  | 'sparkle'
  | 'heart'
  | 'badge'
  | 'wax-seal'
  | 'stamp-oval'
  | 'ribbon'
  | 'vinyl-mark'
  | 'cassette-reel'
  | 'film-strip'
  | 'barcode';

export type UnifiedBlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'soft-light'
  | 'hard-light'
  | 'difference';

export type UnifiedFrameMode =
  | 'flat'
  | 'matte-black'
  | 'natural-oak'
  | 'gallery-white'
  | 'walnut'
  | 'brushed-gold';

export type UnifiedPaperTexture =
  | 'none'
  | 'matte'
  | 'cream'
  | 'newsprint'
  | 'blueprint'
  | 'canvas'
  | 'dots';

export type UnifiedBgFillType = 'poster' | 'solid' | 'linear' | 'radial';

export type UnifiedTextTransform = 'none' | 'uppercase' | 'lowercase' | 'capitalize';

export interface UnifiedPosterAdjustments {
  brightness: number; // 50..180
  contrast: number; // 50..180
  saturation: number; // 0..200
  hue: number; // -180..180
  blur: number; // 0..12
  sepia: number; // 0..100
  grayscale: number; // 0..100
  invert: number; // 0..100
  vignette: number; // 0..100
  grain: number; // 0..100
  scratches: number; // 0..100
  texture: UnifiedPaperTexture;
}

export const DEFAULT_POSTER_ADJUSTMENTS: UnifiedPosterAdjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  hue: 0,
  blur: 0,
  sepia: 0,
  grayscale: 0,
  invert: 0,
  vignette: 0,
  grain: 0,
  scratches: 0,
  texture: 'none',
};

export interface UnifiedBackgroundSettings {
  fillType: UnifiedBgFillType;
  solidColor: string;
  gradientColorA: string;
  gradientColorB: string;
  gradientAngle: number;
  imageUrl: string | null;
  imageFit: 'cover' | 'contain';
  imageZoom: number; // 1..2.5
  imagePanX: number; // -50..50
  imagePanY: number; // -50..50
  imageOpacity: number; // 0..1
  imageBlur: number; // 0..16
  overlayColor: string;
  overlayOpacity: number; // 0..0.9
  matWidthPct: number; // 0..16
  matColor: string;
  posterOpacity: number; // 0..1
  posterFit: 'contain' | 'cover';
}

export const DEFAULT_BACKGROUND_SETTINGS: UnifiedBackgroundSettings = {
  fillType: 'poster',
  solidColor: '#F5F2EB',
  gradientColorA: '#1F2937',
  gradientColorB: '#F1641E',
  gradientAngle: 135,
  imageUrl: null,
  imageFit: 'cover',
  imageZoom: 1,
  imagePanX: 0,
  imagePanY: 0,
  imageOpacity: 0.45,
  imageBlur: 0,
  overlayColor: '#000000',
  overlayOpacity: 0,
  matWidthPct: 0,
  matColor: '#F8F6F1',
  posterOpacity: 1,
  posterFit: 'contain',
};

export interface UnifiedOverlayLayer {
  id: string;
  name: string;
  type: UnifiedLayerType;
  x: number; // Center X % (0..100)
  y: number; // Center Y % (0..100)
  w: number; // Width % (1..100)
  h: number; // Height % (0.5..100)
  rotation: number;
  skewX: number;
  skewY: number;
  opacity: number;
  blendMode: UnifiedBlendMode;
  visible: boolean;
  locked: boolean;
  flipX: boolean;
  flipY: boolean;
  groupId: string | null;

  // Appearance
  color: string;
  bgColor: string;
  bgOpacity: number;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  strokeColor: string;
  strokeWidth: number;
  shadow: boolean;
  shadowBlur: number;
  shadowX: number;
  shadowY: number;
  shadowColor: string;

  // Text properties
  text?: string;
  fontFamily?: string;
  fontWeight?: number;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  textTransform?: UnifiedTextTransform;
  fontSizePct?: number;
  letterSpacing?: number;
  lineHeight?: number;
  textAlign?: 'left' | 'center' | 'right';
  paddingPct?: number;
  arcEnabled?: boolean;
  arcCurve?: number; // -120..120 degrees

  // Image properties
  imageUrl?: string;
  objectFit?: 'contain' | 'cover';

  // Shape / sticker / barcode properties
  shapeKind?: UnifiedShapeKind;
  caption?: string;

  // QR properties
  qrValue?: string;
  qrDataUrl?: string;
}

export interface UnifiedGuideSettings {
  grid: boolean;
  thirds: boolean;
  centerGuides: boolean;
  rulers: boolean;
  safeArea: boolean;
  bleed: boolean;
  cropMarks: boolean;
  snap: boolean;
}

export const DEFAULT_GUIDE_SETTINGS: UnifiedGuideSettings = {
  grid: false,
  thirds: false,
  centerGuides: true,
  rulers: false,
  safeArea: false,
  bleed: false,
  cropMarks: false,
  snap: true,
};

export interface UnifiedColorPalette {
  id: string;
  name: string;
  bg: string;
  mat: string;
  ink: string;
  accent: string;
  swatches: string[];
}

export const UNIFIED_COLOR_PALETTES: UnifiedColorPalette[] = [
  { id: 'gallery', name: 'Gallery', bg: '#FFFFFF', mat: '#F8F6F1', ink: '#111111', accent: '#52525B', swatches: ['#111111', '#3F3F46', '#A1A1AA', '#F5F2EB', '#FFFFFF'] },
  { id: 'terracotta', name: 'Terracotta', bg: '#FBF5EC', mat: '#F4EAE0', ink: '#1E1B18', accent: '#C2410C', swatches: ['#1E1B18', '#9A3412', '#F1641E', '#EAB308', '#FBF5EC'] },
  { id: 'cinema', name: 'Cinema', bg: '#0B0D10', mat: '#15181E', ink: '#F1FAEE', accent: '#E63946', swatches: ['#0B0D10', '#1D3557', '#457B9D', '#E63946', '#F1FAEE'] },
  { id: 'botanical', name: 'Botanical', bg: '#F4F1EA', mat: '#EAE5DA', ink: '#1B2A1F', accent: '#2D5A3D', swatches: ['#1B2A1F', '#2D5A3D', '#6B8F71', '#D4A373', '#F4F1EA'] },
  { id: 'noir-gold', name: 'Noir Gold', bg: '#0A0A0C', mat: '#141418', ink: '#F8F5EE', accent: '#D4AF37', swatches: ['#0A0A0C', '#1C1C22', '#737373', '#D4AF37', '#F8F5EE'] },
  { id: 'newsprint', name: 'Newsprint', bg: '#EDE4D3', mat: '#E2D6BE', ink: '#1F1B16', accent: '#7C2D12', swatches: ['#1F1B16', '#4A3F35', '#7C2D12', '#C2B39A', '#EDE4D3'] },
  { id: 'blueprint', name: 'Blueprint', bg: '#0F2A4A', mat: '#13345B', ink: '#E6F1FF', accent: '#7CC4FA', swatches: ['#0F2A4A', '#1B4965', '#62B6CB', '#BEE9E8', '#FFFFFF'] },
  { id: 'pastel', name: 'Editorial Pastel', bg: '#FAF7F2', mat: '#F3ECE4', ink: '#2F2E41', accent: '#D98A82', swatches: ['#2F2E41', '#D98A82', '#9DB2BF', '#E8D5C4', '#FAF7F2'] },
  { id: 'sage', name: 'Archival Sage', bg: '#E8EDE4', mat: '#DCE4D6', ink: '#233127', accent: '#5D7A63', swatches: ['#233127', '#425E49', '#739178', '#BCCAB8', '#E8EDE4'] },
  { id: 'electric', name: 'Electric Pop', bg: '#111118', mat: '#191926', ink: '#F8FAFC', accent: '#FF3B7F', swatches: ['#111118', '#FF3B7F', '#38BDF8', '#FACC15', '#F8FAFC'] },
];

export const UNIFIED_FILTER_PRESETS: Array<{
  id: string;
  label: string;
  patch: Partial<UnifiedPosterAdjustments>;
}> = [
  { id: 'original', label: 'Original', patch: { ...DEFAULT_POSTER_ADJUSTMENTS } },
  { id: 'bw', label: 'B&W', patch: { grayscale: 100, contrast: 112, sepia: 0, hue: 0, invert: 0 } },
  { id: 'noir', label: 'Noir', patch: { grayscale: 100, contrast: 138, brightness: 95, vignette: 48, grain: 22 } },
  { id: 'sepia', label: 'Sepia', patch: { sepia: 76, contrast: 106, grayscale: 0, saturation: 92 } },
  { id: 'warm', label: 'Warm', patch: { sepia: 22, saturation: 118, brightness: 104, hue: -4 } },
  { id: 'cool', label: 'Cool', patch: { hue: 14, saturation: 90, contrast: 106, sepia: 0 } },
  { id: 'vintage', label: 'Vintage', patch: { sepia: 32, contrast: 92, saturation: 82, grain: 26, vignette: 24 } },
  { id: 'fade', label: 'Fade', patch: { contrast: 84, brightness: 108, saturation: 72 } },
  { id: 'crisp', label: 'Crisp', patch: { contrast: 126, saturation: 114, brightness: 102 } },
  { id: 'invert', label: 'Invert', patch: { invert: 100 } },
];

export const UNIFIED_PAPER_TEXTURES: Array<{ id: UnifiedPaperTexture; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'matte', label: 'Matte' },
  { id: 'cream', label: 'Cream' },
  { id: 'newsprint', label: 'Newsprint' },
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'canvas', label: 'Canvas' },
  { id: 'dots', label: 'Halftone' },
];

export const UNIFIED_BLEND_MODES: Array<{ value: UnifiedBlendMode; label: string }> = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'soft-light', label: 'Soft Light' },
  { value: 'hard-light', label: 'Hard Light' },
  { value: 'difference', label: 'Difference' },
];

export function buildPosterCssFilter(adj: UnifiedPosterAdjustments): string {
  const parts: string[] = [];
  if (adj.brightness !== 100) parts.push(`brightness(${adj.brightness}%)`);
  if (adj.contrast !== 100) parts.push(`contrast(${adj.contrast}%)`);
  if (adj.saturation !== 100) parts.push(`saturate(${adj.saturation}%)`);
  if (adj.hue !== 0) parts.push(`hue-rotate(${adj.hue}deg)`);
  if (adj.blur > 0) parts.push(`blur(${adj.blur}px)`);
  if (adj.sepia > 0) parts.push(`sepia(${adj.sepia}%)`);
  if (adj.grayscale > 0) parts.push(`grayscale(${adj.grayscale}%)`);
  if (adj.invert > 0) parts.push(`invert(${adj.invert}%)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function applyTextTransformValue(
  text: string,
  transform?: UnifiedTextTransform
): string {
  if (!text) return '';
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'lowercase') return text.toLowerCase();
  if (transform === 'capitalize') {
    return text.replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return text;
}

export function createOverlayLayerId(prefix = 'layer'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createTextOverlayLayer(
  overrides: Partial<UnifiedOverlayLayer> = {}
): UnifiedOverlayLayer {
  return {
    id: createOverlayLayerId('txt'),
    name: overrides.name || 'Text Layer',
    type: 'text',
    x: 50,
    y: 50,
    w: 62,
    h: 11,
    rotation: 0,
    skewX: 0,
    skewY: 0,
    opacity: 1,
    blendMode: 'source-over',
    visible: true,
    locked: false,
    flipX: false,
    flipY: false,
    groupId: null,
    color: '#111111',
    bgColor: '#FFFFFF',
    bgOpacity: 0,
    borderColor: '#111111',
    borderWidth: 0,
    borderRadius: 0,
    strokeColor: '#FFFFFF',
    strokeWidth: 0,
    shadow: false,
    shadowBlur: 12,
    shadowX: 0,
    shadowY: 4,
    shadowColor: 'rgba(0,0,0,0.38)',
    text: 'YOUR TITLE HERE',
    fontFamily: 'Playfair Display',
    fontWeight: 700,
    italic: false,
    underline: false,
    strikethrough: false,
    textTransform: 'uppercase',
    fontSizePct: 5.2,
    letterSpacing: 0.06,
    lineHeight: 1.15,
    textAlign: 'center',
    paddingPct: 1.2,
    arcEnabled: false,
    arcCurve: 42,
    ...overrides,
  };
}

export function createShapeOverlayLayer(
  shapeKind: UnifiedShapeKind,
  overrides: Partial<UnifiedOverlayLayer> = {}
): UnifiedOverlayLayer {
  const isLine =
    shapeKind === 'line' ||
    shapeKind === 'double-line' ||
    shapeKind === 'dashed-line';
  const isBorder = shapeKind === 'frame-border' || shapeKind === 'double-frame';
  const isBarcode = shapeKind === 'barcode';
  const isFilm = shapeKind === 'film-strip';
  const isRibbon = shapeKind === 'ribbon';
  const isSquare =
    shapeKind === 'circle' ||
    shapeKind === 'triangle' ||
    shapeKind === 'diamond' ||
    shapeKind === 'hexagon' ||
    shapeKind === 'star' ||
    shapeKind === 'sparkle' ||
    shapeKind === 'heart' ||
    shapeKind === 'badge' ||
    shapeKind === 'wax-seal' ||
    shapeKind === 'corner-ornament' ||
    shapeKind === 'vinyl-mark';

  return {
    id: createOverlayLayerId('shp'),
    name:
      overrides.name ||
      shapeKind.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
    type: 'shape',
    x: 50,
    y: 50,
    w: isBorder
      ? 90
      : isLine || isFilm
        ? 68
        : isRibbon
          ? 52
          : isBarcode
            ? 34
            : isSquare
              ? 18
              : 32,
    h: isBorder
      ? 92
      : isLine
        ? 2.2
        : isFilm
          ? 9
          : isRibbon
            ? 9
            : isBarcode
              ? 12
              : isSquare
                ? 14
                : 11,
    rotation: 0,
    skewX: 0,
    skewY: 0,
    opacity: 1,
    blendMode: 'source-over',
    visible: true,
    locked: false,
    flipX: false,
    flipY: false,
    groupId: null,
    color: '#111111',
    bgColor: '#111111',
    bgOpacity: isBorder || isLine ? 0 : 1,
    borderColor: '#111111',
    borderWidth: isBorder ? 3 : 0,
    borderRadius: shapeKind === 'rounded-rect' ? 12 : shapeKind === 'pill' ? 999 : 0,
    strokeColor: '#FFFFFF',
    strokeWidth: 0,
    shadow: false,
    shadowBlur: 10,
    shadowX: 0,
    shadowY: 4,
    shadowColor: 'rgba(0,0,0,0.35)',
    shapeKind,
    caption: isBarcode ? '0 24981 30042 7' : shapeKind === 'stamp-oval' ? 'ARCHIVE EDITION' : undefined,
    ...overrides,
  };
}

export function createQrOverlayLayer(
  qrValue: string,
  qrDataUrl: string,
  overrides: Partial<UnifiedOverlayLayer> = {}
): UnifiedOverlayLayer {
  return {
    id: createOverlayLayerId('qr'),
    name: overrides.name || 'QR Code',
    type: 'qr',
    x: 84,
    y: 86,
    w: 16,
    h: 12,
    rotation: 0,
    skewX: 0,
    skewY: 0,
    opacity: 1,
    blendMode: 'source-over',
    visible: true,
    locked: false,
    flipX: false,
    flipY: false,
    groupId: null,
    color: '#111111',
    bgColor: '#FFFFFF',
    bgOpacity: 1,
    borderColor: '#111111',
    borderWidth: 0,
    borderRadius: 6,
    strokeColor: '#111111',
    strokeWidth: 0,
    shadow: false,
    shadowBlur: 10,
    shadowX: 0,
    shadowY: 4,
    shadowColor: 'rgba(0,0,0,0.3)',
    qrValue,
    qrDataUrl,
    ...overrides,
  };
}

export function createImageOverlayLayer(
  imageUrl: string,
  name = 'Image Layer',
  aspect = 1
): UnifiedOverlayLayer {
  const safeAspect = Number.isFinite(aspect) && aspect > 0.1 ? aspect : 1;
  const w = safeAspect >= 1 ? 32 : Math.max(12, 32 * safeAspect);
  const h = Math.max(8, Math.min(45, w / safeAspect));
  return {
    id: createOverlayLayerId('img'),
    name,
    type: 'image',
    x: 50,
    y: 50,
    w: Number(w.toFixed(2)),
    h: Number(h.toFixed(2)),
    rotation: 0,
    skewX: 0,
    skewY: 0,
    opacity: 1,
    blendMode: 'source-over',
    visible: true,
    locked: false,
    flipX: false,
    flipY: false,
    groupId: null,
    color: '#111111',
    bgColor: '#FFFFFF',
    bgOpacity: 0,
    borderColor: '#FFFFFF',
    borderWidth: 0,
    borderRadius: 0,
    strokeColor: '#FFFFFF',
    strokeWidth: 0,
    shadow: false,
    shadowBlur: 14,
    shadowX: 0,
    shadowY: 4,
    shadowColor: 'rgba(0,0,0,0.35)',
    imageUrl,
    objectFit: 'contain',
  };
}

export type AlignMode = 'left' | 'center-x' | 'right' | 'top' | 'center-y' | 'bottom';

export function alignOverlayLayers(
  layers: UnifiedOverlayLayer[],
  selectedIds: string[],
  mode: AlignMode
): UnifiedOverlayLayer[] {
  const targetIds = new Set(selectedIds);
  return layers.map((layer) => {
    if (!targetIds.has(layer.id) || layer.locked) return layer;
    const hw = layer.w / 2;
    const hh = layer.h / 2;
    if (mode === 'left') return { ...layer, x: hw + 4 };
    if (mode === 'center-x') return { ...layer, x: 50 };
    if (mode === 'right') return { ...layer, x: 100 - hw - 4 };
    if (mode === 'top') return { ...layer, y: hh + 4 };
    if (mode === 'center-y') return { ...layer, y: 50 };
    return { ...layer, y: 100 - hh - 4 };
  });
}

export function distributeOverlayLayers(
  layers: UnifiedOverlayLayer[],
  selectedIds: string[],
  axis: 'horizontal' | 'vertical'
): UnifiedOverlayLayer[] {
  const targets = layers.filter((l) => selectedIds.includes(l.id) && !l.locked);
  if (targets.length < 3) return layers;

  const sorted = [...targets].sort((a, b) => (axis === 'horizontal' ? a.x - b.x : a.y - b.y));
  const minVal = axis === 'horizontal' ? sorted[0].x : sorted[0].y;
  const maxVal =
    axis === 'horizontal'
      ? sorted[sorted.length - 1].x
      : sorted[sorted.length - 1].y;
  const step = (maxVal - minVal) / (sorted.length - 1);
  const nextPos = new Map<string, number>();
  sorted.forEach((l, idx) => nextPos.set(l.id, minVal + step * idx));

  return layers.map((l) => {
    const pos = nextPos.get(l.id);
    if (pos === undefined) return l;
    return axis === 'horizontal'
      ? { ...l, x: Number(pos.toFixed(2)) }
      : { ...l, y: Number(pos.toFixed(2)) };
  });
}

export function reorderOverlayLayer(
  layers: UnifiedOverlayLayer[],
  id: string,
  direction: 'up' | 'down' | 'front' | 'back'
): UnifiedOverlayLayer[] {
  const idx = layers.findIndex((l) => l.id === id);
  if (idx === -1) return layers;
  const next = [...layers];
  const [item] = next.splice(idx, 1);
  if (direction === 'up') next.splice(Math.min(next.length, idx + 1), 0, item);
  else if (direction === 'down') next.splice(Math.max(0, idx - 1), 0, item);
  else if (direction === 'front') next.push(item);
  else next.unshift(item);
  return next;
}

export function duplicateOverlayLayers(
  layers: UnifiedOverlayLayer[],
  selectedIds: string[]
): { layers: UnifiedOverlayLayer[]; newIds: string[] } {
  const targetSet = new Set(selectedIds);
  const clones: UnifiedOverlayLayer[] = [];
  const newIds: string[] = [];
  for (const layer of layers) {
    if (!targetSet.has(layer.id)) continue;
    const id = createOverlayLayerId(
      layer.type === 'text'
        ? 'txt'
        : layer.type === 'image'
          ? 'img'
          : layer.type === 'qr'
            ? 'qr'
            : 'shp'
    );
    newIds.push(id);
    clones.push({
      ...layer,
      id,
      name: `${layer.name} (Copy)`,
      x: Math.min(96, layer.x + 2.5),
      y: Math.min(96, layer.y + 2.5),
      locked: false,
    });
  }
  return { layers: [...layers, ...clones], newIds };
}
