export type PosterOrientation = 'portrait' | 'landscape' | 'square';

export type UnifiedPosterRatioId =
  | '1:1'
  | '5:6'
  | '17:20'
  | '11:13'
  | '9:11'
  | '4:5'
  | '11:14'
  | '7:9'
  | '10:13'
  | '611:805'
  | '3:4'
  | '11:15'
  | '13:18'
  | '5:7'
  | 'iso-a'
  | '7:10'
  | '27:40'
  | '2:3'
  | '11:17'
  | '5:8'
  | '9:16'
  | '21:9'
  | 'custom';

export type PosterSizeLocale = 'en' | 'tr' | 'id';

/** Minimum shortest physical edge (inches) for every standard poster ratio preset. */
export const POSTER_SHORTEST_EDGE_INCHES = 40;

/** Print-ready download resolution (embedded in PNG pHYs and JPEG JFIF APP0). */
export const POSTER_PRINT_DPI = 300;

/** Mockup Studio transfer resolution (JPEG with JFIF APP0 density = 72 DPI). */
export const POSTER_MOCKUP_DPI = 72;

export const MIN_CUSTOM_INCHES = 1;
export const MAX_CUSTOM_INCHES = 120;

export interface UnifiedPosterRatioPreset {
  id: Exclude<UnifiedPosterRatioId, 'custom'>;
  /** Canonical short side (<= long side). */
  shortRatio: number;
  /** Canonical long side (>= short side). */
  longRatio: number;
  /** Human-readable preset label (portrait ratio + common print examples). */
  label: string;
  /** Short ratio badge (e.g. "2:3", "A-Series"). */
  shortLabel: string;
  /** Compatible print sizes note (e.g. "8×12, 12×18, 24×36 in"). */
  sizesNote: string;
}

/**
 * Unified maximal catalog of aspect ratios compiled from every poster studio tool
 * (MusicPosterShop, PosterWallArt, Calendars, Top 100 Movies, Movie Barcode,
 * Movie Mosaic, and Multi-Ticket Collage). Sorted from squarest to widest.
 */
