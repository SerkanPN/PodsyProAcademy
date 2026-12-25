'use client';

import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  Loader2,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  Square,
} from 'lucide-react';
import {
  clampInches,
  formatInches,
  MAX_CUSTOM_INCHES,
  MIN_CUSTOM_INCHES,
  POSTER_SIZE_COPY,
  resolvePosterDimensions,
  UNIFIED_POSTER_RATIOS,
  type PosterOrientation,
  type PosterSizeLocale,
  type ResolvedPosterDimensions,
  type UnifiedPosterRatioId,
} from '@/lib/tools/poster-dimensions';
import { exportBestActivePoster } from '@/lib/tools/poster-export';

const EXTRA_EXPORT_COPY: Record<
  PosterSizeLocale,
  {
    moreExports: string;
    pdf: string;
    svg: string;
    copy: string;
    copied: string;
    print: string;
    failed: string;
  }
> = {
  en: {
    moreExports: 'More Print & Share Formats',
    pdf: 'PDF',
    svg: 'SVG',
    copy: 'Copy',
    copied: 'Copied',
    print: 'Print',
    failed: 'Export failed. Please try again.',
  },
  tr: {
    moreExports: 'Ek Baskı & Paylaşım Formatları',
    pdf: 'PDF',
    svg: 'SVG',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    print: 'Yazdır',
    failed: 'Dışa aktarma başarısız oldu. Tekrar deneyin.',
  },
  id: {
    moreExports: 'Format Cetak & Bagikan Lainnya',
    pdf: 'PDF',
    svg: 'SVG',
    copy: 'Salin',
    copied: 'Tersalin',
    print: 'Cetak',
    failed: 'Ekspor gagal. Silakan coba lagi.',
  },
};

interface PosterSizeControlsProps {
  locale?: PosterSizeLocale;
  theme?: 'dark' | 'light';
  orientation: PosterOrientation;
  ratioId: UnifiedPosterRatioId;
  customWidthIn: number;
  customHeightIn: number;
  onOrientationChange: (next: PosterOrientation) => void;
  onRatioChange: (next: UnifiedPosterRatioId) => void;
  onCustomSizeChange: (widthIn: number, heightIn: number) => void;
  onDownloadPng?: (dims: ResolvedPosterDimensions) => void | Promise<void>;
  onDownloadJpeg?: (dims: ResolvedPosterDimensions) => void | Promise<void>;
  onExportPdf?: (dims: ResolvedPosterDimensions) => void | Promise<void>;
  onExportSvg?: (dims: ResolvedPosterDimensions) => void | Promise<void>;
  onCopyImage?: (dims: ResolvedPosterDimensions) => boolean | void | Promise<boolean | void>;
  showExtraExports?: boolean;
  exportFilenamePrefix?: string;
  exporting?: boolean;
  exportProgress?: number | null;
  compact?: boolean;
}

