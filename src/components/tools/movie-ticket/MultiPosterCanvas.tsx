'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Loader2,
  Printer,
  Save,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FILTER_PRESETS } from '@/lib/tools/movie-ticket/data/templates';
import {
  renderMultiPosterToCanvas,
  SlotBoundingBox,
} from '@/lib/tools/movie-ticket/engine/multiPosterRenderer';
import {
  MultiPosterDocument,
  TicketFilterId,
} from '@/lib/tools/movie-ticket/types';
import {
  normalizeUnifiedRatioId,
  resolvePosterDimensions,
} from '@/lib/tools/poster-dimensions';
import {
  exportCanvasSourceAs300DpiPng,
  exportCanvasSourceAsMockupJpeg72,
  registerPosterMockupExporter,
} from '@/lib/tools/poster-export';

interface MultiPosterCanvasProps {
  doc: MultiPosterDocument;
  selectedSlotIndex: number;
  onSelectSlot: (index: number) => void;
  onSelectFilter: (filterId: TicketFilterId, defaultSoftness: number) => void;
  onSave: () => void;
  onCopy: () => void;
  onPrint: () => void;
}

export function MultiPosterCanvas({
  doc,
  selectedSlotIndex,
  onSelectSlot,
  onSelectFilter,
  onSave,
  onCopy,
  onPrint,
}: MultiPosterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [boxes, setBoxes] = useState<SlotBoundingBox[]>([]);
  const [exporting, setExporting] = useState(false);

  const ratioId = normalizeUnifiedRatioId(doc.settings.ratioId || doc.settings.aspectRatio);
  const orientation =
    doc.settings.orientation ||
    (ratioId === '1:1' ? 'square' : doc.settings.aspectRatio === '16:10' ? 'landscape' : 'portrait');
  const posterDims = resolvePosterDimensions(
    ratioId,
    orientation,
    doc.settings.customWidthIn ?? 40,
    doc.settings.customHeightIn ?? 53.33
  );

  useEffect(() => {
    let active = true;
    const canvas = canvasRef.current;
    if (!canvas) return;

    document.fonts.ready.then(() => {
      if (!active) return;
      const computedBoxes = renderMultiPosterToCanvas(canvas, doc, 1.5, selectedSlotIndex);
      setBoxes(computedBoxes);
    });

    return () => {
      active = false;
    };
  }, [doc, selectedSlotIndex]);

  useEffect(() => {
    return registerPosterMockupExporter(async () => {
      const off = document.createElement('canvas');
      renderMultiPosterToCanvas(off, doc, 2, -1);
      const dataUrl = await exportCanvasSourceAsMockupJpeg72(
        off,
        posterDims,
        0.92,
        doc.settings.backdropColor || '#ECE8DF'
      );
      off.width = 0;
      off.height = 0;
      return dataUrl;
    });
  }, [doc, posterDims]);

  const handleDownload300Dpi = async () => {
    setExporting(true);
    try {
      const off = document.createElement('canvas');
      renderMultiPosterToCanvas(off, doc, 3, -1);
      await exportCanvasSourceAs300DpiPng(
        off,
        off.width,
        off.height,
        posterDims,
        `ticket-collage-${posterDims.widthIn}x${posterDims.heightIn}in-300dpi.png`
      );
      off.width = 0;
      off.height = 0;
    } finally {
      setExporting(false);
    }
  };

  const handleZoomIn = () => setScale((s) => Math.min(2, s + 0.15));
  const handleZoomOut = () => setScale((s) => Math.max(0.6, s - 0.15));
  const handleResetZoom = () => setScale(1);

  // Handle clicking directly on a slot in the canvas
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || boxes.length === 0) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * (canvas.width / 1.5);
    const clickY = ((e.clientY - rect.top) / rect.height) * (canvas.height / 1.5);

    for (const box of boxes) {
      if (
        clickX >= box.x &&
        clickX <= box.x + box.w &&
        clickY >= box.y &&
        clickY <= box.y + box.h
      ) {
        onSelectSlot(box.index);
        return;
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#131316] rounded-xl border border-zinc-800/80 overflow-hidden shadow-2xl">
      {/* Top stage toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-zinc-800/80 bg-[#151519] text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-zinc-300 uppercase tracking-wider text-[11px]">
            Multi-Poster Canvas
          </span>
          <span className="text-zinc-600">·</span>
          <span className="text-zinc-400">
            {doc.slots.length} items ·{' '}
            <span className="text-zinc-200 font-mono tabular-nums">
              {posterDims.widthIn}&quot; × {posterDims.heightIn}&quot; · 300 DPI
            </span>
          </span>
        </div>

        {/* Right action controls */}
        <div className="flex items-center gap-2">
          {/* Zoom controls */}
          <div className="flex items-center bg-[#0D0D0F] border border-zinc-800/80 rounded-md p-0.5">
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1 text-zinc-400 hover:text-zinc-100 rounded hover:bg-zinc-800/60 transition-colors cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              className="px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 hover:text-zinc-100 cursor-pointer"
              title="Reset zoom"
            >
              {Math.round(scale * 100)}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1 text-zinc-400 hover:text-zinc-100 rounded hover:bg-zinc-800/60 transition-colors cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleDownload300Dpi()}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-white bg-[#F1641E] hover:bg-[#D95314] rounded-md font-semibold transition-colors cursor-pointer disabled:opacity-60"
            title="Download full-size 300 DPI PNG"
          >
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>{exporting ? '...' : '300 DPI'}</span>
          </button>

          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-zinc-300 hover:text-zinc-100 bg-[#0D0D0F] hover:bg-zinc-800/70 border border-zinc-800/80 rounded-md transition-colors cursor-pointer"
            title="Copy high-res poster to clipboard"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-zinc-300 hover:text-zinc-100 bg-[#0D0D0F] hover:bg-zinc-800/70 border border-zinc-800/80 rounded-md transition-colors cursor-pointer"
            title="Print poster"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            className="inline-flex items-center gap-1.5 px-3 py-1 font-semibold text-zinc-950 bg-amber-400 hover:bg-amber-300 rounded-md transition-colors cursor-pointer"
            title="Save multi-poster to collection"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Canvas viewport */}
      <div
        ref={containerRef}
        className="flex-1 relative overflow-auto p-6 flex items-center justify-center bg-checkerboard"
      >
        <div
          style={{ transform: `scale(${scale})`, transformOrigin: 'center center' }}
          className="transition-transform duration-100 ease-out relative group"
        >
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            data-poster-width-in={posterDims.widthIn}
            data-poster-height-in={posterDims.heightIn}
            className="max-h-[68vh] w-auto max-w-full rounded shadow-2xl cursor-pointer ring-1 ring-zinc-800/50"
            title="Click on any ticket to edit it"
          />

          {/* Slot indicator overlay pill */}
          <div className="absolute top-3 left-3 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity bg-black/75 backdrop-blur-xs text-[11px] font-mono text-zinc-300 px-2 py-1 rounded border border-zinc-700/60">
            Click any ticket to edit · Slot {selectedSlotIndex + 1} active
          </div>
        </div>
      </div>

      {/* Quick Filter Strip */}
      <div className="px-4 py-2 border-t border-zinc-800/80 bg-[#111114] flex items-center justify-between gap-3 text-xs">
        <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider shrink-0">
          Analog Grade
        </span>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {FILTER_PRESETS.map((fp) => {
            const isActive = (doc.settings.filter ?? 'none') === fp.id;
            return (
              <button
                key={fp.id}
                type="button"
                onClick={() => onSelectFilter(fp.id, fp.defaultSoftness)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-colors shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-xs'
                    : 'bg-[#18181C] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80 border border-zinc-800/70'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/30"
                  style={{ backgroundColor: fp.swatchBg }}
                />
                <span>{fp.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