export const UNIFIED_POSTER_RATIOS: UnifiedPosterRatioPreset[] = [
  {
    id: '1:1',
    shortRatio: 1,
    longRatio: 1,
    label: '1:1 · Square',
    shortLabel: '1:1',
    sizesNote: '12×12, 20×20, 40×40 in',
  },
  {
    id: '5:6',
    shortRatio: 5,
    longRatio: 6,
    label: '5:6 · 10×12 / 20×24',
    shortLabel: '5:6',
    sizesNote: '10×12, 20×24, 50×60 cm',
  },
  {
    id: '17:20',
    shortRatio: 17,
    longRatio: 20,
    label: '17:20 · 68×80 cm',
    shortLabel: '17:20',
    sizesNote: '68×80 cm',
  },
  {
    id: '11:13',
    shortRatio: 11,
    longRatio: 13,
    label: '11:13 · 88×104 cm',
    shortLabel: '11:13',
    sizesNote: '88×104 cm',
  },
  {
    id: '9:11',
    shortRatio: 9,
    longRatio: 11,
    label: '9:11 · 9×11 / 18×22',
    shortLabel: '9:11',
    sizesNote: '9×11, 18×22 in',
  },
  {
    id: '4:5',
    shortRatio: 4,
    longRatio: 5,
    label: '4:5 · 8×10 / 16×20',
    shortLabel: '4:5',
    sizesNote: '8×10, 16×20, 40×50 cm',
  },
  {
    id: '11:14',
    shortRatio: 11,
    longRatio: 14,
    label: '11:14 · Classic Photo',
    shortLabel: '11:14',
    sizesNote: '11×14, 22×28 in',
  },
  {
    id: '7:9',
    shortRatio: 7,
    longRatio: 9,
    label: '7:9 · 14×18 in',
    shortLabel: '7:9',
    sizesNote: '14×18 in',
  },
  {
    id: '10:13',
    shortRatio: 10,
    longRatio: 13,
    label: '10:13 · 10×13 in',
    shortLabel: '10:13',
    sizesNote: '10×13 in',
  },
  {
    id: '611:805',
    shortRatio: 611,
    longRatio: 805,
    label: 'Retro Poster (611:805)',
    shortLabel: 'Retro',
    sizesNote: 'Editorial poster ratio',
  },
  {
    id: '3:4',
    shortRatio: 3,
    longRatio: 4,
    label: '3:4 · 12×16 / 18×24',
    shortLabel: '3:4',
    sizesNote: '6×8, 12×16, 18×24, 24×32 in',
  },
  {
    id: '11:15',
    shortRatio: 11,
    longRatio: 15,
    label: '11:15 · 22×30 in',
    shortLabel: '11:15',
    sizesNote: '22×30 in',
  },
  {
    id: '13:18',
    shortRatio: 13,
    longRatio: 18,
    label: '13:18 · 26×36 in',
    shortLabel: '13:18',
    sizesNote: '26×36 in',
  },
  {
    id: '5:7',
    shortRatio: 5,
    longRatio: 7,
    label: '5:7 · 5×7 / 50×70 cm',
    shortLabel: '5:7',
    sizesNote: '5×7, 10×14, 20×28 in',
  },
  {
    id: 'iso-a',
    shortRatio: 594,
    longRatio: 841,
    label: 'ISO A-Series (A5–A0)',
    shortLabel: 'A-Series',
    sizesNote: 'A5, A4, A3, A2, A1, A0',
  },
  {
    id: '7:10',
    shortRatio: 7,
    longRatio: 10,
    label: '7:10 · 70×100 cm',
    shortLabel: '7:10',
    sizesNote: '28×40 in, 70×100 cm',
  },
  {
    id: '27:40',
    shortRatio: 27,
    longRatio: 40,
    label: '27:40 · Movie One-Sheet',
    shortLabel: '27:40',
    sizesNote: '27×40 in theatrical',
  },
  {
    id: '2:3',
    shortRatio: 2,
    longRatio: 3,
    label: '2:3 · 12×18 / 24×36',
    shortLabel: '2:3',
    sizesNote: '8×12, 12×18, 16×24, 24×36 in',
  },
  {
    id: '11:17',
    shortRatio: 11,
    longRatio: 17,
    label: '11:17 · Tabloid / Ledger',
    shortLabel: '11:17',
    sizesNote: '11×17, 22×34 in',
  },
  {
    id: '5:8',
    shortRatio: 5,
    longRatio: 8,
    label: '5:8 · 10×16 / 16:10',
    shortLabel: '5:8',
    sizesNote: '10×16, 16:10 widescreen',
  },
  {
    id: '9:16',
    shortRatio: 9,
    longRatio: 16,
    label: '9:16 · Wide / Banner',
    shortLabel: '9:16',
    sizesNote: 'Widescreen / tall banner',
  },
  {
    id: '21:9',
    shortRatio: 9,
    longRatio: 21,
    label: '9:21 · Cinema Panorama',
    shortLabel: '21:9',
    sizesNote: 'Ultra-wide cinema print',
  },
];

const RATIO_MAP = new Map<string, UnifiedPosterRatioPreset>(
  UNIFIED_POSTER_RATIOS.map((preset) => [preset.id, preset])
);

export function clampInches(value: number, fallback: number = POSTER_SHORTEST_EDGE_INCHES): number {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.max(MIN_CUSTOM_INCHES, Math.min(MAX_CUSTOM_INCHES, Number(value.toFixed(2))));
}

/**
 * Normalizes any legacy ratio ID (e.g. "A1", "a-series", "16:10", "8x10", "24x36", "50x70")
 * into our unified ratio catalog ID so existing state/presets stay cleanly mapped.
 */
export function normalizeUnifiedRatioId(raw?: string | null): UnifiedPosterRatioId {
  if (!raw) return '2:3';
  const s = raw.trim().toLowerCase();
  if (s === 'custom') return 'custom';
  if (RATIO_MAP.has(s)) return s as UnifiedPosterRatioId;

  // Common aliases
  if (s === 'a-series' || s === 'a1' || s === 'a2' || s === 'a3' || s === 'a4' || s === 'a5' || s === 'iso') {
    return 'iso-a';
  }
  if (s === '16:10' || s === '10:16') return '5:8';
  if (s === '16:9') return '9:16';
  if (s === '21:9' || s === '9:21') return '21:9';
  if (s === '3:2') return '2:3';
  if (s === '4:3') return '3:4';
  if (s === '5:4') return '4:5';
  if (s === '7:5') return '5:7';
  if (s === '14:11') return '11:14';
  if (s === '17:11') return '11:17';
  if (s === '40:27') return '27:40';
  if (s === '10:7') return '7:10';
  if (s === '6:5') return '5:6';
  if (s === '11:9') return '9:11';
  if (s === '9:7') return '7:9';
  if (s === '13:10') return '10:13';
  if (s === '15:11') return '11:15';
  if (s === '18:13') return '13:18';
  if (s === '20:17') return '17:20';
  if (s === '13:11') return '11:13';

  // Parse "WxH" physical size strings (e.g. "24x36", "5.83x8.27") by closest canonical ratio
  const match = s.match(/^(\d+(?:\.\d+)?)\s*[x×:]\s*(\d+(?:\.\d+)?)$/);
  if (match) {
    const a = parseFloat(match[1]);
    const b = parseFloat(match[2]);
    if (a > 0 && b > 0) {
      const target = Math.min(a, b) / Math.max(a, b);
      let bestId: UnifiedPosterRatioId = '2:3';
      let bestDiff = Infinity;
      for (const preset of UNIFIED_POSTER_RATIOS) {
        const r = preset.shortRatio / preset.longRatio;
        const diff = Math.abs(r - target);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestId = preset.id;
        }
      }
      return bestId;
    }
  }

  return '2:3';
}

