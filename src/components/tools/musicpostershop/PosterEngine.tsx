'use client';
import { ensureFabricTopLeftDefaults } from '@/lib/tools/fabric-compat';

import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as fabric from 'fabric';
import { PosterSizeControls } from '@/components/tools/shared/PosterSizeControls';
import { FabricQuickToolsBar } from '@/components/tools/shared/FabricQuickToolsBar';
import { useToolLocale } from '@/lib/i18n/tool-i18n';
import {
  normalizeUnifiedRatioId,
  resolvePosterDimensions,
  type PosterOrientation,
  type ResolvedPosterDimensions,
  type UnifiedPosterRatioId,
} from '@/lib/tools/poster-dimensions';
import {
  copyPosterSourceToClipboard,
  exportFabricAs300DpiJpeg,
  exportFabricAs300DpiPng,
  exportFabricAsMockupJpeg72,
  exportPosterSourceAsPdf,
  exportPosterSourceAsSvg,
  registerPosterMockupExporter,
  snapshotFabricCanvas,
} from '@/lib/tools/poster-export';

import { ensureAllUnifiedFontsLoaded, UNIFIED_FONT_NAMES } from '@/lib/tools/unified-fonts';

export const GOOGLE_FONTS: string[] = UNIFIED_FONT_NAMES;

export const PRINT_SIZES = [
  { value: '5.83x8.27', label: 'A5 (5.83" x 8.27")' },
  { value: '8.27x11.69', label: 'A4 (8.27" x 11.69")' },
  { value: '11.69x16.54', label: 'A3 (11.69" x 16.54")' },
  { value: '16.54x23.39', label: 'A2 (16.54" x 23.39")' },
  { value: '23.39x33.11', label: 'A1 (23.39" x 33.11")' },
  { value: '5x7', label: '5" x 7"' },
  { value: '6x8', label: '6" x 8"' },
  { value: '8x10', label: '8" x 10"' },
  { value: '9x11', label: '9" x 11"' },
  { value: '11x14', label: '11" x 14"' },
  { value: '11x17', label: '11" x 17"' },
  { value: '11.7x16.5', label: '11.7" x 16.5"' },
  { value: '12x16', label: '12" x 16"' },
  { value: '12x18', label: '12" x 18"' },
  { value: '16x20', label: '16" x 20"' },
  { value: '16x24', label: '16" x 24"' },
  { value: '16.5x23.4', label: '16.5" x 23.4"' },
  { value: '18x24', label: '18" x 24"' },
  { value: '20x30', label: '20" x 30"' },
  { value: '22x34', label: '22" x 34"' },
  { value: '23.4x33.1', label: '23.4" x 33.1"' },
  { value: '24x32', label: '24" x 32"' },
  { value: '24x36', label: '24" x 36"' },
  { value: '26x36', label: '26" x 36"' },
  { value: '28x40', label: '28" x 40"' },
  { value: '30x40', label: '30" x 40"' },
  { value: '40x50', label: '40" x 50"' },
  { value: '50x60', label: '50" x 60"' },
  { value: '60x80', label: '60" x 80"' },
  { value: '68x80', label: '68" x 80"' },
  { value: '88x104', label: '88" x 104"' },
];

const BASE_MAX_W = 600;
const BASE_MAX_H = 800;

export function parseAndOrientSize(
  value: string,
  orientation: PosterOrientation,
  customWidthIn: number = 40,
  customHeightIn: number = 60
) {
  const dims = resolvePosterDimensions(value, orientation, customWidthIn, customHeightIn);
  return { w: dims.widthIn, h: dims.heightIn };
}

export function fitContain(wIn: number, hIn: number, maxW: number, maxH: number) {
  const aspect = wIn / hIn;
  let width = maxW;
  let height = width / aspect;
  if (height > maxH) {
    height = maxH;
    width = height * aspect;
  }
  return { width: Math.round(width), height: Math.round(height) };
}

export const FontStyleSelector = ({
  weight,
  style,
  onChange,
}: {
  weight: string;
  style: string;
  onChange: (w: string, s: string) => void;
}) => (
  <select
    value={`${weight}-${style}`}
    onChange={(e) => {
      const [w, s] = e.target.value.split('-');
      onChange(w, s);
    }}
  >
    <option value="100-normal">Thin (100)</option>
    <option value="100-italic">Thin Italic</option>
    <option value="300-normal">Light (300)</option>
    <option value="300-italic">Light Italic</option>
    <option value="400-normal">Regular (400)</option>
    <option value="400-italic">Italic (400)</option>
    <option value="500-normal">Medium (500)</option>
    <option value="500-italic">Medium Italic</option>
    <option value="600-normal">Semi-Bold (600)</option>
    <option value="600-italic">Semi-Bold Italic</option>
    <option value="700-normal">Bold (700)</option>
    <option value="700-italic">Bold Italic</option>
    <option value="800-normal">Extra-Bold (800)</option>
    <option value="800-italic">Extra-Bold Italic</option>
    <option value="900-normal">Black (900)</option>
    <option value="900-italic">Black Italic</option>
  </select>
);

