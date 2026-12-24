import { UNIFIED_POSTER_RATIOS } from '@/lib/tools/poster-dimensions';
import type { AspectRatio, PrintDimensions } from '../types/studio';

export const SHORTEST_SIDE_INCHES = 40;
export const PRINT_DPI = 300;
const INCH_TO_CM = 2.54;

export const ASPECT_RATIO_PRESETS: AspectRatio[] = [
  ...UNIFIED_POSTER_RATIOS.map((preset) => ({
    id: preset.id,
    label: preset.label,
    w: preset.shortRatio,
    h: preset.longRatio,
    category: (preset.id === '1:1'
      ? 'Square & Tall'
      : preset.id === 'iso-a' || preset.id === '611:805'
        ? 'Classic'
        : preset.id === '9:16' || preset.id === '21:9'
          ? 'Square & Tall'
          : 'Poster') as AspectRatio['category'],
  })),
];

/**
 * Computes exact physical print dimensions enforcing that the shortest side
 * is always 40 inches at 300 DPI.
 */
export function computePrintDimensions(
  wRatioInput: number,
  hRatioInput: number,
  shortestSideInches: number = SHORTEST_SIDE_INCHES,
  dpi: number = PRINT_DPI
): PrintDimensions {
  const wRatio = Math.max(0.1, Number.isFinite(wRatioInput) ? wRatioInput : 1);
  const hRatio = Math.max(0.1, Number.isFinite(hRatioInput) ? hRatioInput : 1);

  let widthIn: number;
  let heightIn: number;

  if (wRatio <= hRatio) {
    widthIn = shortestSideInches;
    heightIn = shortestSideInches * (hRatio / wRatio);
  } else {
    heightIn = shortestSideInches;
    widthIn = shortestSideInches * (wRatio / hRatio);
  }

  return {
    wRatio,
    hRatio,
    widthIn: Math.round(widthIn * 100) / 100,
    heightIn: Math.round(heightIn * 100) / 100,
    widthCm: Math.round(widthIn * INCH_TO_CM * 10) / 10,
    heightCm: Math.round(heightIn * INCH_TO_CM * 10) / 10,
    widthPx: Math.round(widthIn * dpi),
    heightPx: Math.round(heightIn * dpi),
    dpi,
  };
}

export type CanvasFormatCategory = 'Portrait' | 'Landscape' | 'Square';

export function getAspectOrientation(w: number, h: number): CanvasFormatCategory {
  const safeW = Math.max(0.1, w);
  const safeH = Math.max(0.1, h);
  const ratio = safeW / safeH;
  if (Math.abs(ratio - 1) < 0.04) return 'Square';
  return ratio > 1 ? 'Landscape' : 'Portrait';
}

export function swapAspectRatio(ratio: AspectRatio): AspectRatio {
  return {
    id: ratio.id === 'custom' ? 'custom' : `${ratio.id}-swapped`,
    label: `${ratio.h}:${ratio.w} (Swapped)`,
    w: ratio.h,
    h: ratio.w,
    category: 'Custom',
  };
}