export interface ResolvedPosterDimensions {
  ratioId: UnifiedPosterRatioId;
  orientation: PosterOrientation;
  widthIn: number;
  heightIn: number;
  widthCm: number;
  heightCm: number;
  /** width / height */
  aspectRatio: number;
  /** Real print-ready 300 DPI pixel dimensions */
  px300: { w: number; h: number };
  /** Mockup Studio transfer 72 DPI pixel dimensions */
  px72: { w: number; h: number };
  /** Compact ratio label */
  ratioLabel: string;
  /** Whether widthIn or heightIn exceeds Chromium's single-canvas 16,384px limit at 300 DPI */
  needsTiledExport: boolean;
}

/**
 * Resolves exact physical dimensions (inches & cm), 300 DPI download pixels,
 * and 72 DPI Mockup Studio JPEG pixels.
 * - For all standard presets: shortest edge is ALWAYS 40 inches (`POSTER_SHORTEST_EDGE_INCHES`).
 * - When `orientation === 'square'`, non-custom presets render 40" × 40" (12,000 × 12,000 px @ 300 DPI).
 * - For `custom`, user-entered `customWidthIn` × `customHeightIn` are used directly (clamped 1–120 in).
 */
export function resolvePosterDimensions(
  ratioIdInput: UnifiedPosterRatioId | string,
  orientation: PosterOrientation,
  customWidthIn: number = 40,
  customHeightIn: number = 60
): ResolvedPosterDimensions {
  const ratioId = normalizeUnifiedRatioId(ratioIdInput);

  let widthIn: number;
  let heightIn: number;
  let ratioLabel: string;

  if (ratioId === 'custom') {
    let w = clampInches(customWidthIn, 40);
    let h = clampInches(customHeightIn, 60);
    if (orientation === 'square') {
      const side = Math.min(w, h);
      w = side;
      h = side;
    } else if (orientation === 'portrait' && w > h) {
      const tmp = w;
      w = h;
      h = tmp;
    } else if (orientation === 'landscape' && h > w) {
      const tmp = w;
      w = h;
      h = tmp;
    }
    widthIn = w;
    heightIn = h;
    ratioLabel = 'Custom';
  } else if (orientation === 'square' || ratioId === '1:1') {
    widthIn = POSTER_SHORTEST_EDGE_INCHES;
    heightIn = POSTER_SHORTEST_EDGE_INCHES;
    ratioLabel = '1:1';
  } else {
    const preset = RATIO_MAP.get(ratioId) ?? RATIO_MAP.get('2:3')!;
    const longIn = POSTER_SHORTEST_EDGE_INCHES * (preset.longRatio / preset.shortRatio);
    if (orientation === 'landscape') {
      widthIn = Number(longIn.toFixed(2));
      heightIn = POSTER_SHORTEST_EDGE_INCHES;
    } else {
      widthIn = POSTER_SHORTEST_EDGE_INCHES;
      heightIn = Number(longIn.toFixed(2));
    }
    ratioLabel =
      orientation === 'landscape'
        ? preset.shortLabel.includes(':')
          ? preset.shortLabel.split(':').reverse().join(':')
          : `${preset.shortLabel} (H)`
        : preset.shortLabel;
  }

  const px300 = {
    w: Math.max(1, Math.round(widthIn * POSTER_PRINT_DPI)),
    h: Math.max(1, Math.round(heightIn * POSTER_PRINT_DPI)),
  };

  const px72 = {
    w: Math.max(1, Math.round(widthIn * POSTER_MOCKUP_DPI)),
    h: Math.max(1, Math.round(heightIn * POSTER_MOCKUP_DPI)),
  };

  const needsTiledExport = px300.w > 16000 || px300.h > 16000 || px300.w * px300.h > 250_000_000;

  return {
    ratioId,
    orientation,
    widthIn,
    heightIn,
    widthCm: Number((widthIn * 2.54).toFixed(1)),
    heightCm: Number((heightIn * 2.54).toFixed(1)),
    aspectRatio: widthIn / heightIn,
    px300,
    px72,
    ratioLabel,
    needsTiledExport,
  };
}

