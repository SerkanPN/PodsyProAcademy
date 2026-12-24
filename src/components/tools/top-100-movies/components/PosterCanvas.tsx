import React, { useRef, useState } from 'react';
import { ImagePlus, Pipette, Scissors } from 'lucide-react';
import { getFontOption } from '../data/fonts';
import { getPresetPosterForMovie } from '../data/imdbPresetPosters';
import { resolveAdaptiveGrid, resolvePageSpec } from '../data/templates';
import {
  CustomHeaderSettings,
  EditablePosterTheme,
  EyedropperTarget,
  FrameMockupMode,
  MovieItem,
  MovieNightPass,
  OrientationMode,
  PrintRatioKey,
  ProductTemplate,
  SlotDisplayMode,
  UserSlotCustomization,
} from '../types/studio';
import { StarRatingRow } from './StarRatingRow';
import { fitTwoLineMovieLabel, measureBrowserTextWidth } from '../utils/posterTextLayout';

interface PosterCanvasProps {
  template: ProductTemplate;
  effectiveTheme: EditablePosterTheme;
  movies: MovieItem[];
  ratioKey: PrintRatioKey;
  orientationMode: OrientationMode;
  customWidthIn?: number;
  customHeightIn?: number;
  frameMode: FrameMockupMode;
  slotMode: SlotDisplayMode;
  zoomPercent: number;
  selectedSlotId: string | null;
  customizations: Record<string, UserSlotCustomization>;
  headerSettings: CustomHeaderSettings;
  passes: MovieNightPass[];
  isSyncingImdb?: boolean;
  showAlignmentGuides?: boolean;
  activeEyedropperKey?: EyedropperTarget | null;
  onPickEyedropperColor?: (hex: string) => void;
  onCancelEyedropper?: () => void;
  onChangeHeader?: (patch: Partial<CustomHeaderSettings>) => void;
  onFocusTitleEditor?: () => void;
  onFocusBrandEditor?: () => void;
  onSelectSlot: (movie: MovieItem) => void;
  onRateSlot: (movieId: string, rating: number) => void;
  onRatePass: (passId: string, rating: number) => void;
  onSelectPass: (pass: MovieNightPass) => void;
}

function rgbStringToHex(color: string): string | null {
  const m = color.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (!m) return null;
  if (color.includes('rgba') && /,\s*0(\.0+)?\s*\)$/.test(color)) return null;
  const r = Number(m[1]).toString(16).padStart(2, '0');
  const g = Number(m[2]).toString(16).padStart(2, '0');
  const b = Number(m[3]).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`.toUpperCase();
}

function sampleColorAtPoint(e: React.MouseEvent<HTMLElement>): string | null {
  const target = e.target as HTMLElement | null;
  if (!target) return null;

  const img = target.closest('img') || (target.tagName === 'IMG' ? (target as HTMLImageElement) : null);
  if (img && img.complete && img.naturalWidth > 0) {
    try {
      const rect = img.getBoundingClientRect();
      const relX = Math.max(0, Math.min(rect.width - 1, e.clientX - rect.left));
      const relY = Math.max(0, Math.min(rect.height - 1, e.clientY - rect.top));
      const natX = Math.min(img.naturalWidth - 1, Math.floor((relX / Math.max(1, rect.width)) * img.naturalWidth));
      const natY = Math.min(img.naturalHeight - 1, Math.floor((relY / Math.max(1, rect.height)) * img.naturalHeight));
      const cvs = document.createElement('canvas');
      cvs.width = 1;
      cvs.height = 1;
      const ctx = cvs.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, natX, natY, 1, 1, 0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        if (a > 10) {
          return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
        }
      }
    } catch {
      // Fallback to computed CSS color below
    }
  }

  let cur: HTMLElement | null = target;
  while (cur) {
    if (cur instanceof SVGElement) {
      const stroke = cur.getAttribute('stroke');
      const fill = cur.getAttribute('fill');
      if (fill && fill !== 'none' && fill.startsWith('#')) return fill.toUpperCase();
      if (stroke && stroke !== 'none' && stroke.startsWith('#')) return stroke.toUpperCase();
    }
    const style = window.getComputedStyle(cur);
    const bgHex = rgbStringToHex(style.backgroundColor);
    if (bgHex) return bgHex;
    const fgHex = rgbStringToHex(style.color);
    if (fgHex && (cur.tagName === 'H2' || cur.tagName === 'SPAN' || cur.tagName === 'BUTTON')) return fgHex;
    cur = cur.parentElement;
  }
  return null;
}

const edgeColorCache = new Map<string, string>();

function samplePosterBorderHex(img: HTMLImageElement): string | null {
  const src = img.currentSrc || img.src;
  if (!src) return null;
  const cached = edgeColorCache.get(src);
  if (cached) return cached;
  if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return null;
  try {
    const cvs = document.createElement('canvas');
    cvs.width = 16;
    cvs.height = 16;
    const ctx = cvs.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    for (let y = 1; y < 15; y++) {
      for (const x of [0, 15]) {
        const i = (y * 16 + x) * 4;
        if (data[i + 3] > 20) {
          rSum += data[i];
          gSum += data[i + 1];
          bSum += data[i + 2];
          count++;
        }
      }
    }
    if (count === 0) return null;
    const r = Math.round(rSum / count).toString(16).padStart(2, '0');
    const g = Math.round(gSum / count).toString(16).padStart(2, '0');
    const b = Math.round(bSum / count).toString(16).padStart(2, '0');
    const hex = `#${r}${g}${b}`.toUpperCase();
    edgeColorCache.set(src, hex);
    return hex;
  } catch {
    return null;
  }
}