export function PosterSizeControls({
  locale = 'en',
  theme = 'dark',
  orientation,
  ratioId,
  customWidthIn,
  customHeightIn,
  onOrientationChange,
  onRatioChange,
  onCustomSizeChange,
  onDownloadPng,
  onDownloadJpeg,
  onExportPdf,
  onExportSvg,
  onCopyImage,
  showExtraExports = true,
  exportFilenamePrefix = 'poster',
  exporting = false,
  exportProgress = null,
  compact = false,
}: PosterSizeControlsProps) {
  const safeLocale: PosterSizeLocale =
    locale === 'tr' || locale === 'id' ? locale : 'en';
  const c = POSTER_SIZE_COPY[safeLocale];
  const ec = EXTRA_EXPORT_COPY[safeLocale];
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [busyFormat, setBusyFormat] = useState<'pdf' | 'svg' | 'clipboard' | null>(null);
  const [copiedOk, setCopiedOk] = useState(false);
  const [exportErr, setExportErr] = useState<string | null>(null);

  const dims = resolvePosterDimensions(
    ratioId,
    orientation,
    customWidthIn,
    customHeightIn
  );

  const isLight = theme === 'light';
  const wrapClass = isLight
    ? 'rounded-xl border border-neutral-200 bg-neutral-50/90 text-neutral-900'
    : 'rounded-xl border border-white/10 bg-neutral-900/70 text-neutral-100';
  const labelClass = isLight
    ? 'text-[10px] font-bold uppercase tracking-wider text-neutral-500'
    : 'text-[10px] font-bold uppercase tracking-wider text-neutral-400';
  const btnIdleClass = isLight
    ? 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-neutral-900'
    : 'border-white/10 bg-neutral-950/70 text-neutral-300 hover:border-white/25 hover:text-white';
  const btnActiveClass = 'border-[#F1641E] bg-[#F1641E] text-white';
  const inputClass = isLight
    ? 'w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-[#F1641E] focus:outline-none'
    : 'w-full rounded-lg border border-white/15 bg-neutral-950 px-2.5 py-1.5 text-xs font-medium text-white focus:border-[#F1641E] focus:outline-none';
  const summaryClass = isLight
    ? 'rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-[11px] text-neutral-700'
    : 'rounded-lg border border-white/10 bg-neutral-950/80 px-2.5 py-2 text-[11px] text-neutral-300';

  const handleOrientClick = (next: PosterOrientation) => {
    onOrientationChange(next);
    if (ratioId === 'custom') {
      if (next === 'square') {
        const side = Math.min(customWidthIn, customHeightIn);
        onCustomSizeChange(side, side);
      } else if (next === 'portrait' && customWidthIn > customHeightIn) {
        onCustomSizeChange(customHeightIn, customWidthIn);
      } else if (next === 'landscape' && customHeightIn > customWidthIn) {
        onCustomSizeChange(customHeightIn, customWidthIn);
      }
    }
  };

  const handleRatioSelect = (next: UnifiedPosterRatioId) => {
    onRatioChange(next);
    if (next === 'custom') {
      onCustomSizeChange(dims.widthIn, dims.heightIn);
    } else if (next === '1:1') {
      onOrientationChange('square');
    } else if (orientation === 'square') {
      onOrientationChange('portrait');
    }
  };

  const handleWidthInput = (raw: string) => {
    const val = parseFloat(raw);
    if (!Number.isFinite(val)) return;
    const clamped = clampInches(val, customWidthIn);
    if (orientation === 'square') {
      onCustomSizeChange(clamped, clamped);
    } else {
      onCustomSizeChange(clamped, customHeightIn);
    }
  };

  const handleHeightInput = (raw: string) => {
    const val = parseFloat(raw);
    if (!Number.isFinite(val)) return;
    const clamped = clampInches(val, customHeightIn);
    if (orientation === 'square') {
      onCustomSizeChange(clamped, clamped);
    } else {
      onCustomSizeChange(customWidthIn, clamped);
    }
  };

  const runExtraExport = async (format: 'pdf' | 'svg' | 'clipboard' | 'print') => {
    setExportErr(null);
    if (format === 'print') {
      await exportBestActivePoster(null, 'print', dims, exportFilenamePrefix);
      return;
    }

    setBusyFormat(format);
    try {
      const studioRoot =
        rootRef.current?.closest<HTMLElement>('[data-tool-studio-root="1"]') ||
        (typeof document !== 'undefined' ? document.body : null);

      if (format === 'pdf' && onExportPdf) {
        await onExportPdf(dims);
      } else if (format === 'svg' && onExportSvg) {
        await onExportSvg(dims);
      } else if (format === 'clipboard' && onCopyImage) {
        const res = await onCopyImage(dims);
        if (res === false) {
          setExportErr(ec.failed);
          return;
        }
        setCopiedOk(true);
        setTimeout(() => setCopiedOk(false), 1800);
      } else {
        const ok = await exportBestActivePoster(
          studioRoot,
          format,
          dims,
          exportFilenamePrefix
        );
        if (!ok) {
          setExportErr(ec.failed);
          return;
        }
        if (format === 'clipboard') {
          setCopiedOk(true);
          setTimeout(() => setCopiedOk(false), 1800);
        }
      }
    } catch {
      setExportErr(ec.failed);
    } finally {
      setBusyFormat(null);
    }
  };

  const anyBusy = exporting || busyFormat !== null;

  return (
    <div
      ref={rootRef}
      className={`${wrapClass} ${compact ? 'space-y-2.5 p-2.5' : 'space-y-3 p-3'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={labelClass}>{c.sectionTitle}</span>
        <span className="font-mono text-[10px] tabular-nums opacity-70">
          {dims.ratioLabel}
        </span>
      </div>

      {/* 3-Way Orientation */}
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'portrait', label: c.portrait, Icon: RectangleVertical },
            { id: 'landscape', label: c.landscape, Icon: RectangleHorizontal },
            { id: 'square', label: c.square, Icon: Square },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = orientation === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleOrientClick(id)}
              className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                active ? btnActiveClass : btnIdleClass
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Unified Aspect Ratio Catalog + Custom */}
      <div className="space-y-1">
        <label className={labelClass}>{c.ratioLabel}</label>
        <select
          value={ratioId}
          onChange={(e) => handleRatioSelect(e.target.value as UnifiedPosterRatioId)}
          className={inputClass}
        >
          {UNIFIED_POSTER_RATIOS.map((preset) => {
            const pDims = resolvePosterDimensions(
              preset.id,
              preset.id === '1:1' ? 'square' : orientation === 'square' ? 'portrait' : orientation
            );
            return (
              <option key={preset.id} value={preset.id}>
                {preset.shortLabel} ({formatInches(pDims.widthIn)} × {formatInches(pDims.heightIn)}) — {preset.sizesNote}
              </option>
            );
          })}
          <option value="custom">{c.customOption}</option>
        </select>
      </div>

      {/* Custom Inch Inputs */}
      {ratioId === 'custom' && (
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className={labelClass}>{c.widthInLabel}</label>
            <input
              type="number"
              min={MIN_CUSTOM_INCHES}
              max={MAX_CUSTOM_INCHES}
              step={0.5}
              value={customWidthIn}
              onChange={(e) => handleWidthInput(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
          <div className="space-y-1">
            <label className={labelClass}>{c.heightInLabel}</label>
            <input
              type="number"
              min={MIN_CUSTOM_INCHES}
              max={MAX_CUSTOM_INCHES}
              step={0.5}
              value={customHeightIn}
              onChange={(e) => handleHeightInput(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
        </div>
      )}

      {/* Readout Summary */}
      <div className={summaryClass}>
        <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
          <span className="font-semibold">
            {formatInches(dims.widthIn)} × {formatInches(dims.heightIn)}
          </span>
          <span className="opacity-70">
            {dims.widthCm} × {dims.heightCm} cm
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] opacity-80">
          <span className="font-mono tabular-nums">
            {dims.px300.w.toLocaleString()} × {dims.px300.h.toLocaleString()} px · 300 DPI
          </span>
        </div>
        <div className="mt-0.5 text-[10px] opacity-65">
          {ratioId === 'custom' ? c.mockupNote : `${c.minEdgeNote} · ${c.mockupNote}`}
        </div>
      </div>

      {/* Real-Size 300 DPI Download Buttons */}
      {(onDownloadPng || onDownloadJpeg) && (
        <div className={`grid gap-1.5 ${onDownloadPng && onDownloadJpeg ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {onDownloadPng && (
            <button
              type="button"
              disabled={anyBusy}
              onClick={() => onDownloadPng(dims)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] px-2.5 py-2 text-[11px] font-bold text-white transition hover:bg-[#D95314] disabled:opacity-60"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>
                {exporting
                  ? exportProgress !== null
                    ? `${exportProgress}%`
                    : c.exporting
                  : c.downloadPng}
              </span>
            </button>
          )}
          {onDownloadJpeg && (
            <button
              type="button"
              disabled={anyBusy}
              onClick={() => onDownloadJpeg(dims)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-bold transition disabled:opacity-60 ${btnIdleClass}`}
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>{exporting ? c.exporting : c.downloadJpeg}</span>
            </button>
          )}
        </div>
      )}

      {/* Shared Extra Export Suite: PDF, SVG, Copy, Print */}
      {showExtraExports && (
        <div className="space-y-1">
          <div className={labelClass}>{ec.moreExports}</div>
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              disabled={anyBusy}
              title="PDF"
              onClick={() => runExtraExport('pdf')}
              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition disabled:opacity-60 ${btnIdleClass}`}
            >
              {busyFormat === 'pdf' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <FileText className="h-3 w-3 shrink-0" />
              )}
              <span>{ec.pdf}</span>
            </button>
            <button
              type="button"
              disabled={anyBusy}
              title="SVG"
              onClick={() => runExtraExport('svg')}
              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition disabled:opacity-60 ${btnIdleClass}`}
            >
              {busyFormat === 'svg' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <FileCode2 className="h-3 w-3 shrink-0" />
              )}
              <span>{ec.svg}</span>
            </button>
            <button
              type="button"
              disabled={anyBusy}
              title={ec.copy}
              onClick={() => runExtraExport('clipboard')}
              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition disabled:opacity-60 ${btnIdleClass}`}
            >
              {busyFormat === 'clipboard' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : copiedOk ? (
                <Check className="h-3 w-3 shrink-0 text-emerald-500" />
              ) : (
                <Copy className="h-3 w-3 shrink-0" />
              )}
              <span className="truncate">{copiedOk ? ec.copied : ec.copy}</span>
            </button>
            <button
              type="button"
              disabled={anyBusy}
              title={ec.print}
              onClick={() => runExtraExport('print')}
              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition disabled:opacity-60 ${btnIdleClass}`}
            >
              <Printer className="h-3 w-3 shrink-0" />
              <span>{ec.print}</span>
            </button>
          </div>
          {exportErr && (
            <div className="text-[10px] font-medium text-amber-500">{exportErr}</div>
          )}
        </div>
      )}
    </div>
  );
}