/** Format inches cleanly without trailing ".00". */
export function formatInches(val: number): string {
  const rounded = Number(val.toFixed(2));
  return Number.isInteger(rounded) ? `${rounded}"` : `${rounded.toFixed(rounded * 10 === Math.round(rounded * 10) ? 1 : 2)}"`;
}

/**
 * Helper to derive a proportional studio preview canvas box that fits inside
 * `maxW × maxH` while preserving the exact resolved poster aspect ratio.
 */
export function computePreviewBox(
  aspectRatio: number,
  maxW: number,
  maxH: number
): { w: number; h: number } {
  const safeRatio = aspectRatio > 0 && Number.isFinite(aspectRatio) ? aspectRatio : 2 / 3;
  if (safeRatio >= maxW / maxH) {
    const w = Math.round(maxW);
    const h = Math.max(1, Math.round(maxW / safeRatio));
    return { w, h };
  }
  const h = Math.round(maxH);
  const w = Math.max(1, Math.round(maxH * safeRatio));
  return { w, h };
}

export interface PosterSizeCopy {
  sectionTitle: string;
  orientationLabel: string;
  portrait: string;
  landscape: string;
  square: string;
  ratioLabel: string;
  customOption: string;
  widthInLabel: string;
  heightInLabel: string;
  printSizeLabel: string;
  mockupNote: string;
  downloadPng: string;
  downloadJpeg: string;
  exporting: string;
  minEdgeNote: string;
}

export const POSTER_SIZE_COPY: Record<PosterSizeLocale, PosterSizeCopy> = {
  en: {
    sectionTitle: 'Poster Size & Orientation',
    orientationLabel: 'Orientation',
    portrait: 'Portrait',
    landscape: 'Landscape',
    square: 'Square',
    ratioLabel: 'Aspect Ratio',
    customOption: 'Custom Size (inches)',
    widthInLabel: 'Width (in)',
    heightInLabel: 'Height (in)',
    printSizeLabel: 'Print Output',
    mockupNote: 'Mockup transfer: JPEG @ 72 DPI',
    downloadPng: 'PNG 300 DPI',
    downloadJpeg: 'JPG 300 DPI',
    exporting: 'Exporting...',
    minEdgeNote: 'Presets start at 40" shortest side',
  },
  tr: {
    sectionTitle: 'Poster Boyutu ve Yönü',
    orientationLabel: 'Yönelim',
    portrait: 'Dikey',
    landscape: 'Yatay',
    square: 'Kare',
    ratioLabel: 'En-Boy Oranı',
    customOption: 'Özel Boyut (inç)',
    widthInLabel: 'Genişlik (inç)',
    heightInLabel: 'Yükseklik (inç)',
    printSizeLabel: 'Baskı Çıktısı',
    mockupNote: 'Mockup aktarımı: JPEG · 72 DPI',
    downloadPng: 'PNG 300 DPI',
    downloadJpeg: 'JPG 300 DPI',
    exporting: 'Hazırlanıyor...',
    minEdgeNote: 'Hazır oranların kısa kenarı 40 inçtir',
  },
  id: {
    sectionTitle: 'Ukuran & Orientasi Poster',
    orientationLabel: 'Orientasi',
    portrait: 'Vertikal',
    landscape: 'Horizontal',
    square: 'Persegi',
    ratioLabel: 'Rasio Aspek',
    customOption: 'Ukuran Kustom (inci)',
    widthInLabel: 'Lebar (in)',
    heightInLabel: 'Tinggi (in)',
    printSizeLabel: 'Output Cetak',
    mockupNote: 'Transfer mockup: JPEG @ 72 DPI',
    downloadPng: 'PNG 300 DPI',
    downloadJpeg: 'JPG 300 DPI',
    exporting: 'Memproses...',
    minEdgeNote: 'Rasio standar mulai sisi terpendek 40"',
  },
};