export const Accordion = ({ title, isOpen, onToggle, children }: any) => (
  <>
    <button className={`accordion-btn${isOpen ? ' open' : ''}`} onClick={onToggle}>
      {title}
      <span className="arrow">&#9660;</span>
    </button>
    <div className={`accordion-content${isOpen ? ' open' : ''}`}>{children}</div>
  </>
);

interface PosterEngineProps {
  title: string;
  defaultState: any;
  presets: any[];
  onApplyPreset: (presetId: string, currentState: any) => any;
  setupCanvas: (canvas: fabric.Canvas, dims: { width: number; height: number }, state: any) => void;
  updateCanvas: (canvas: fabric.Canvas, state: any) => void;
  onLayoutChange: (canvas: fabric.Canvas, dims: { width: number; height: number }, state: any) => void;
  renderLeftPanels: (
    state: any,
    updateState: (key: string, val: any) => void,
    openSections: any,
    toggleSection: (k: string) => void
  ) => React.ReactNode;
  renderRightPanels: (
    selectedType: string | null,
    state: any,
    updateState: (key: string, val: any) => void
  ) => React.ReactNode;
}

export default function PosterEngine({
  title,
  defaultState,
  presets,
  onApplyPreset,
  setupCanvas,
  updateCanvas,
  onLayoutChange,
  renderLeftPanels,
  renderRightPanels,
}: PosterEngineProps) {
  const locale = useToolLocale();
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const bgRectRef = useRef<fabric.Rect | null>(null);

  const [designState, setDesignState] = useState(defaultState);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    presets: true,
    size: false,
  });

  const [orientation, setOrientation] = useState<PosterOrientation>(
    (defaultState?.orientation as PosterOrientation) || 'portrait'
  );
  const [ratioId, setRatioId] = useState<UnifiedPosterRatioId>(() =>
    normalizeUnifiedRatioId(defaultState?.canvasSize || '2:3')
  );
  const [customWidthIn, setCustomWidthIn] = useState<number>(40);
  const [customHeightIn, setCustomHeightIn] = useState<number>(60);
  const [exporting, setExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const posterDims = useMemo(
    () => resolvePosterDimensions(ratioId, orientation, customWidthIn, customHeightIn),
    [ratioId, orientation, customWidthIn, customHeightIn]
  );

  const [activePreset, setActivePreset] = useState<string>('custom');
  const [zoom, setZoom] = useState<number>(1);
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const updateState = useCallback((key: string, val: any) => {
    setDesignState((prev: any) => ({ ...prev, [key]: val }));
  }, []);

  const toggleAccordion = useCallback((key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const showToast = useCallback((msg: string) => {
    const el = document.getElementById('engine-toast');
    if (el) {
      el.innerText = msg;
      el.classList.add('show');
      setTimeout(() => el.classList.remove('show'), 2200);
    }
  }, []);

  const handlePresetChange = (val: string) => {
    setActivePreset(val);
    if (val === 'custom') return;
    const newState = onApplyPreset(val, designState);
    setDesignState(newState);
    showToast('Template applied successfully');
  };

  useEffect(() => {
    if (!canvasElRef.current) return;

    const { w, h } = parseAndOrientSize(designState.canvasSize, designState.orientation);
    const dims = fitContain(w, h, BASE_MAX_W, BASE_MAX_H);

    ensureFabricTopLeftDefaults();

    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: dims.width,
      height: dims.height,
      backgroundColor: designState.bgColor || '#ffffff',
      preserveObjectStacking: true,
      selection: true,
    });
    fabricRef.current = canvas;

    const bgRect = new fabric.Rect({
      left: 0,
      top: 0,
      width: dims.width,
      height: dims.height,
      fill: designState.bgColor || '#ffffff',
      selectable: false,
      evented: false,
    });
    canvas.add(bgRect);
    bgRectRef.current = bgRect;

    setupCanvas(canvas, dims, designState);

    canvas.on('selection:created', (e: any) => onSelection(e));
    canvas.on('selection:updated', (e: any) => onSelection(e));
    canvas.on('selection:cleared', () => setSelectedType(null));

    canvas.on('text:changed', (e: any) => {
      const t = e.target;
      if (t && t.data && t.data.stateKey) {
        updateState(t.data.stateKey, t.text);
      }
    });

    ensureAllUnifiedFontsLoaded();

    canvas.renderAll();

    return () => {
      canvas.dispose();
    };
  }, []);

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    if (bgRectRef.current && designState.bgColor) {
      bgRectRef.current.set({ fill: designState.bgColor });
    }

    updateCanvas(canvas, designState);
  }, [designState, updateCanvas]);

  const applyUnifiedLayout = useCallback(
    (
      nextRatio: UnifiedPosterRatioId,
      nextOrient: PosterOrientation,
      nextWIn: number,
      nextHIn: number
    ) => {
      const nextDims = resolvePosterDimensions(nextRatio, nextOrient, nextWIn, nextHIn);
      const dims = fitContain(nextDims.widthIn, nextDims.heightIn, BASE_MAX_W, BASE_MAX_H);

      setRatioId(nextRatio);
      setOrientation(nextOrient);
      setCustomWidthIn(nextWIn);
      setCustomHeightIn(nextHIn);
      setDesignState((prev: any) => ({
        ...prev,
        canvasSize: nextRatio,
        orientation: nextOrient,
      }));

      const canvas = fabricRef.current;
      if (!canvas) return;

      canvas.setDimensions({ width: dims.width * zoom, height: dims.height * zoom });

      if (bgRectRef.current) {
        bgRectRef.current.set({ width: dims.width, height: dims.height });
        bgRectRef.current.set('dirty', true);
      }

      onLayoutChange(canvas, dims, {
        ...designState,
        canvasSize: nextRatio,
        orientation: nextOrient,
      });
      canvas.requestRenderAll();
    },
    [designState, onLayoutChange, zoom]
  );

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const dims = fitContain(posterDims.widthIn, posterDims.heightIn, BASE_MAX_W, BASE_MAX_H);
    canvas.setZoom(zoom);
    canvas.setDimensions({ width: dims.width * zoom, height: dims.height * zoom });
    canvas.requestRenderAll();
  }, [zoom, posterDims.widthIn, posterDims.heightIn]);

  // Register 72 DPI JPEG Mockup Studio exporter
  useEffect(() => {
    return registerPosterMockupExporter(async () => {
      const canvas = fabricRef.current;
      if (!canvas) return null;
      const logical = fitContain(posterDims.widthIn, posterDims.heightIn, BASE_MAX_W, BASE_MAX_H);
      return await exportFabricAsMockupJpeg72(
        canvas,
        logical.width,
        logical.height,
        posterDims,
        designState.bgColor || '#ffffff'
      );
    });
  }, [posterDims, designState.bgColor]);

  const handleDownloadPng = async (dims: ResolvedPosterDimensions) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setExporting(true);
    setExportProgress(0);
    try {
      const logical = fitContain(dims.widthIn, dims.heightIn, BASE_MAX_W, BASE_MAX_H);
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'poster';
      await exportFabricAs300DpiPng(
        canvas,
        logical.width,
        logical.height,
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
      const logical = fitContain(dims.widthIn, dims.heightIn, BASE_MAX_W, BASE_MAX_H);
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'poster';
      await exportFabricAs300DpiJpeg(
        canvas,
        logical.width,
        logical.height,
        dims,
        `${slug}-${dims.widthIn}x${dims.heightIn}in-300dpi.jpg`,
        designState.bgColor || '#ffffff'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async (dims: ResolvedPosterDimensions) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const logical = fitContain(dims.widthIn, dims.heightIn, BASE_MAX_W, BASE_MAX_H);
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'poster';
    const snap = snapshotFabricCanvas(canvas, logical.width, logical.height, 4800);
    try {
      await exportPosterSourceAsPdf(
        snap,
        dims,
        `${slug}-${dims.widthIn}x${dims.heightIn}in-print.pdf`,
        designState.bgColor || '#ffffff'
      );
    } finally {
      snap.width = 0;
      snap.height = 0;
    }
  };

  const handleExportSvg = async (dims: ResolvedPosterDimensions) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const logical = fitContain(dims.widthIn, dims.heightIn, BASE_MAX_W, BASE_MAX_H);
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'poster';
    const snap = snapshotFabricCanvas(canvas, logical.width, logical.height, 3600);
    try {
      await exportPosterSourceAsSvg(
        snap,
        dims,
        `${slug}-${dims.widthIn}x${dims.heightIn}in.svg`,
        designState.bgColor || '#ffffff'
      );
    } finally {
      snap.width = 0;
      snap.height = 0;
    }
  };

  const handleCopyImage = async (dims: ResolvedPosterDimensions) => {
    const canvas = fabricRef.current;
    if (!canvas) return false;
    const logical = fitContain(dims.widthIn, dims.heightIn, BASE_MAX_W, BASE_MAX_H);
    const snap = snapshotFabricCanvas(canvas, logical.width, logical.height, 2400);
    try {
      return await copyPosterSourceToClipboard(snap, dims, designState.bgColor || '#ffffff');
    } finally {
      snap.width = 0;
      snap.height = 0;
    }
  };

  const onSelection = (e: any) => {
    const obj = e.selected && e.selected.length === 1 ? e.selected[0] : null;
    if (obj) {
      if (obj.data && obj.data.edType) setSelectedType(obj.data.edType);
      else if (obj instanceof fabric.Group && !(obj instanceof fabric.ActiveSelection)) setSelectedType('group');
      else setSelectedType('multi');
    } else {
      setSelectedType('multi');
    }
  };

  const handleAlign = (mode: string) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const activeObj = canvas.getActiveObject();
    if (!activeObj) return;

    const { w, h } = parseAndOrientSize(designState.canvasSize, designState.orientation);
    const dims = fitContain(w, h, BASE_MAX_W, BASE_MAX_H);
    const cw = dims.width;
    const ch = dims.height;
    const zoomFactor = canvas.getZoom();

    if (!(activeObj instanceof fabric.ActiveSelection)) {
      const bound = activeObj.getBoundingRect();
      const lLeft = bound.left / zoomFactor;
      const lTop = bound.top / zoomFactor;
      const lWidth = bound.width / zoomFactor;
      const lHeight = bound.height / zoomFactor;

      let dx = 0;
      let dy = 0;
      if (mode === 'left') dx = -lLeft;
      else if (mode === 'cx') dx = cw / 2 - (lLeft + lWidth / 2);
      else if (mode === 'right') dx = cw - (lLeft + lWidth);
      else if (mode === 'top') dy = -lTop;
      else if (mode === 'cy') dy = ch / 2 - (lTop + lHeight / 2);
      else if (mode === 'bottom') dy = ch - (lTop + lHeight);

      activeObj.set({ left: (activeObj.left ?? 0) + dx, top: (activeObj.top ?? 0) + dy });
      activeObj.setCoords();
      canvas.requestRenderAll();
    } else {
      const groupBounds = activeObj.getBoundingRect();
      const groupL = groupBounds.left / zoomFactor;
      const groupT = groupBounds.top / zoomFactor;
      const groupW = groupBounds.width / zoomFactor;
      const groupH = groupBounds.height / zoomFactor;

      const objects = activeObj.getObjects();
      canvas.discardActiveObject();

      objects.forEach((obj) => {
        const oBound = obj.getBoundingRect();
        const olL = oBound.left / zoomFactor;
        const olT = oBound.top / zoomFactor;
        const olW = oBound.width / zoomFactor;
        const olH = oBound.height / zoomFactor;

        let dx = 0;
        let dy = 0;
        if (mode === 'left') dx = groupL - olL;
        else if (mode === 'cx') dx = groupL + groupW / 2 - (olL + olW / 2);
        else if (mode === 'right') dx = groupL + groupW - (olL + olW);
        else if (mode === 'top') dy = groupT - olT;
        else if (mode === 'cy') dy = groupT + groupH / 2 - (olT + olH / 2);
        else if (mode === 'bottom') dy = groupT + groupH - (olT + olH);

        obj.set({ left: (obj.left ?? 0) + dx, top: (obj.top ?? 0) + dy });
        obj.setCoords();
      });

      const newSelection = new fabric.ActiveSelection(objects, { canvas });
      canvas.setActiveObject(newSelection);
      canvas.requestRenderAll();
    }
  };

  const edDistribute = (axis: string) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active || !(active instanceof fabric.ActiveSelection)) return;
    const zoomFactor = canvas.getZoom();
    const objs = active.getObjects().slice();
    if (objs.length < 3) return;

    canvas.discardActiveObject();

    if (axis === 'h') {
      objs.sort((a, b) => a.getBoundingRect().left / zoomFactor - b.getBoundingRect().left / zoomFactor);
      const firstL = objs[0].getBoundingRect().left / zoomFactor;
      const lastL = objs[objs.length - 1].getBoundingRect().left / zoomFactor;
      const total = lastL - firstL;
      const step = total / (objs.length - 1);

      objs.forEach((o, i) => {
        const obL = o.getBoundingRect().left / zoomFactor;
        o.set({ left: (o.left ?? 0) + (firstL + step * i - obL) });
        o.setCoords();
      });
    } else {
      objs.sort((a, b) => a.getBoundingRect().top / zoomFactor - b.getBoundingRect().top / zoomFactor);
      const firstT = objs[0].getBoundingRect().top / zoomFactor;
      const lastT = objs[objs.length - 1].getBoundingRect().top / zoomFactor;
      const total = lastT - firstT;
      const step = total / (objs.length - 1);

      objs.forEach((o, i) => {
        const obT = o.getBoundingRect().top / zoomFactor;
        o.set({ top: (o.top ?? 0) + (firstT + step * i - obT) });
        o.setCoords();
      });
    }

    const newSelection = new fabric.ActiveSelection(objs, { canvas });
    canvas.setActiveObject(newSelection);
    canvas.requestRenderAll();
  };

  const handleGroup = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const activeObj = canvas.getActiveObject();
    if (!activeObj || !(activeObj instanceof fabric.ActiveSelection)) return;
    const objects = activeObj.getObjects().slice();
    canvas.discardActiveObject();
    objects.forEach((o) => canvas.remove(o));
    const newGroup = new fabric.Group(objects);
    newGroup.set({ data: { edType: 'group' } } as any);
    canvas.add(newGroup);
    canvas.setActiveObject(newGroup);
    canvas.requestRenderAll();
    setSelectedType('group');
  };

  const handleUngroup = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const activeObj = canvas.getActiveObject();
    if (!activeObj || !(activeObj instanceof fabric.Group) || activeObj instanceof fabric.ActiveSelection) return;
    const objects = activeObj.removeAll();
    canvas.remove(activeObj);
    canvas.add(...objects);
    const newSel = new fabric.ActiveSelection(objects, { canvas });
    canvas.setActiveObject(newSel);
    canvas.requestRenderAll();
    setSelectedType('multi');
  };

  const dims = fitContain(posterDims.widthIn, posterDims.heightIn, BASE_MAX_W, BASE_MAX_H);

  return (
    <div className="poster-engine-page">
      <style>{`
        .poster-engine-page {
          --panel-bg: #0d0d0d;
          --panel-border: #1e1e1e;
          --spotify-text: #ffffff;
          --spotify-subtext: #8a8a8a;
          --accent: #1DB954;
          --input-bg: #161616;
          --input-border: #262626;
          display: flex; height: calc(100vh - 104px); min-height: 680px; width: 100%; background: #000;
          color: var(--spotify-text); font-family: 'DM Sans', sans-serif; overflow: hidden;
        }
        .poster-engine-page #panel {
          width: 300px; min-width: 300px; background: var(--panel-bg); border-right: 1px solid var(--panel-border);
          overflow-y: auto; display: flex; flex-direction: column;
        }
        .poster-engine-page #panel::-webkit-scrollbar, .poster-engine-page #props-panel::-webkit-scrollbar { width: 3px; }
        .poster-engine-page #panel::-webkit-scrollbar-thumb, .poster-engine-page #props-panel::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }

        .poster-engine-page .panel-header { display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--panel-border); flex-shrink: 0; }
        .poster-engine-page .title-group { display: flex; align-items: center; gap: 8px; }
        .poster-engine-page .title-group h1 { font-size: 13px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin: 0; }

        .poster-engine-page .form-row { padding: 0 16px 12px; }
        .poster-engine-page .form-row label { display: block; font-size: 10px; color: var(--spotify-subtext); margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600; }
        .poster-engine-page .form-row input[type=text], .poster-engine-page .form-row input[type=number], .poster-engine-page .form-row select, .poster-engine-page .form-row textarea {
          width: 100%; background: var(--input-bg); border: 1px solid var(--input-border); border-radius: 6px; color: var(--spotify-text); padding: 8px 10px; font-size: 12px; outline: none; box-sizing: border-box;
        }
        .poster-engine-page .form-row input:focus, .poster-engine-page .form-row select:focus, .poster-engine-page .form-row textarea:focus { border-color: var(--accent); }

        .poster-engine-page .color-row { display: flex; gap: 8px; align-items: center; padding: 0 16px 12px; }
        .poster-engine-page .color-row input[type=color] { width: 34px; height: 30px; border: none; border-radius: 6px; padding: 2px; background: var(--input-bg); cursor: pointer; flex-shrink: 0; }
        .poster-engine-page .color-row input[type=text] { flex: 1; background: var(--input-bg); border: 1px solid var(--input-border); border-radius: 6px; color: var(--spotify-text); padding: 6px 8px; font-size: 11px; }

        .poster-engine-page .range-row { display: flex; align-items: center; gap: 8px; padding: 0 16px 12px; }
        .poster-engine-page .range-row input[type=range] { flex: 1; accent-color: var(--accent); cursor: pointer; }
        .poster-engine-page .range-val { font-size: 10px; color: var(--accent); font-weight: 600; min-width: 34px; text-align: right; }

        .poster-engine-page .btn { border: none; border-radius: 6px; padding: 9px 14px; font-size: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.15s; }
        .poster-engine-page .btn:hover { opacity: 0.85; }
        .poster-engine-page .btn-primary { background: var(--accent); color: #000; }
        .poster-engine-page .btn-secondary { background: var(--input-bg); color: var(--spotify-text); border: 1px solid var(--input-border); flex: 1; }

        .poster-engine-page #canvas-area { flex: 1;min-width: 0;  min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; background: #0d0d0d; padding: 30px; overflow: auto; position: relative; }
        .poster-engine-page #canvas-area::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at center, #1a1a1a 0%, #0d0d0d 70%); pointer-events: none; }
        .poster-engine-page #poster-wrapper { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 20px; padding: 40px; }
        .poster-engine-page #poster-container { position: relative; overflow: hidden; box-shadow: 0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.05); border-radius: 4px; transform-origin: center center; transition: transform 0.15s ease-out, width 0.4s cubic-bezier(0.4,0,0.2,1), height 0.4s cubic-bezier(0.4,0,0.2,1); }

        .poster-engine-page .accordion-btn { width: 100%; background: none; border: none; color: var(--spotify-subtext); font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; text-align: left; padding: 16px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--panel-border); transition: color 0.15s; }
        .poster-engine-page .accordion-btn:hover { color: var(--spotify-text); }
        .poster-engine-page .accordion-btn .arrow { font-size: 9px; transition: transform 0.2s; }
        .poster-engine-page .accordion-btn.open .arrow { transform: rotate(180deg); }
        .poster-engine-page .accordion-content { display: none; padding: 14px 0; border-bottom: 1px solid var(--panel-border); }
        .poster-engine-page .accordion-content.open { display: block; }

        .poster-engine-page #props-panel { width: 260px; min-width: 260px; background: var(--panel-bg); border-left: 1px solid var(--panel-border); overflow-y: auto; flex-shrink: 0; display: flex; flex-direction: column; }
        .poster-engine-page #props-header { padding: 14px 16px 10px; border-bottom: 1px solid var(--panel-border); font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--spotify-subtext); display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; }
        .poster-engine-page #props-selected-name { color: var(--accent); font-size: 10px; font-weight: 600; letter-spacing: 0; text-transform: none; }
        .poster-engine-page #props-body { flex: 1; overflow-y: auto; padding: 12px 14px; }
        .poster-engine-page #props-empty-state { padding: 32px 16px; text-align: center; color: #444; font-size: 11px; line-height: 1.7; }
        .poster-engine-page #props-empty-state svg { width: 28px; height: 28px; margin: 0 auto 12px auto; }

        .poster-engine-page .pf-section { margin-bottom: 4px; }
        .poster-engine-page .pf-section-title { font-size: 9px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #555; margin: 12px 0 6px; }
        .poster-engine-page .pf-row { margin-bottom: 7px; }
        .poster-engine-page .pf-row label { display: block; font-size: 10px; color: var(--spotify-subtext); margin-bottom: 3px; }
        .poster-engine-page .pf-row input[type=text], .poster-engine-page .pf-row input[type=number], .poster-engine-page .pf-row select { width: 100%; background: var(--input-bg); border: 1px solid var(--input-border); border-radius: 5px; color: var(--spotify-text); padding: 5px 8px; font-size: 11px; outline: none; }
        .poster-engine-page .pf-row input:focus, .poster-engine-page .pf-row select:focus { border-color: var(--accent); }
        .poster-engine-page .pf-row input[type=range] { width: 100%; accent-color: var(--accent); cursor: pointer; }
        .poster-engine-page .pf-row input[type=color] { width: 30px; height: 26px; border: none; border-radius: 4px; cursor: pointer; padding: 2px; background: var(--input-bg); }
        .poster-engine-page .pf-color-row { display: flex; gap: 6px; align-items: center; }
        .poster-engine-page .pf-color-row input[type=text] { flex: 1; }
        .poster-engine-page .pf-range-row { display: flex; align-items: center; gap: 6px; }
        .poster-engine-page .pf-range-val { font-size: 10px; color: var(--accent); font-weight: 600; min-width: 32px; text-align: right; }

        .poster-engine-page .global-tools-panel { padding: 14px 16px; border-bottom: 1px solid var(--panel-border); background: #0f0f0f; flex-shrink: 0; }
        .poster-engine-page .gt-section-title { font-size: 9px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--spotify-subtext); margin-bottom: 8px; }
        .poster-engine-page .gt-align-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin-bottom: 8px; }
        .poster-engine-page .gt-align-btn { height: 28px; display: flex; align-items: center; justify-content: center; background: var(--input-bg); border: 1px solid var(--input-border); color: var(--spotify-subtext); border-radius: 6px; cursor: pointer; transition: all 0.15s; }
        .poster-engine-page .gt-align-btn svg { width: 14px; height: 14px; }
        .poster-engine-page .gt-align-btn:hover { background: #1a1a1a; border-color: var(--accent); color: var(--spotify-text); }
        .poster-engine-page .gt-group-row { display: flex; gap: 6px; margin-bottom: 12px; }
        .poster-engine-page .gt-group-btn { flex: 1; height: 28px; font-size: 10px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; background: var(--input-bg); border: 1px solid var(--input-border); color: var(--spotify-text); border-radius: 6px; cursor: pointer; transition: all 0.15s; }
        .poster-engine-page .gt-group-btn:hover { background: var(--accent); color: #000; border-color: var(--accent); }
        .poster-engine-page .gt-zoom-row { display: flex; align-items: center; gap: 8px; }
        .poster-engine-page .gt-zoom-row input[type=range] { flex: 1; accent-color: var(--accent); cursor: pointer; }
        .poster-engine-page .gt-zoom-val { font-size: 11px; font-weight: 600; color: var(--accent); min-width: 32px; text-align: right; }
        .poster-engine-page .gt-zoom-reset { background: #222; border: 1px solid #333; color: #fff; font-size: 9px; padding: 2px 6px; border-radius: 4px; cursor: pointer; }

        .orient-group { display: flex; gap: 8px; margin-top: 8px; }
        .engine-toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(20px); background: var(--accent); color: #000; padding: 10px 20px; border-radius: 24px; font-size: 13px; font-weight: 600; opacity: 0; transition: all 0.3s; z-index: 9999; pointer-events: none; }
        .engine-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
      `}</style>

      <div id="panel">
        <div className="panel-header">
          <div className="title-group">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 12h4l3-9 5 18 3-9h5" />
            </svg>
            <h1>{title}</h1>
          </div>
        </div>

        <Accordion title="Templates & Presets" isOpen={openSections.presets} onToggle={() => toggleAccordion('presets')}>
          <div className="form-row">
            <label>Select Theme</label>
            <select value={activePreset} onChange={(e) => handlePresetChange(e.target.value)}>
              <option value="custom">Custom Design...</option>
              {presets.map((group: any, idx: number) => (
                <optgroup key={`optg-${idx}`} label={group.label}>
                  {group.items.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </Accordion>

        <Accordion title="Canvas Size" isOpen={openSections.size} onToggle={() => toggleAccordion('size')}>
          <div style={{ padding: '0 12px' }}>
            <PosterSizeControls
              locale={locale}
              theme="dark"
              compact
              orientation={orientation}
              ratioId={ratioId}
              customWidthIn={customWidthIn}
              customHeightIn={customHeightIn}
              onOrientationChange={(next) =>
                applyUnifiedLayout(ratioId, next, customWidthIn, customHeightIn)
              }
              onRatioChange={(next) =>
                applyUnifiedLayout(next, orientation, customWidthIn, customHeightIn)
              }
              onCustomSizeChange={(w, h) =>
                applyUnifiedLayout(ratioId, orientation, w, h)
              }
              onDownloadPng={handleDownloadPng}
              onDownloadJpeg={handleDownloadJpeg}
              onExportPdf={handleExportPdf}
              onExportSvg={handleExportSvg}
              onCopyImage={handleCopyImage}
              exportFilenamePrefix={title}
              exporting={exporting}
              exportProgress={exportProgress}
            />
          </div>
        </Accordion>

        {renderLeftPanels(designState, updateState, openSections, toggleAccordion)}
      </div>

      <div id="canvas-area">
        <div id="poster-wrapper">
          <div id="poster-container" style={{ width: dims.width * zoom, height: dims.height * zoom }}>
            <canvas
              ref={canvasElRef}
              data-poster-width-in={posterDims.widthIn}
              data-poster-height-in={posterDims.heightIn}
            />
          </div>
        </div>
      </div>

      <div id="props-panel">
        <div id="props-header">Properties</div>
        <div className="global-tools-panel">
          <div className="gt-section-title">ALIGNMENT</div>
          <div className="gt-align-grid">
            <button className="gt-align-btn" onClick={() => handleAlign('left')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="3" x2="3" y2="21" strokeWidth="2.5" />
                <rect x="5" y="8" width="8" height="3" rx="1" />
                <rect x="5" y="13" width="13" height="3" rx="1" />
              </svg>
            </button>
            <button className="gt-align-btn" onClick={() => handleAlign('cx')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="3" x2="12" y2="21" strokeWidth="2.5" />
                <rect x="6" y="8" width="12" height="3" rx="1" />
                <rect x="4" y="13" width="16" height="3" rx="1" />
              </svg>
            </button>
            <button className="gt-align-btn" onClick={() => handleAlign('right')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="21" y1="3" x2="21" y2="21" strokeWidth="2.5" />
                <rect x="11" y="8" width="8" height="3" rx="1" />
                <rect x="6" y="13" width="13" height="3" rx="1" />
              </svg>
            </button>
            <button className="gt-align-btn" onClick={() => edDistribute('h')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="3" x2="3" y2="21" />
                <line x1="21" y1="3" x2="21" y2="21" />
                <rect x="9" y="8" width="6" height="8" rx="1" />
              </svg>
            </button>
            <button className="gt-align-btn" onClick={() => handleAlign('top')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="3" x2="21" y2="3" strokeWidth="2.5" />
                <rect x="8" y="5" width="3" height="8" rx="1" />
                <rect x="13" y="5" width="3" height="13" rx="1" />
              </svg>
            </button>
            <button className="gt-align-btn" onClick={() => handleAlign('cy')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="12" x2="21" y2="12" strokeWidth="2.5" />
                <rect x="8" y="4" width="3" height="16" rx="1" />
                <rect x="13" y="6" width="3" height="12" rx="1" />
              </svg>
            </button>
            <button className="gt-align-btn" onClick={() => handleAlign('bottom')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="21" x2="21" y2="21" strokeWidth="2.5" />
                <rect x="8" y="11" width="3" height="8" rx="1" />
                <rect x="13" y="6" width="3" height="13" rx="1" />
              </svg>
            </button>
            <button className="gt-align-btn" onClick={() => edDistribute('v')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="3" x2="21" y2="3" />
                <line x1="3" y1="21" x2="21" y2="21" />
                <rect x="8" y="9" width="8" height="6" rx="1" />
              </svg>
            </button>
          </div>

          <div className="gt-section-title" style={{ marginTop: '10px' }}>
            GROUPING
          </div>
          <div className="gt-group-row">
            <button className="gt-group-btn" onClick={handleGroup}>
              Group
            </button>
            <button className="gt-group-btn" onClick={handleUngroup}>
              Ungroup
            </button>
          </div>

          <div className="gt-section-title">ZOOM</div>
          <div className="gt-zoom-row">
            <input type="range" min="0.5" max="10" step="0.1" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
            <span className="gt-zoom-val">{Math.round(zoom * 100)}%</span>
            <button className="gt-zoom-reset" onClick={() => setZoom(1)}>
              Reset
            </button>
          </div>

          <div style={{ marginTop: '12px' }}>
            <FabricQuickToolsBar
              fabricRef={fabricRef}
              logicalDims={dims}
              locale={locale}
              theme="dark"
              hideAlign
              onStatus={showToast}
            />
          </div>
        </div>

        <div id="props-body">
          {!selectedType && (
            <div id="props-empty-state">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              <p>Click an element on the canvas to change its properties.</p>
            </div>
          )}
          {selectedType === 'group' && (
            <div className="pf-section">
              <div className="pf-section-title">Group Properties</div>
            </div>
          )}
          {selectedType === 'multi' && (
            <div className="pf-section">
              <div className="pf-section-title">Multiple Selection</div>
            </div>
          )}
          {selectedType !== 'group' && selectedType !== 'multi' && renderRightPanels(selectedType, designState, updateState)}
        </div>
      </div>

      <div id="engine-toast" className="engine-toast">
        Done
      </div>
    </div>
  );
}
