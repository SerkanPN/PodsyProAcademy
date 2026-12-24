export type UnifiedStudioTab = 'design' | 'layers' | 'align' | 'style' | 'size';

export type UnifiedStageMode = 'tool' | 'canvas';

export type UnifiedLayerType = 'text' | 'image' | 'shape';

export type UnifiedShapeKind =
  | 'rect'
  | 'rounded-rect'
  | 'circle'
  | 'pill'
  | 'line'
  | 'double-line'
  | 'star'
  | 'heart'
  | 'badge'
  | 'frame-border'
  | 'corner-ornament'
  | 'barcode'
  | 'vinyl-mark';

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
  | 'walnut';

export type UnifiedPosterFilter =
  | 'none'
  | 'grayscale'
  | 'sepia'
  | 'warm'
  | 'cool'
  | 'vintage'
  | 'high-contrast'
  | 'muted';

export interface UnifiedOverlayLayer {
  id: string;
  name: string;
  type: UnifiedLayerType;
  /** Center X in percentage (0..100) of the poster width */
  x: number;
  /** Center Y in percentage (0..100) of the poster height */
  y: number;
  /** Width in percentage (1..100) of the poster width */
  w: number;
  /** Height in percentage (0.5..100) of the poster height */
  h: number;
  rotation: number;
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
  shadow: boolean;
  shadowBlur: number;
  shadowColor: string;

  // Text properties
  text?: string;
  fontFamily?: string;
  fontWeight?: number;
  italic?: boolean;
  uppercase?: boolean;
  /** Font size expressed as % of poster width (e.g. 4.2 = 4.2% of poster width) */
  fontSizePct?: number;
  letterSpacing?: number;
  lineHeight?: number;
  textAlign?: 'left' | 'center' | 'right';
  paddingPct?: number;

  // Image properties
  imageUrl?: string;
  objectFit?: 'contain' | 'cover';

  // Shape / sticker properties
  shapeKind?: UnifiedShapeKind;
}

export interface UnifiedGuideSettings {
  grid: boolean;
  centerGuides: boolean;
  rulers: boolean;
  safeArea: boolean;
  bleed: boolean;
  cropMarks: boolean;
  snap: boolean;
}

export const DEFAULT_GUIDE_SETTINGS: UnifiedGuideSettings = {
  grid: false,
  centerGuides: true,
  rulers: false,
  safeArea: false,
  bleed: false,
  cropMarks: false,
  snap: true,
};

export const UNIFIED_POSTER_FILTER_CSS: Record<UnifiedPosterFilter, string> = {
  none: 'none',
  grayscale: 'grayscale(100%)',
  sepia: 'sepia(78%) contrast(1.04)',
  warm: 'sepia(24%) saturate(1.18) brightness(1.03)',
  cool: 'hue-rotate(12deg) saturate(0.92) contrast(1.05) brightness(1.02)',
  vintage: 'sepia(35%) contrast(0.92) brightness(1.04) saturate(0.82)',
  'high-contrast': 'contrast(1.28) saturate(1.12)',
  muted: 'saturate(0.55) contrast(0.95) brightness(1.04)',
};

export interface UnifiedColorPalette {
  id: string;
  name: string;
  swatches: string[];
}

export const UNIFIED_COLOR_PALETTES: UnifiedColorPalette[] = [
  { id: 'gallery', name: 'Gallery', swatches: ['#111111', '#3F3F46', '#A1A1AA', '#F5F2EB', '#FFFFFF'] },
  { id: 'terracotta', name: 'Terracotta', swatches: ['#1E1B18', '#9A3412', '#F1641E', '#EAB308', '#FBF5EC'] },
  { id: 'cinema', name: 'Cinema', swatches: ['#0B0D10', '#1D3557', '#457B9D', '#E63946', '#F1FAEE'] },
  { id: 'botanical', name: 'Botanical', swatches: ['#1B2A1F', '#2D5A3D', '#6B8F71', '#D4A373', '#F4F1EA'] },
  { id: 'noir-gold', name: 'Noir Gold', swatches: ['#0A0A0C', '#1C1C22', '#737373', '#D4AF37', '#F8F5EE'] },
  { id: 'pastel', name: 'Editorial Pastel', swatches: ['#2F2E41', '#D98A82', '#9DB2BF', '#E8D5C4', '#FAF7F2'] },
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

export function createOverlayLayerId(prefix = 'layer'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createTextOverlayLayer(overrides: Partial<UnifiedOverlayLayer> = {}): UnifiedOverlayLayer {
  return {
    id: createOverlayLayerId('txt'),
    name: overrides.name || 'Text Layer',
    type: 'text',
    x: 50,
    y: 50,
    w: 58,
    h: 10,
    rotation: 0,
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
    shadow: false,
    shadowBlur: 12,
    shadowColor: 'rgba(0,0,0,0.35)',
    text: 'YOUR TITLE HERE',
    fontFamily: 'Playfair Display',
    fontWeight: 700,
    italic: false,
    uppercase: true,
    fontSizePct: 5.2,
    letterSpacing: 0.06,
    lineHeight: 1.15,
    textAlign: 'center',
    paddingPct: 1.2,
    ...overrides,
  };
}

export function createShapeOverlayLayer(
  shapeKind: UnifiedShapeKind,
  overrides: Partial<UnifiedOverlayLayer> = {}
): UnifiedOverlayLayer {
  const isLine = shapeKind === 'line' || shapeKind === 'double-line';
  const isBorder = shapeKind === 'frame-border';
  const isBarcode = shapeKind === 'barcode';
  const isSquare =
    shapeKind === 'circle' ||
    shapeKind === 'star' ||
    shapeKind === 'heart' ||
    shapeKind === 'badge' ||
    shapeKind === 'corner-ornament' ||
    shapeKind === 'vinyl-mark';

  return {
    id: createOverlayLayerId('shp'),
    name: overrides.name || shapeKind.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
    type: 'shape',
    x: 50,
    y: 50,
    w: isBorder ? 90 : isLine ? 62 : isBarcode ? 34 : isSquare ? 18 : 30,
    h: isBorder ? 92 : isLine ? 2.2 : isBarcode ? 11 : isSquare ? 14 : 10,
    rotation: 0,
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
    shadow: false,
    shadowBlur: 10,
    shadowColor: 'rgba(0,0,0,0.35)',
    shapeKind,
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
    shadow: false,
    shadowBlur: 14,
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
    return axis === 'horizontal' ? { ...l, x: Number(pos.toFixed(2)) } : { ...l, y: Number(pos.toFixed(2)) };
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
    const id = createOverlayLayerId(layer.type === 'text' ? 'txt' : layer.type === 'image' ? 'img' : 'shp');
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