function getFrameWrapperStyle(frameMode: FrameMockupMode): React.CSSProperties {
  switch (frameMode) {
    case 'matte-black':
      return {
        padding: '18px',
        backgroundColor: '#161618',
        boxShadow: '0 24px 60px rgba(0,0,0,0.28), inset 0 0 0 1px rgba(255,255,255,0.08)',
      };
    case 'natural-oak':
      return {
        padding: '18px',
        background: 'linear-gradient(135deg, #C79F6B 0%, #B08753 50%, #C29963 100%)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.22), inset 0 0 0 1px rgba(90,55,20,0.25)',
      };
    case 'gallery-white':
      return {
        padding: '20px',
        backgroundColor: '#FAFAF8',
        border: '1px solid #DFDCD4',
        boxShadow: '0 22px 54px rgba(0,0,0,0.14)',
      };
    default:
      return {
        padding: '0px',
        boxShadow: '0 14px 36px rgba(20,20,22,0.12)',
      };
  }
}

function BarcodeGraphic({ color, seed }: { color: string; seed: number }) {
  const bars = Array.from({ length: 24 }, (_, i) => {
    const width = ((seed * 3 + i * 7) % 3) + 1;
    return { width, key: i };
  });
  return (
    <div className="flex items-stretch gap-[1.5px] h-7" aria-hidden="true">
      {bars.map((bar) => (
        <span
          key={bar.key}
          style={{ width: `${bar.width}px`, backgroundColor: color, opacity: 0.85 }}
        />
      ))}
    </div>
  );
}

