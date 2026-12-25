'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Grid3x3,
  LayoutGrid,
  Maximize2,
  Redo2,
  RotateCcw,
  Ruler,
  Scan,
  Square,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { computePreviewBox, resolvePosterDimensions } from '@/lib/tools/poster-dimensions';
import { STUDIO_FRAME_OPTIONS } from './studio-presets';
import { preloadDocumentImages, renderStudioPoster } from './studio-renderer';
import type { StudioDocument, StudioLayer } from './studio-types';
import type { StudioCopy } from './studio-copy';
import { clamp, rgbToHex } from './studio-utils';

interface StudioCanvasStageProps {
  doc: StudioDocument;
  copy: StudioCopy;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  selectedLayerIds: string[];
  onSelectLayers: (ids: string[]) => void;
  onUpdateLayer: (id: string, patch: Partial<StudioLayer>, recordHistory?: boolean) => void;
  onPatchView: (patch: Partial<StudioDocument['view']>) => void;
  onToggleMultiSlot: (enabled: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  eyedropperActive: boolean;
  onEyedropperPick: (hex: string) => void;
  onEyedropperCancel: () => void;
}

type DragMode =
  | { kind: 'move'; layerId: string; startX: number; startY: number; origX: number; origY: number }
  | { kind: 'rotate'; layerId: string; cx: number; cy: number; startAngle: number; origRot: number }
  | {
      kind: 'resize';
      layerId: string;
      handle: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    };

export function StudioCanvasStage({
  doc,
  copy,
  canvasRef,
  selectedLayerIds,
  onSelectLayers,
  onUpdateLayer,
  onPatchView,
  onToggleMultiSlot,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  eyedropperActive,
  onEyedropperPick,
  onEyedropperCancel,
}: StudioCanvasStageProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 720, h: 680 });
  const [drag, setDrag] = useState<DragMode | null>(null);
  const [snapLine, setSnapLine] = useState<{ x?: number; y?: number }>({});
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const renderTokenRef = useRef(0);

  const dims = resolvePosterDimensions(
    doc.ratioId,
    doc.orientation,
    doc.customWidthIn,
    doc.customHeightIn
  );

  // Measure available stage area cleanly
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 120 && rect.height > 120) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const maxW = Math.max(260, stageSize.w - (doc.view.showRulers ? 104 : 76));
  const maxH = Math.max(280, stageSize.h - 110);
  const baseBox = computePreviewBox(dims.aspectRatio, maxW, maxH);
  const displayW = Math.round(baseBox.w * clamp(doc.view.zoom || 1, 0.3, 3));
  const displayH = Math.round(baseBox.h * clamp(doc.view.zoom || 1, 0.3, 3));

  // Crisp HiDPI Canvas 2D render with race-safe generation token (never duplicates!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const token = ++renderTokenRef.current;

    const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    const renderW = Math.max(300, Math.round(baseBox.w * dpr));
    const renderH = Math.max(300, Math.round(baseBox.h * dpr));

    let cancelled = false;
    (async () => {
      const images = await preloadDocumentImages(doc);
      if (cancelled || token !== renderTokenRef.current) return;
      if (canvas.width !== renderW || canvas.height !== renderH) {
        canvas.width = renderW;
        canvas.height = renderH;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderStudioPoster(ctx, renderW, renderH, doc, images);
    })();

    return () => {
      cancelled = true;
    };
  }, [doc, baseBox.w, baseBox.h, canvasRef]);

  // Pointer drag / resize / rotate handlers
  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      if (drag.kind === 'move') {
        const dxPct = ((e.clientX - drag.startX) / displayW) * 100;
        const dyPct = ((e.clientY - drag.startY) / displayH) * 100;
        let nx = clamp(drag.origX + dxPct, -20, 120);
        let ny = clamp(drag.origY + dyPct, -20, 120);
        const snap: { x?: number; y?: number } = {};
        if (doc.view.snapEnabled) {
          for (const target of [25, 33.33, 50, 66.67, 75]) {
            if (Math.abs(nx - target) < 1.6) {
              nx = target;
              snap.x = target;
            }
            if (Math.abs(ny - target) < 1.6) {
              ny = target;
              snap.y = target;
            }
          }
        }
        setSnapLine(snap);
        onUpdateLayer(drag.layerId, { x: Number(nx.toFixed(2)), y: Number(ny.toFixed(2)) }, false);
      } else if (drag.kind === 'rotate') {
        const cur = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
        let deg = drag.origRot + ((cur - drag.startAngle) * 180) / Math.PI;
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        onUpdateLayer(drag.layerId, { rotation: Math.round(deg) }, false);
      } else if (drag.kind === 'resize') {
        const dxPct = ((e.clientX - drag.startX) / displayW) * 100;
        const dyPct = ((e.clientY - drag.startY) / displayH) * 100;
        let nw = drag.origW;
        let nh = drag.origH;
        let nx = drag.origX;
        let ny = drag.origY;
        if (drag.handle.includes('e')) { nw = clamp(drag.origW + dxPct, 3, 120); nx = drag.origX + (nw - drag.origW) / 2; }
        if (drag.handle.includes('w')) { nw = clamp(drag.origW - dxPct, 3, 120); nx = drag.origX - (nw - drag.origW) / 2; }
        if (drag.handle.includes('s')) { nh = clamp(drag.origH + dyPct, 2, 120); ny = drag.origY + (nh - drag.origH) / 2; }
        if (drag.handle.includes('n')) { nh = clamp(drag.origH - dyPct, 2, 120); ny = drag.origY - (nh - drag.origH) / 2; }
        onUpdateLayer(
          drag.layerId,
          { x: Number(nx.toFixed(2)), y: Number(ny.toFixed(2)), w: Number(nw.toFixed(2)), h: Number(nh.toFixed(2)) },
          false
        );
      }
    };
    const onUp = () => {
      setDrag(null);
      setSnapLine({});
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [drag, displayW, displayH, doc.view.snapEnabled, onUpdateLayer]);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (eyedropperActive) {
      const rect = e.currentTarget.getBoundingClientRect();
      const px = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
      const py = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const d = ctx.getImageData(clamp(px, 0, canvas.width - 1), clamp(py, 0, canvas.height - 1), 1, 1).data;
        onEyedropperPick(rgbToHex(d[0], d[1], d[2]));
      }
      return;
    }
    if (e.target === e.currentTarget || e.target === canvas) {
      onSelectLayers([]);
      setInlineEditId(null);
    }
  };

  const frameOpt =
    STUDIO_FRAME_OPTIONS.find((f) => f.id === doc.view.frameStyle) || STUDIO_FRAME_OPTIONS[1];
  const activeFrameBorder =
    doc.view.showFrame || doc.view.galleryFrameView
      ? {
          borderColor: frameOpt.border,
          boxShadow: '0 24px 60px rgba(0,0,0,0.55), inset 0 0 0 2px ' + frameOpt.inner,
          borderWidth: doc.view.galleryFrameView ? 14 : 10,
          borderStyle: 'solid' as const,
        }
      : { boxShadow: '0 24px 64px rgba(0,0,0,0.5)' };

  const xTickCount = Math.min(12, Math.max(4, Math.ceil(dims.widthIn / 10) + 1));
  const yTickCount = Math.min(12, Math.max(4, Math.ceil(dims.heightIn / 10) + 1));
  const xTicks: number[] = Array.from({ length: xTickCount }, (_, i) =>
    Math.round((dims.widthIn * i) / (xTickCount - 1))
  );
  const yTicks: number[] = Array.from({ length: yTickCount }, (_, i) =>
    Math.round((dims.heightIn * i) / (yTickCount - 1))
  );

  const inlineLayer = inlineEditId ? doc.layers.find((l) => l.id === inlineEditId) : null;

  return (
    <div
      ref={wrapRef}
      className="relative flex min-h-[540px] flex-1 flex-col overflow-hidden bg-[#0E0E10]"
    >
      {eyedropperActive && (
        <div className="absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-[#F1641E] bg-[#151518] px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
          <span>{copy.pickColorHint}</span>
          <button
            type="button"
            onClick={onEyedropperCancel}
            className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] hover:bg-zinc-700"
          >
            {copy.cancelPick}
          </button>
        </div>
      )}

      {/* Scrollable Canvas Viewport */}
      <div className="flex flex-1 items-center justify-center overflow-auto p-6">
        <div className="relative">
          {/* Inch Rulers (R) */}
          {doc.view.showRulers && (
            <>
              <div
                className="mb-1 flex items-center justify-between border-b border-zinc-700 pb-0.5 font-mono text-[9px] tabular-nums text-zinc-400"
                style={{ width: displayW }}
              >
                {xTicks.map((t, i) => (
                  <span key={i}>{t}&quot;</span>
                ))}
              </div>
              <div
                className="absolute top-5 -left-6 flex flex-col items-end justify-between border-r border-zinc-700 pr-1 font-mono text-[9px] tabular-nums text-zinc-400"
                style={{ height: displayH }}
              >
                {yTicks.map((t, i) => (
                  <span key={i}>{t}&quot;</span>
                ))}
              </div>
            </>
          )}

          {/* Poster Container */}
          <div
            onClick={handleStageClick}
            style={{
              width: displayW,
              height: displayH,
              cursor: eyedropperActive ? 'crosshair' : 'default',
              ...activeFrameBorder,
            }}
            className="relative select-none overflow-hidden bg-white transition-shadow"
          >
            <canvas
              ref={canvasRef}
              data-poster-width-in={dims.widthIn}
              data-poster-height-in={dims.heightIn}
              className="block h-full w-full"
            />

            {/* Grid Overlay (G) */}
            {doc.view.showGrid && (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(241,100,30,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(241,100,30,0.22) 1px, transparent 1px)',
                  backgroundSize: '10% 10%',
                }}
              />
            )}

            {/* Print Guides & Safe Area */}
            {doc.view.showGuides && (
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-cyan-400/60" />
                <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-cyan-400/60" />
                <div className="absolute inset-[6%] border border-dashed border-cyan-400/70" />
              </div>
            )}

            {/* Live Magnetic Snap Guides */}
            {snapLine.x !== undefined && (
              <div
                className="pointer-events-none absolute inset-y-0 w-px bg-[#F1641E]"
                style={{ left: `${snapLine.x}%` }}
              />
            )}
            {snapLine.y !== undefined && (
              <div
                className="pointer-events-none absolute inset-x-0 h-px bg-[#F1641E]"
                style={{ top: `${snapLine.y}%` }}
              />
            )}

            {/* Interactive Layer Hit Boxes & 8-Point Resize Handles */}
            {doc.layers.map((layer) => {
              if (!layer.visible) return null;
              const isSelected = selectedLayerIds.includes(layer.id);
              const boxW = (layer.w / 100) * displayW * (layer.scale / 100);
              const boxH = (layer.h / 100) * displayH * (layer.scale / 100);
              const boxX = (layer.x / 100) * displayW + (layer.offsetX || 0) * (displayW / 600);
              const boxY = (layer.y / 100) * displayH + (layer.offsetY || 0) * (displayH / 800);

              return (
                <div
                  key={layer.id}
                  onPointerDown={(e) => {
                    if (eyedropperActive) return;
                    e.stopPropagation();
                    if (e.shiftKey) {
                      const next = isSelected
                        ? selectedLayerIds.filter((id) => id !== layer.id)
                        : [...selectedLayerIds, layer.id];
                      onSelectLayers(next);
                    } else if (!isSelected) {
                      onSelectLayers([layer.id]);
                    }
                    if (!layer.locked) {
                      setDrag({
                        kind: 'move',
                        layerId: layer.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: layer.x,
                        origY: layer.y,
                      });
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (!layer.locked && (layer.type === 'text' || layer.type === 'arc-text' || layer.type === 'badge' || layer.type === 'brand-bar')) {
                      setInlineEditId(layer.id);
                    }
                  }}
                  style={{
                    left: boxX - boxW / 2,
                    top: boxY - boxH / 2,
                    width: boxW,
                    height: boxH,
                    transform: `rotate(${layer.rotation || 0}deg)`,
                  }}
                  className={`absolute ${
                    layer.locked ? 'cursor-not-allowed' : 'cursor-move'
                  } ${isSelected ? 'ring-2 ring-[#F1641E]' : 'hover:ring-1 hover:ring-[#F1641E]/50'}`}
                >
                  {isSelected && !layer.locked && (
                    <>
                      {/* Rotate handle */}
                      <button
                        type="button"
                        aria-label="Rotate layer"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const r = e.currentTarget.parentElement!.getBoundingClientRect();
                          const cx = r.left + r.width / 2;
                          const cy = r.top + r.height / 2;
                          setDrag({
                            kind: 'rotate',
                            layerId: layer.id,
                            cx,
                            cy,
                            startAngle: Math.atan2(e.clientY - cy, e.clientX - cx),
                            origRot: layer.rotation || 0,
                          });
                        }}
                        className="absolute -top-6 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-[#F1641E] bg-white shadow"
                      />
                      {/* 8-point resize handles */}
                      {(
                        [
                          ['nw', 'top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize'],
                          ['n', 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize'],
                          ['ne', 'top-0 right-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize'],
                          ['e', 'top-1/2 right-0 translate-x-1/2 -translate-y-1/2 cursor-ew-resize'],
                          ['se', 'bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize'],
                          ['s', 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize'],
                          ['sw', 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize'],
                          ['w', 'top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize'],
                        ] as const
                      ).map(([hKey, pos]) => (
                        <button
                          key={hKey}
                          type="button"
                          aria-label={`Resize ${hKey}`}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setDrag({
                              kind: 'resize',
                              layerId: layer.id,
                              handle: hKey,
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: layer.x,
                              origY: layer.y,
                              origW: layer.w,
                              origH: layer.h,
                            });
                          }}
                          className={`absolute h-2.5 w-2.5 rounded-sm border border-[#F1641E] bg-white shadow ${pos}`}
                        />
                      ))}
                    </>
                  )}
                </div>
              );
            })}

            {/* Inline double-click text edit */}
            {inlineLayer && (
              <div className="absolute inset-x-4 top-4 z-40 rounded-lg border border-[#F1641E] bg-[#151518] p-2 shadow-xl">
                <input
                  autoFocus
                  value={inlineLayer.text || ''}
                  onChange={(e) => onUpdateLayer(inlineLayer.id, { text: e.target.value }, false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') setInlineEditId(null);
                  }}
                  onBlur={() => setInlineEditId(null)}
                  className="w-full rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-white focus:border-[#F1641E] focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Viewport Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 bg-[#131316] px-3 py-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title={copy.undo}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-[#F1641E] hover:text-white disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title={copy.redo}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-[#F1641E] hover:text-white disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <div className="mx-1 h-4 w-px bg-zinc-800" />

          <button
            type="button"
            onClick={() => onPatchView({ showGrid: !doc.view.showGrid })}
            title="Grid (G)"
            className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition ${
              doc.view.showGrid
                ? 'border-[#F1641E] bg-[#F1641E]/20 text-white'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'
            }`}
          >
            <Grid3x3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">G</span>
          </button>
          <button
            type="button"
            onClick={() => onPatchView({ showRulers: !doc.view.showRulers })}
            title="Rulers (R)"
            className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition ${
              doc.view.showRulers
                ? 'border-[#F1641E] bg-[#F1641E]/20 text-white'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">R</span>
          </button>
          <button
            type="button"
            onClick={() => onPatchView({ showGuides: !doc.view.showGuides })}
            title="Print Guides"
            className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition ${
              doc.view.showGuides
                ? 'border-[#F1641E] bg-[#F1641E]/20 text-white'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'
            }`}
          >
            <Scan className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-zinc-400">
          <span>{dims.widthIn}&quot;×{dims.heightIn}&quot;</span>
          <span aria-hidden="true">·</span>
          <span>300 DPI</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleMultiSlot(!doc.multiSlotMode)}
            className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition ${
              doc.multiSlotMode
                ? 'border-[#F1641E] bg-[#F1641E] text-white'
                : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-[#F1641E]'
            }`}
          >
            {doc.multiSlotMode ? <Square className="h-3 w-3" /> : <LayoutGrid className="h-3 w-3" />}
            <span className="hidden md:inline">{doc.multiSlotMode ? copy.singlePoster : copy.multiSlot}</span>
          </button>

          <button
            type="button"
            onClick={() => onPatchView({ zoom: Number(clamp((doc.view.zoom || 1) - 0.15, 0.3, 3).toFixed(2)) })}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center font-mono text-[11px] tabular-nums text-zinc-300">
            {Math.round((doc.view.zoom || 1) * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onPatchView({ zoom: Number(clamp((doc.view.zoom || 1) + 0.15, 0.3, 3).toFixed(2)) })}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Fit / Reset Zoom"
            onClick={() => onPatchView({ zoom: 1 })}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
          >
            {doc.view.zoom === 1 ? <Maximize2 className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
