'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { PosterSizeControls } from './PosterSizeControls';
import { useToolLocale } from '@/lib/i18n/tool-i18n';
import {
  normalizeUnifiedRatioId,
  resolvePosterDimensions,
  type PosterOrientation,
  type ResolvedPosterDimensions,
  type UnifiedPosterRatioId,
} from '@/lib/tools/poster-dimensions';
import {
  exportFabricAs300DpiJpeg,
  exportFabricAs300DpiPng,
  exportFabricAsMockupJpeg72,
  registerPosterMockupExporter,
} from '@/lib/tools/poster-export';

interface FabricCanvasRefLike {
  getWidth(): number;
  getHeight(): number;
  getZoom(): number;
  setZoom(value: number): void;
  setDimensions(dims: { width: number; height: number }): void;
  renderAll(): void;
  discardActiveObject(): void;
  toCanvasElement(multiplier?: number, options?: Record<string, unknown>): HTMLCanvasElement;
  lowerCanvasEl?: HTMLCanvasElement | null;
}

interface FabricPosterSizeSectionProps {
  /** Slug/title prefix used for exported 300 DPI filenames */
  filenamePrefix: string;
  /** Current Fabric canvas ref */
  fabricRef: React.RefObject<FabricCanvasRefLike | null>;
  /** Current canvas size/ratio ID from tool state */
  canvasSize: string;
  /** Current orientation from tool state */
  orientation: PosterOrientation;
  /** Current unzoomed logical canvas dimensions (width/height in px) */
  logicalDims: { width: number; height: number };
  /** Optional background color used for JPEG flattening */
  bgColor?: string;
  /** Callback when the user picks a new ratio, orientation, or custom inch dimensions */
  onChangeSize: (
    nextSizeId: UnifiedPosterRatioId,
    nextOrientation: PosterOrientation,
    customWIn: number,
    customHIn: number,
    dims: ResolvedPosterDimensions
  ) => void;
  theme?: 'dark' | 'light';
}

export function FabricPosterSizeSection({
  filenamePrefix,
  fabricRef,
  canvasSize,
  orientation,
  logicalDims,
  bgColor = '#ffffff',
  onChangeSize,
  theme = 'dark',
}: FabricPosterSizeSectionProps) {
  const locale = useToolLocale();
  const [ratioId, setRatioId] = useState<UnifiedPosterRatioId>(() =>
    normalizeUnifiedRatioId(canvasSize)
  );
  const [customWidthIn, setCustomWidthIn] = useState<number>(40);
  const [customHeightIn, setCustomHeightIn] = useState<number>(60);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  // Sync ratioId when parent resets or loads preset externally
  useEffect(() => {
    if (ratioId === 'custom') return;
    const normalized = normalizeUnifiedRatioId(canvasSize);
    if (normalized !== ratioId) setRatioId(normalized);
  }, [canvasSize, ratioId]);

  const posterDims = useMemo(
    () => resolvePosterDimensions(ratioId, orientation, customWidthIn, customHeightIn),
    [ratioId, orientation, customWidthIn, customHeightIn]
  );

  // Stamp exact physical dimensions onto the live canvas element for fallback capture
  useEffect(() => {
    const el = fabricRef.current?.lowerCanvasEl;
    if (el) {
      el.setAttribute('data-poster-width-in', String(posterDims.widthIn));
      el.setAttribute('data-poster-height-in', String(posterDims.heightIn));
    }
  }, [fabricRef, posterDims.widthIn, posterDims.heightIn]);

  // Register 72 DPI JPEG Mockup Studio exporter
  useEffect(() => {
    return registerPosterMockupExporter(async () => {
      const canvas = fabricRef.current;
      if (!canvas) return null;
      return await exportFabricAsMockupJpeg72(
        canvas,
        logicalDims.width,
        logicalDims.height,
        posterDims,
        bgColor
      );
    });
  }, [fabricRef, logicalDims.width, logicalDims.height, posterDims, bgColor]);

  const handleDownloadPng = async (dims: ResolvedPosterDimensions) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setExporting(true);
    setExportProgress(0);
    try {
      const slug =
        filenamePrefix.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') ||
        'poster';
      await exportFabricAs300DpiPng(
        canvas,
        logicalDims.width,
        logicalDims.height,
        dims,
        `${slug}-${dims.widthIn}x${dims.heightIn}in-300dpi.png`,
        (pct) => setExportProgress(pct)
      );
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  };

  const handleDownloadJpeg = async (dims: ResolvedPosterDimensions) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setExporting(true);
    try {
      const slug =
        filenamePrefix.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') ||
        'poster';
      await exportFabricAs300DpiJpeg(
        canvas,
        logicalDims.width,
        logicalDims.height,
        dims,
        `${slug}-${dims.widthIn}x${dims.heightIn}in-300dpi.jpg`,
        bgColor
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <PosterSizeControls
      locale={locale}
      theme={theme}
      compact
      orientation={orientation}
      ratioId={ratioId}
      customWidthIn={customWidthIn}
      customHeightIn={customHeightIn}
      onOrientationChange={(nextOrient) => {
        const nextDims = resolvePosterDimensions(ratioId, nextOrient, customWidthIn, customHeightIn);
        onChangeSize(ratioId, nextOrient, customWidthIn, customHeightIn, nextDims);
      }}
      onRatioChange={(nextRatio) => {
        setRatioId(nextRatio);
        const nextOrient: PosterOrientation =
          nextRatio === '1:1'
            ? 'square'
            : nextRatio !== 'custom' && orientation === 'square'
              ? 'portrait'
              : orientation;
        const nextDims = resolvePosterDimensions(nextRatio, nextOrient, customWidthIn, customHeightIn);
        onChangeSize(nextRatio, nextOrient, customWidthIn, customHeightIn, nextDims);
      }}
      onCustomSizeChange={(w, h) => {
        setCustomWidthIn(w);
        setCustomHeightIn(h);
        const nextDims = resolvePosterDimensions('custom', orientation, w, h);
        onChangeSize('custom', orientation, w, h, nextDims);
      }}
      onDownloadPng={handleDownloadPng}
      onDownloadJpeg={handleDownloadJpeg}
      exporting={exporting}
      exportProgress={exportProgress}
    />
  );
}