export const PosterCanvas: React.FC<PosterCanvasProps> = ({
  template,
  effectiveTheme,
  movies,
  ratioKey,
  orientationMode,
  customWidthIn = 40,
  customHeightIn = 60,
  frameMode,
  slotMode,
  zoomPercent,
  selectedSlotId,
  customizations,
  headerSettings,
  passes,
  isSyncingImdb,
  showAlignmentGuides,
  activeEyedropperKey,
  onPickEyedropperColor,
  onCancelEyedropper,
  onChangeHeader,
  onFocusTitleEditor,
  onFocusBrandEditor,
  onSelectSlot,
  onRateSlot,
  onRatePass,
  onSelectPass,
}) => {
  const theme = effectiveTheme;
  const titleFontOption = getFontOption(headerSettings.titleFont);
  const bodyFontOption = getFontOption(headerSettings.bodyFont);
  const brandFontOption = getFontOption(headerSettings.brandFooterFont);
  const headerTitleText = headerSettings.customTitle.trim();
  const brandFooterText = (headerSettings.brandFooterText || '').trim();
  const showBrandFooter = headerSettings.brandFooterVisible !== false && brandFooterText.length > 0;
  const scaleZ = zoomPercent / 100;
  const titleFontPx = Math.max(10, headerSettings.titleFontSizePt * 0.72 * scaleZ);
  const brandFontPx = Math.max(5.5, (headerSettings.brandFooterSizePt || 9) * 0.72 * scaleZ);
  const pageSpec = resolvePageSpec(ratioKey, orientationMode, customWidthIn, customHeightIn);
  const [edgeColors, setEdgeColors] = useState<Record<string, string>>({});
  const [isDraggingTitle, setIsDraggingTitle] = useState(false);
  const titleDragRef = useRef<{
    startX: number;
    startY: number;
    initOffsetX: number;
    initOffsetY: number;
    moved: boolean;
  } | null>(null);
  const effectiveSlotCount =
    template.group === 'A' || template.id === 'top10-filmstrip'
      ? movies.length
      : template.slotCount;
  const grid = resolveAdaptiveGrid(template.id, effectiveSlotCount, orientationMode);
  const showWatchedFooter = headerSettings.showWatchedFooter === true;
  const titleAtBottom = headerSettings.titlePlacement === 'bottom';

  const baseWidthPx =
    orientationMode === 'landscape' ? 880 : orientationMode === 'square' ? 740 : 640;
  const scaledWidth = Math.round((baseWidthPx * zoomPercent) / 100);

  const ratedCount =
    template.id === 'movie-night-tickets-a4'
      ? passes.filter((p) => p.rating > 0).length
      : movies.filter((m) => (customizations[m.id]?.rating || 0) > 0).length;

  const renderPosterBox = (movie: MovieItem, compactText = false) => {
    const custom = customizations[movie.id];
    const isSelected = selectedSlotId === movie.id;
    const resolvedTitle = custom?.title || movie.title;
    const resolvedYear = custom?.year || movie.year;
    const presetHit = getPresetPosterForMovie(resolvedTitle, resolvedYear);
    const imageUrl = custom?.imageDataUrl || presetHit?.posterUrl || '';
    const hasImage = slotMode === 'custom-art' && Boolean(imageUrl);
    const cachedEdge = imageUrl ? edgeColorCache.get(imageUrl) || edgeColors[imageUrl] : undefined;

    return (
      <div
        onClick={() => onSelectSlot(movie)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectSlot(movie);
          }
        }}
        title="Click to inspect film, search IMDb, upload artwork, or rate"
        className="group relative w-full overflow-hidden cursor-pointer transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99A2E]"
        style={{
          aspectRatio: '3 / 4',
          backgroundColor: hasImage && cachedEdge ? cachedEdge : theme.slotBg,
          border: `1px solid ${isSelected ? '#C99A2E' : theme.slotBorder}`,
          boxShadow: isSelected ? '0 0 0 2px rgba(201,154,46,0.45)' : undefined,
        }}
      >
        {hasImage ? (
          <img
            src={imageUrl}
            alt={resolvedTitle}
            crossOrigin={imageUrl.startsWith('http') ? 'anonymous' : undefined}
            referrerPolicy="no-referrer"
            loading="eager"
            onLoad={(e) => {
              const sampled = samplePosterBorderHex(e.currentTarget);
              if (sampled && !edgeColors[imageUrl]) {
                setEdgeColors((prev) =>
                  prev[imageUrl] === sampled ? prev : { ...prev, [imageUrl]: sampled }
                );
              }
            }}
            className="w-full h-full object-contain block"
          />
        ) : (
          <div className="w-full h-full flex flex-col justify-between p-1">
            <span
              className="font-mono-tabular leading-none opacity-45"
              style={{ color: theme.textMuted, fontSize: compactText ? '6px' : '8px' }}
            >
              {String(movie.index).padStart(2, '0')}
            </span>
            <span
              className={`self-center transition-opacity duration-150 ${
                isSyncingImdb ? 'opacity-40' : 'opacity-0 group-hover:opacity-75'
              }`}
              style={{ color: theme.accent }}
            >
              <ImagePlus size={compactText ? 10 : 16} />
            </span>
            <span className="h-1" />
          </div>
        )}
      </div>
    );
  };

  const sheetWidthPx = frameMode !== 'flat' ? Math.max(240, scaledWidth - 62) : scaledWidth;
  const sheetHeightPx = sheetWidthPx * (pageSpec.heightMm / pageSpec.widthMm);
  const scaleFactorMm = Math.min(pageSpec.widthMm, pageSpec.heightMm) / 594;
  const mmToCanvasPx = (sheetWidthPx / pageSpec.widthMm) * scaleFactorMm;
  const cleanFooterQuote = headerSettings.footerQuote
    .replace(/\s*·\s*300 DPI Edition/gi, '')
    .trim();

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLHeadingElement>) => {
    if (activeEyedropperKey) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    titleDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initOffsetX: headerSettings.titleOffsetX,
      initOffsetY: headerSettings.titleOffsetY,
      moved: false,
    };
  };

  const handleTitlePointerMove = (e: React.PointerEvent<HTMLHeadingElement>) => {
    const drag = titleDragRef.current;
    if (!drag || !onChangeHeader) return;
    const rawDxPx = e.clientX - drag.startX;
    const rawDyPx = e.clientY - drag.startY;
    if (Math.hypot(rawDxPx, rawDyPx) >= 3) {
      drag.moved = true;
      setIsDraggingTitle(true);
    }
    if (!drag.moved) return;

    const innerW = Math.max(200, sheetWidthPx * 0.914);
    const nextX = drag.initOffsetX + (rawDxPx / innerW) * 100;
    const nextY = drag.initOffsetY + rawDyPx / Math.max(0.25, mmToCanvasPx);
    const snappedX = Math.abs(nextX) < 1.5 ? 0 : Math.max(-40, Math.min(40, Math.round(nextX)));
    const snappedY = Math.abs(nextY) < 1 ? 0 : Math.max(-25, Math.min(25, Math.round(nextY * 2) / 2));

    onChangeHeader({
      titleOffsetX: snappedX,
      titleOffsetY: snappedY,
    });
  };

  const handleTitlePointerUp = () => {
    const drag = titleDragRef.current;
    titleDragRef.current = null;
    setIsDraggingTitle(false);
    if (drag && !drag.moved) {
      onFocusTitleEditor?.();
    }
  };

  const renderPosterTitle = (extraClass = '', borderBottomColor?: string) => {
    if (!headerTitleText) return null;
    const offsetXPct = headerSettings.titleOffsetX || 0;
    const offsetYPx = (headerSettings.titleOffsetY || 0) * mmToCanvasPx;
    return (
      <div
        className={`w-full shrink-0 ${extraClass}`}
        style={{
          textAlign: headerSettings.titleAlign,
          borderBottomWidth: borderBottomColor ? '1px' : undefined,
          borderBottomStyle: borderBottomColor ? 'solid' : undefined,
          borderBottomColor: borderBottomColor || undefined,
        }}
      >
        <h2
          onPointerDown={handleTitlePointerDown}
          onPointerMove={handleTitlePointerMove}
          onPointerUp={handleTitlePointerUp}
          onPointerCancel={handleTitlePointerUp}
          title="Drag to move title on canvas · Click to edit"
          className="font-bold tracking-tight leading-tight cursor-grab active:cursor-grabbing hover:opacity-85 transition-opacity select-none"
          style={{
            fontFamily: titleFontOption.family,
            color: theme.titleColor,
            fontSize: `${titleFontPx}px`,
            letterSpacing: `${headerSettings.titleLetterSpacingEm || 0}em`,
            transform: `translate(${offsetXPct}%, ${offsetYPx}px)`,
          }}
        >
          {headerTitleText}
        </h2>
      </div>
    );
  };

  const renderBrandFooter = (extraClass = '') => {
    if (!showBrandFooter) return null;
    const offsetXPct = headerSettings.brandFooterOffsetX || 0;
    const offsetYPx = (headerSettings.brandFooterOffsetY || 0) * mmToCanvasPx;
    const brandColor = headerSettings.brandFooterColor.trim() || theme.textMuted;
    return (
      <div
        onClick={() => {
          if (!activeEyedropperKey) onFocusBrandEditor?.();
        }}
        title="Click to edit bottom brand text & style"
        className={`w-full shrink-0 pt-0.5 leading-none select-none cursor-pointer hover:opacity-80 transition-opacity ${extraClass}`}
        style={{
          textAlign: headerSettings.brandFooterAlign || 'center',
          transform: `translate(${offsetXPct}%, ${offsetYPx}px)`,
        }}
      >
        <span
          style={{
            fontFamily: brandFontOption.family,
            fontSize: `${brandFontPx}px`,
            fontWeight: Number(headerSettings.brandFooterWeight || '600'),
            fontStyle: headerSettings.brandFooterItalic ? 'italic' : 'normal',
            textTransform: headerSettings.brandFooterUppercase ? 'uppercase' : 'none',
            letterSpacing: `${headerSettings.brandFooterTrackingEm ?? 0.14}em`,
            color: brandColor,
            opacity: headerSettings.brandFooterOpacity ?? 0.85,
          }}
        >
          {brandFooterText}
        </span>
      </div>
    );
  };

  const renderAlignmentGuidesOverlay = () => {
    if (!showAlignmentGuides && !isDraggingTitle) return null;
    const centeredX = (headerSettings.titleOffsetX || 0) === 0;
    return (
      <div className="absolute inset-0 pointer-events-none z-20">
        {/* Vertical Center Line */}
        <div
          className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 border-l border-dashed"
          style={{
            borderColor: centeredX ? '#D4AF37' : 'rgba(212, 175, 55, 0.45)',
          }}
        />
        {/* Horizontal Center Line */}
        <div
          className="absolute left-0 right-0 top-1/2 -translate-y-1/2 border-t border-dashed"
          style={{ borderColor: 'rgba(212, 175, 55, 0.3)' }}
        />
        {/* Quarter Rules */}
        <div
          className="absolute top-0 bottom-0 left-1/4 border-l border-dotted"
          style={{ borderColor: 'rgba(212, 175, 55, 0.25)' }}
        />
        <div
          className="absolute top-0 bottom-0 left-3/4 border-l border-dotted"
          style={{ borderColor: 'rgba(212, 175, 55, 0.25)' }}
        />
        {isDraggingTitle && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#141416]/90 text-white font-mono-tabular text-[10px]">
            {centeredX ? 'CENTER SNAP' : `X: ${headerSettings.titleOffsetX}% · Y: ${headerSettings.titleOffsetY}mm`}
          </div>
        )}
      </div>
    );
  };

  const handleCanvasClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeEyedropperKey || !onPickEyedropperColor) return;
    e.preventDefault();
    e.stopPropagation();
    const hex = sampleColorAtPoint(e);
    if (hex) {
      onPickEyedropperColor(hex);
    }
  };

  return (
    <div
      className={`flex flex-col items-center justify-start py-6 px-4 overflow-auto relative ${
        activeEyedropperKey ? 'cursor-crosshair' : ''
      }`}
      style={{ fontFamily: bodyFontOption.family }}
    >
      {activeEyedropperKey && (
        <div className="mb-3 px-3.5 py-2 rounded-lg bg-[#141416] text-white text-xs flex items-center gap-3 shadow-md">
          <Pipette size={14} className="text-[#D4AF37]" />
          <span>Click anywhere on the poster or movie artwork to sample a color</span>
          <button
            type="button"
            onClick={onCancelEyedropper}
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      <div
        onClickCapture={handleCanvasClickCapture}
        className="transition-all duration-200"
        style={{
          width: `${scaledWidth}px`,
          ...getFrameWrapperStyle(frameMode),
        }}
      >
        {frameMode !== 'flat' ? (
          <div className="p-3 bg-[#F3F0E8] border border-black/10">
            <div
              id="top-movies-poster-sheet"
              data-poster-width-in={Math.round((pageSpec.widthMm / 25.4) * 100) / 100}
              data-poster-height-in={Math.round((pageSpec.heightMm / 25.4) * 100) / 100}
              className="w-full relative overflow-hidden"
              style={{
                aspectRatio: pageSpec.aspectCss,
                backgroundColor: theme.bg,
                color: theme.textPrimary,
                border: `1.5px solid ${theme.border}`,
              }}
            >
              {renderAlignmentGuidesOverlay()}
              <div className="absolute inset-0 flex flex-col justify-between" style={{ padding: '2.5%' }}>
                {renderSheetContent()}
              </div>
            </div>
          </div>
        ) : (
          <div
            id="top-movies-poster-sheet"
            data-poster-width-in={Math.round((pageSpec.widthMm / 25.4) * 100) / 100}
            data-poster-height-in={Math.round((pageSpec.heightMm / 25.4) * 100) / 100}
            className="w-full relative overflow-hidden"
            style={{
              aspectRatio: pageSpec.aspectCss,
              backgroundColor: theme.bg,
              color: theme.textPrimary,
              border: `1.5px solid ${theme.border}`,
            }}
          >
            {renderAlignmentGuidesOverlay()}
            <div className="absolute inset-0 flex flex-col justify-between" style={{ padding: '2.5%' }}>
              {renderSheetContent()}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  function renderSheetContent() {
    // Group A (plus Top 50/100 overrides on Top 10 Filmstrip): Dedicated Top 10, 20, 50 & 100 Watchlist Grids
    if (template.group === 'A' || (template.id === 'top10-filmstrip' && effectiveSlotCount >= 50)) {
      const isTop10 = effectiveSlotCount <= 10;
      const isTop20 = effectiveSlotCount > 10 && effectiveSlotCount <= 20;
      const dense20 = grid.cols >= 20;
      const dense10 = grid.cols >= 10 && !dense20;

      const innerW = sheetWidthPx * 0.914;
      const innerH = sheetHeightPx * 0.914;
      const titleReserved = headerTitleText ? Math.max(28 * scaleZ, titleFontPx * 1.45 + 10 * scaleZ) : 6 * scaleZ;
      const watchedReserved = showWatchedFooter ? 20 * scaleZ : 0;
      const brandReserved = showBrandFooter ? Math.max(13 * scaleZ, brandFontPx * 1.7 + 4 * scaleZ) : 2 * scaleZ;
      const availGridH = Math.max(120, innerH - titleReserved - watchedReserved - brandReserved);
      const colGapPx = (dense20 ? 3 : dense10 ? 5 : isTop10 ? 18 : isTop20 ? 12 : 9) * scaleZ;
      const rowGapPx = (dense20 ? 3 : dense10 ? 3 : isTop10 ? 11 : isTop20 ? 8 : 5) * scaleZ;
      const cellW = (innerW - colGapPx * (grid.cols - 1)) / grid.cols;
      const maxCellH = (availGridH - rowGapPx * (grid.rows - 1)) / grid.rows;
      const metaReserved = (dense20 ? 22 : dense10 ? 22 : isTop10 ? 36 : isTop20 ? 30 : 26) * scaleZ;
      const maxSlotH = Math.max(18, maxCellH - metaReserved);
      const slotH = Math.min(cellW * (4 / 3), maxSlotH);
      const slotW = slotH * (3 / 4);
      const baseTitleFontPx = (dense20 ? 4.4 : dense10 ? 5.2 : isTop10 ? 9.6 : isTop20 ? 7.8 : 6.5) * scaleZ;
      const labelBlockHeight = Math.ceil(baseTitleFontPx * 2.35);

      return (
        <div
          key={`tpl-${template.id}`}
          className="w-full h-full flex flex-col justify-between p-[1.8%] overflow-hidden"
          style={{ border: `0.75px solid ${theme.slotBorder}` }}
        >
          {/* Title-Only Poster Header (when Top) */}
          {!titleAtBottom && renderPosterTitle('pb-1.5')}

          {/* Grid of Uniform Strict 3:4 Poster Slots */}
          <div
            className="grid flex-1 min-h-0 content-between"
            style={{
              gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`,
              columnGap: `${colGapPx}px`,
              rowGap: `${rowGapPx}px`,
            }}
          >
            {movies.map((movie) => {
              const custom = customizations[movie.id];
              const title = custom?.title || movie.title;
              const year = custom?.year || movie.year;
              const rating = custom?.rating || 0;

              const fitted = fitTwoLineMovieLabel(
                title,
                year,
                cellW,
                baseTitleFontPx,
                (txt, sz) =>
                  measureBrowserTextWidth(txt, bodyFontOption.family, 500, sz)
              );

              return (
                <div
                  key={movie.id}
                  className="flex flex-col items-center justify-center min-w-0 min-h-0"
                >
                  <div className="shrink-0" style={{ width: `${slotW}px` }}>
                    {renderPosterBox(movie, !isTop10 && !isTop20)}
                  </div>

                  {/* Strictly 2 lines max: Line 1 = Title start (or full title), Line 2 = Year (or Title continuation + (Year)) */}
                  <div
                    className="w-full shrink-0 text-center font-medium mt-[2px] flex flex-col items-center justify-center overflow-hidden"
                    style={{
                      fontSize: `${fitted.fontSize}px`,
                      lineHeight: 1.14,
                      height: `${labelBlockHeight}px`,
                    }}
                    title={year ? `${title} (${year})` : title}
                  >
                    <span className="whitespace-nowrap block" style={{ color: theme.textPrimary }}>
                      {fitted.lines[0]}
                    </span>
                    {fitted.lines[1] && (
                      <span
                        className="whitespace-nowrap block"
                        style={{
                          color: fitted.hasInlineYearOnLine2 ? theme.textPrimary : theme.textMuted,
                        }}
                      >
                        {fitted.lines[1]}
                      </span>
                    )}
                  </div>

                  {/* 5 Hollow/Filled Stars */}
                  <div className="shrink-0 mt-[1.5px] leading-none">
                    <StarRatingRow
                      rating={rating}
                      onRate={(r) => onRateSlot(movie.id, r)}
                      strokeColor={theme.starStroke}
                      fillColor={theme.starFill}
                      size={dense20 ? 4.8 : dense10 ? 5.8 : isTop10 ? 11.0 : isTop20 ? 9.0 : 7.4}
                      compact
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Optional Counter Footer + Title (if Bottom) + Always Bottom-Center Brand Watermark */}
          {showWatchedFooter && (
            <div
              className="pt-1 shrink-0 flex items-center justify-center text-[9px] font-mono-tabular tracking-[0.22em] uppercase"
              style={{ color: theme.accent, borderTop: `0.5px solid ${theme.slotBorder}` }}
            >
              <span className="font-semibold">
                {template.counterLabel}: {ratedCount > 0 ? ratedCount : '____'} / {effectiveSlotCount}
              </span>
            </div>
          )}
          {titleAtBottom && renderPosterTitle('pt-1.5')}
          {renderBrandFooter()}
        </div>
      );
    }

    // #7 Custom Top 4 Cinema Ticket Print
    if (template.id === 'top4-ticket') {
      const twoCol = grid.cols === 2;
      return (
        <div
          key={`tpl-${template.id}`}
          className="w-full h-full flex flex-col justify-between p-[2.5%]"
          style={{ border: `1px solid ${theme.slotBorder}` }}
        >
          {!titleAtBottom && renderPosterTitle('pb-2')}

          <div
            className={`flex-1 grid gap-2.5 py-1 ${
              twoCol ? 'grid-cols-2 grid-rows-2' : 'grid-cols-1 grid-rows-4'
            }`}
          >
            {movies.slice(0, 4).map((movie, idx) => {
              const custom = customizations[movie.id];
              const title = custom?.title || movie.title;
              const year = custom?.year || movie.year;
              const director = custom?.director || movie.director;
              const runtime = custom?.runtimeMin || movie.runtimeMin;
              const quote = custom?.quote || movie.quote;
              const rating = custom?.rating || 0;

              return (
                <div
                  key={movie.id}
                  className="relative flex items-stretch p-2.5 min-h-0"
                  style={{
                    backgroundColor: theme.surface,
                    border: `1.2px solid ${theme.border}`,
                  }}
                >
                  <span
                    className="absolute -left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: theme.bg, borderRight: `1.2px solid ${theme.border}` }}
                  />
                  <span
                    className="absolute -right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: theme.bg, borderLeft: `1.2px solid ${theme.border}` }}
                  />

                  <div className={`${twoCol ? 'w-[66px]' : 'w-[74px]'} shrink-0 flex items-center`}>
                    {renderPosterBox(movie)}
                  </div>

                  <div className="flex-1 px-3 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="font-mono-tabular text-[7px] tracking-widest uppercase" style={{ color: theme.accent }}>
                        Admit One · No. 0{idx + 1}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectSlot(movie)}
                        className={`text-left font-display font-bold leading-tight mt-0.5 hover:underline break-words w-full cursor-pointer ${
                          twoCol ? 'text-[13px]' : 'text-[15px]'
                        }`}
                        style={{ color: theme.textPrimary }}
                      >
                        {title}
                      </button>
                      <div className="font-mono-tabular text-[8px] mt-0.5" style={{ color: theme.textMuted }}>
                        Dir. {director} · {year} · {runtime}m
                      </div>
                      <p className="italic text-[8.5px] mt-1 line-clamp-2" style={{ color: theme.textMuted }}>
                        “{quote}”
                      </p>
                    </div>
                    <div className="pt-1 flex items-center">
                      <StarRatingRow
                        rating={rating}
                        onRate={(r) => onRateSlot(movie.id, r)}
                        strokeColor={theme.starStroke}
                        fillColor={theme.starFill}
                        size={twoCol ? 9.5 : 11}
                      />
                    </div>
                  </div>

                  <div
                    className={`${twoCol ? 'w-[54px]' : 'w-[76px]'} shrink-0 pl-2 flex flex-col items-center justify-between border-l border-dashed`}
                    style={{ borderColor: theme.slotBorder }}
                  >
                    <span className="font-mono-tabular text-[6.5px] tracking-widest" style={{ color: theme.textMuted }}>
                      STUB 0{idx + 1}
                    </span>
                    <BarcodeGraphic color={theme.textPrimary} seed={idx + 5} />
                    <span className="font-mono-tabular text-[6.5px]" style={{ color: theme.textMuted }}>
                      ROW A · 0{idx + 1}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center pt-1.5 font-mono-tabular text-[8px] tracking-widest uppercase" style={{ color: theme.textMuted }}>
            {cleanFooterQuote}
          </div>
          {titleAtBottom && renderPosterTitle('pt-1.5')}
          {renderBrandFooter()}
        </div>
      );
    }

    // #8 Custom Top 4 Minimalist Receipt Print
    if (template.id === 'top4-receipt') {
      const twoCol = grid.cols === 2;
      const totalMinutes = movies.slice(0, 4).reduce((sum, m) => {
        return sum + (customizations[m.id]?.runtimeMin || m.runtimeMin);
      }, 0);

      return (
        <div
          key={`tpl-${template.id}`}
          className="w-full h-full flex flex-col justify-between p-[3%] font-mono-tabular"
          style={{ border: `1px solid ${theme.slotBorder}` }}
        >
          {!titleAtBottom && (
            <div className="pb-2.5 border-b border-dashed" style={{ borderColor: theme.border }}>
              {renderPosterTitle()}
            </div>
          )}

          <div
            className={`flex-1 grid gap-3 py-2 items-center ${
              twoCol ? 'grid-cols-2 grid-rows-2' : 'grid-cols-1 grid-rows-4'
            }`}
          >
            {movies.slice(0, 4).map((movie, idx) => {
              const custom = customizations[movie.id];
              const title = custom?.title || movie.title;
              const year = custom?.year || movie.year;
              const director = custom?.director || movie.director;
              const runtime = custom?.runtimeMin || movie.runtimeMin;
              const quote = custom?.quote || movie.quote;
              const rating = custom?.rating || 0;

              return (
                <div
                  key={movie.id}
                  className="flex items-center gap-3 py-2 px-2 border-b h-full"
                  style={{ borderColor: theme.slotBorder }}
                >
                  <div className={`${twoCol ? 'w-[58px]' : 'w-[64px]'} shrink-0`}>{renderPosterBox(movie)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectSlot(movie)}
                        className="text-left font-bold text-[11px] leading-tight hover:underline break-words cursor-pointer"
                        style={{ color: theme.textPrimary }}
                      >
                        0{idx + 1} {title.toUpperCase()}
                      </button>
                      <span className="text-[9.5px] shrink-0 font-semibold" style={{ color: theme.textPrimary }}>
                        {runtime} MIN
                      </span>
                    </div>
                    <div className="text-[8px] mt-0.5" style={{ color: theme.textMuted }}>
                      DIR. {director.toUpperCase()} · {year}
                    </div>
                    <div className="text-[8px] mt-1 line-clamp-1" style={{ color: theme.textMuted }}>
                      NOTE: {quote}
                    </div>
                    <div className="mt-1.5">
                      <StarRatingRow
                        rating={rating}
                        onRate={(r) => onRateSlot(movie.id, r)}
                        strokeColor={theme.starStroke}
                        fillColor={theme.starFill}
                        size={10}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2.5 border-t border-dashed flex flex-col items-center gap-2" style={{ borderColor: theme.border }}>
            <div className="w-full flex items-center justify-between text-[10px] font-bold">
              <span>TOTAL SCREENING RUNTIME</span>
              <span>
                {totalMinutes} MIN ({(totalMinutes / 60).toFixed(1)} HRS)
              </span>
            </div>
            <BarcodeGraphic color={theme.textPrimary} seed={21} />
            <div className="text-[7.5px] tracking-widest uppercase" style={{ color: theme.textMuted }}>
              {cleanFooterQuote}
            </div>
            {titleAtBottom && renderPosterTitle('pt-1')}
            {renderBrandFooter()}
          </div>
        </div>
      );
    }

    // #9 Custom Top 4 Pantone-Style Color Grid
    if (template.id === 'top4-pantone') {
      const fourCol = grid.cols === 4;
      return (
        <div key={`tpl-${template.id}`} className="w-full h-full flex flex-col justify-between p-[2.5%]">
          {!titleAtBottom && (
            <div className="pb-2 border-b" style={{ borderColor: theme.border }}>
              {renderPosterTitle()}
            </div>
          )}

          <div
            className={`grid gap-3.5 flex-1 py-3 ${
              fourCol ? 'grid-cols-4 grid-rows-1' : 'grid-cols-2 grid-rows-2'
            }`}
          >
            {movies.slice(0, 4).map((movie) => {
              const custom = customizations[movie.id];
              const title = custom?.title || movie.title;
              const year = custom?.year || movie.year;
              const director = custom?.director || movie.director;
              const palette = custom?.palette || movie.palette;
              const rating = custom?.rating || 0;

              return (
                <div
                  key={movie.id}
                  className="flex flex-col justify-between p-2.5 min-h-0"
                  style={{
                    backgroundColor: theme.surface,
                    border: `1px solid ${theme.slotBorder}`,
                  }}
                >
                  <div className="flex-1 flex items-center justify-center min-h-0">
                    <div className={`${fourCol ? 'w-full max-w-[135px]' : 'h-full max-h-[175px]'} aspect-[3/4]`}>
                      {renderPosterBox(movie)}
                    </div>
                  </div>
                  <div className="pt-2">
                    <div className="grid grid-cols-3 gap-1">
                      {palette.map((hex, hIdx) => (
                        <div key={hIdx} className="flex flex-col items-center">
                          <div className="w-full h-3 border border-black/10" style={{ backgroundColor: hex }} />
                          <span className="font-mono-tabular text-[6px] mt-0.5" style={{ color: theme.textMuted }}>
                            {hex.toUpperCase()}
                          </span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectSlot(movie)}
                      className="text-left font-bold text-[9.5px] leading-tight mt-1.5 w-full hover:underline break-words cursor-pointer"
                      style={{ color: theme.textPrimary }}
                    >
                      {title}
                    </button>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-[7px]" style={{ color: theme.textMuted }}>
                        {director} · {year}
                      </span>
                      <StarRatingRow
                        rating={rating}
                        onRate={(r) => onRateSlot(movie.id, r)}
                        strokeColor={theme.starStroke}
                        fillColor={theme.starFill}
                        size={8}
                        compact
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center font-mono-tabular text-[8px] tracking-widest uppercase" style={{ color: theme.textMuted }}>
            {cleanFooterQuote}
          </div>
          {titleAtBottom && renderPosterTitle('pt-1.5')}
          {renderBrandFooter()}
        </div>
      );
    }

    // #10 Custom Top 10 35mm Film Strip Poster
    if (template.id === 'top10-filmstrip') {
      const stripRows = grid.rows;
      const framesPerStrip = grid.cols;

      return (
        <div
          key={`tpl-${template.id}`}
          className="w-full h-full flex flex-col justify-between p-[2%]"
          style={{ border: `0.75px solid ${theme.slotBorder}` }}
        >
          {!titleAtBottom && renderPosterTitle('pb-1.5')}

          <div className="flex-1 flex flex-col justify-center gap-2.5 min-h-0">
            {Array.from({ length: stripRows }).map((_, stripIdx) => (
              <div
                key={stripIdx}
                className="flex flex-col justify-between px-3 py-1.5 flex-1 min-h-0"
                style={{
                  backgroundColor: theme.surface,
                  border: `1.2px solid ${theme.border}`,
                }}
              >
                <div className="flex justify-between px-1 pb-1">
                  {Array.from({ length: framesPerStrip === 2 ? 16 : 26 }).map((__, i) => (
                    <span
                      key={i}
                      className="w-2.5 h-1.5 rounded-[1.5px]"
                      style={{ backgroundColor: theme.bg, border: `0.5px solid ${theme.slotBorder}` }}
                    />
                  ))}
                </div>

                <div
                  className="grid gap-3 py-0.5 flex-1 min-h-0"
                  style={{
                    gridTemplateColumns: `repeat(${framesPerStrip}, minmax(0, 1fr))`,
                    gridTemplateRows: 'minmax(0, 1fr)',
                  }}
                >
                  {movies
                    .slice(stripIdx * framesPerStrip, stripIdx * framesPerStrip + framesPerStrip)
                    .map((movie) => {
                      const custom = customizations[movie.id];
                      const title = custom?.title || movie.title;
                      const year = custom?.year || movie.year;
                      const rating = custom?.rating || 0;
                      const filmstripCellW = Math.max(
                        40,
                        (sheetWidthPx * 0.86 - 12 * (framesPerStrip - 1)) / framesPerStrip
                      );
                      const fitted = fitTwoLineMovieLabel(
                        title,
                        year,
                        filmstripCellW,
                        6.8 * (zoomPercent / 100),
                        (txt, sz) =>
                          measureBrowserTextWidth(txt, bodyFontOption.family, 600, sz)
                      );
                      return (
                        <div key={movie.id} className="flex flex-col items-center min-w-0 min-h-0 h-full overflow-hidden">
                          <div
                            className="w-full flex-1 min-h-0 flex items-center justify-center"
                            style={{ containerType: 'size' }}
                          >
                            <div
                              style={{
                                width: 'min(100cqw, calc(100cqh * 0.75))',
                                height: 'min(100cqh, calc(100cqw * 4 / 3))',
                              }}
                            >
                              {renderPosterBox(movie)}
                            </div>
                          </div>
                          <div
                            className="w-full shrink-0 text-center font-semibold mt-1 flex flex-col items-center justify-center overflow-hidden"
                            style={{
                              fontSize: `${fitted.fontSize}px`,
                              lineHeight: 1.14,
                              height: `${Math.ceil(6.8 * (zoomPercent / 100) * 2.35)}px`,
                            }}
                            title={year ? `${title} (${year})` : title}
                          >
                            <span className="whitespace-nowrap block" style={{ color: theme.textPrimary }}>
                              {fitted.lines[0]}
                            </span>
                            {fitted.lines[1] && (
                              <span
                                className="whitespace-nowrap block"
                                style={{
                                  color: fitted.hasInlineYearOnLine2 ? theme.textPrimary : theme.textMuted,
                                }}
                              >
                                {fitted.lines[1]}
                              </span>
                            )}
                          </div>
                          <div className="shrink-0 mt-0.5">
                            <StarRatingRow
                              rating={rating}
                              onRate={(r) => onRateSlot(movie.id, r)}
                              strokeColor={theme.starStroke}
                              fillColor={theme.starFill}
                              size={7.5}
                              compact
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>

                <div className="flex justify-between px-1 pt-1">
                  {Array.from({ length: framesPerStrip === 2 ? 16 : 26 }).map((__, i) => (
                    <span
                      key={i}
                      className="w-2.5 h-1.5 rounded-[1.5px]"
                      style={{ backgroundColor: theme.bg, border: `0.5px solid ${theme.slotBorder}` }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {showWatchedFooter && (
            <div className="text-center pt-1 font-mono-tabular text-[8px] tracking-widest uppercase" style={{ color: theme.accent }}>
              {cleanFooterQuote} · {ratedCount} / {effectiveSlotCount}
            </div>
          )}
          {titleAtBottom && renderPosterTitle('pt-1.5')}
          {renderBrandFooter()}
        </div>
      );
    }

    // #11 Printable Movie Review Log Sheet
    if (template.id === 'review-log-a4') {
      const twoCol = grid.cols === 2;
      return (
        <div key={`tpl-${template.id}`} className="w-full h-full flex flex-col justify-between p-[2.5%]" style={{ border: `0.75px solid ${theme.slotBorder}` }}>
          {!titleAtBottom && renderPosterTitle('pb-2')}

          <div
            className={`flex-1 grid gap-1.5 py-1 ${
              twoCol ? 'grid-cols-2 grid-rows-6' : 'grid-cols-1 grid-rows-12'
            }`}
          >
            {movies.slice(0, 12).map((movie, idx) => {
              const custom = customizations[movie.id];
              const showText = slotMode === 'custom-art' || Boolean(custom?.title) || (custom?.rating || 0) > 0;
              const title = custom?.title || (showText ? movie.title : '');
              const year = custom?.year || (showText ? movie.year : '');
              const director = custom?.director || (showText ? movie.director : '');
              const quote = custom?.quote || (showText ? movie.quote : '');
              const rating = custom?.rating || 0;

              return (
                <div
                  key={movie.id}
                  onClick={() => onSelectSlot(movie)}
                  className="flex items-center justify-between gap-2.5 px-2.5 py-1 cursor-pointer hover:brightness-[0.98] transition-all"
                  style={{
                    backgroundColor: theme.slotBg,
                    border: `0.8px solid ${selectedSlotId === movie.id ? '#C99A2E' : theme.slotBorder}`,
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="font-mono-tabular text-[9px] font-semibold shrink-0" style={{ color: theme.accent }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-semibold leading-tight" style={{ color: theme.textPrimary }}>
                        {title || 'Film Title: ________________________________'}
                      </div>
                      <div className="text-[7.5px]" style={{ color: theme.textMuted }}>
                        {director
                          ? `${year} · Dir. ${director} · ${quote}`
                          : 'Year · Director · Watch Date · Favorite Scene Notes'}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <StarRatingRow
                      rating={rating}
                      onRate={(r) => onRateSlot(movie.id, r)}
                      strokeColor={theme.starStroke}
                      fillColor={theme.starFill}
                      size={10}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center pt-1 font-mono-tabular text-[7.5px] tracking-widest uppercase" style={{ color: theme.textMuted }}>
            {ratedCount} / 12 Entries Rated
          </div>
          {titleAtBottom && renderPosterTitle('pt-1.5')}
          {renderBrandFooter()}
        </div>
      );
    }

    // #12 Printable Movie Night Ticket Set (4 Cut-Out VIP Passes)
    const twoCol = grid.cols === 2;
    return (
      <div key={`tpl-${template.id}`} className="w-full h-full flex flex-col justify-between p-[2.5%]">
        {!titleAtBottom && renderPosterTitle('pb-2')}

        <div
          className={`flex-1 grid gap-2.5 py-1 ${
            twoCol ? 'grid-cols-2 grid-rows-2' : 'grid-cols-1 grid-rows-4'
          }`}
        >
          {passes.map((pass, idx) => (
            <div
              key={pass.id}
              onClick={() => onSelectPass(pass)}
              className="flex items-stretch p-3 cursor-pointer transition-all hover:brightness-[0.99]"
              style={{
                backgroundColor: theme.slotBg,
                border: `1.5px dashed ${theme.border}`,
              }}
            >
              <div className="flex-1 flex flex-col justify-between pr-2.5 min-w-0">
                <div>
                  <div className="flex items-center gap-2 font-mono-tabular text-[7.5px] tracking-widest uppercase" style={{ color: theme.accent }}>
                    <Scissors size={10} />
                    <span>{pass.admitLabel}</span>
                  </div>
                  <div className="font-display font-bold text-[14px] mt-0.5" style={{ color: theme.textPrimary }}>
                    {pass.passType}
                  </div>
                </div>
                <div className="space-y-0.5 text-[8px]" style={{ color: theme.textMuted }}>
                  <div>
                    <strong style={{ color: theme.textPrimary }}>Film:</strong>{' '}
                    {slotMode === 'blank' ? '______________________' : pass.film}
                  </div>
                  <div>
                    <strong style={{ color: theme.textPrimary }}>Date:</strong>{' '}
                    {slotMode === 'blank' ? '____________' : `${pass.date} · ${pass.snacks}`}
                  </div>
                </div>
                <div className="pt-1 flex items-center gap-2">
                  <StarRatingRow
                    rating={pass.rating}
                    onRate={(r) => onRatePass(pass.id, r)}
                    strokeColor={theme.starStroke}
                    fillColor={theme.starFill}
                    size={10}
                  />
                </div>
              </div>

              <div
                className={`${twoCol ? 'w-[72px]' : 'w-[100px]'} shrink-0 pl-2.5 flex flex-col items-center justify-between border-l border-dashed`}
                style={{ borderColor: theme.slotBorder }}
              >
                <span className="font-mono-tabular text-[7px] font-bold" style={{ color: theme.accent }}>
                  VIP PASS
                </span>
                <BarcodeGraphic color={theme.textPrimary} seed={idx + 12} />
                <span className="font-mono-tabular text-[6.5px]" style={{ color: theme.textMuted }}>
                  {pass.code}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center pt-1 font-mono-tabular text-[7.5px] tracking-widest uppercase" style={{ color: theme.textMuted }}>
          Every Screening Leaves a Mark
        </div>
        {titleAtBottom && renderPosterTitle('pt-1.5')}
        {renderBrandFooter()}
      </div>
    );
  }
};
