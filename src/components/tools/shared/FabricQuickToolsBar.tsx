'use client';
import '@/lib/tools/fabric-compat';

import React, { useMemo, useState } from 'react';
import * as fabric from 'fabric';
import QRCode from 'qrcode';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  CopyPlus,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  RotateCw,
  Target,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import { ensureUnifiedFontLoaded, UNIFIED_FONT_NAMES } from '@/lib/tools/unified-fonts';
import type { PosterSizeLocale } from '@/lib/tools/poster-dimensions';

const COPY: Record<
  PosterSizeLocale,
  {
    title: string;
    align: string;
    transform: string;
    layers: string;
    insert: string;
    font: string;
    fontSearch: string;
    applyFont: string;
    addText: string;
    addQr: string;
    addDivider: string;
    qrPlaceholder: string;
    qrInsert: string;
    noSelection: string;
    locked: string;
    unlocked: string;
    center: string;
  }
> = {
  en: {
    title: 'Quick Canvas Tools',
    align: 'Align',
    transform: 'Transform',
    layers: 'Order & Actions',
    insert: 'Insert',
    font: 'Font (191)',
    fontSearch: 'Search font...',
    applyFont: 'Apply',
    addText: 'Text',
    addQr: 'QR Code',
    addDivider: 'Line',
    qrPlaceholder: 'https://...',
    qrInsert: 'Add',
    noSelection: 'Select an element on the canvas first.',
    locked: 'Locked',
    unlocked: 'Lock',
    center: 'Center',
  },
  tr: {
    title: 'Hızlı Tuval Araçları',
    align: 'Hizala',
    transform: 'Dönüştür',
    layers: 'Sıralama & İşlem',
    insert: 'Ekle',
    font: 'Yazı Tipi (191)',
    fontSearch: 'Font ara...',
    applyFont: 'Uygula',
    addText: 'Metin',
    addQr: 'QR Kod',
    addDivider: 'Çizgi',
    qrPlaceholder: 'https://...',
    qrInsert: 'Ekle',
    noSelection: 'Önce tuvalden bir öğe seçin.',
    locked: 'Kilitli',
    unlocked: 'Kilitle',
    center: 'Ortala',
  },
  id: {
    title: 'Alat Kanvas Cepat',
    align: 'Ratakan',
    transform: 'Transformasi',
    layers: 'Urutan & Aksi',
    insert: 'Sisipkan',
    font: 'Font (191)',
    fontSearch: 'Cari font...',
    applyFont: 'Terapkan',
    addText: 'Teks',
    addQr: 'Kode QR',
    addDivider: 'Garis',
    qrPlaceholder: 'https://...',
    qrInsert: 'Tambah',
    noSelection: 'Pilih elemen di kanvas terlebih dahulu.',
    locked: 'Terkunci',
    unlocked: 'Kunci',
    center: 'Tengah',
  },
};

interface FabricQuickToolsBarProps {
  fabricRef: React.RefObject<unknown>;
  logicalDims: { width: number; height: number };
  locale?: PosterSizeLocale;
  theme?: 'dark' | 'light';
  /** Hide align buttons when host panel already renders its own alignment grid */
  hideAlign?: boolean;
  /** Hide insert buttons if not wanted */
  hideInsert?: boolean;
  onStatus?: (msg: string) => void;
}

type AnyFabricCanvas = {
  getActiveObject?: () => any;
  getZoom?: () => number;
  getWidth?: () => number;
  getHeight?: () => number;
  add?: (...objs: any[]) => any;
  remove?: (...objs: any[]) => any;
  setActiveObject?: (obj: any) => any;
  discardActiveObject?: () => any;
  requestRenderAll?: () => void;
  renderAll?: () => void;
  bringObjectToFront?: (obj: any) => void;
  bringObjectForward?: (obj: any) => void;
  sendObjectBackwards?: (obj: any) => void;
  sendObjectToBack?: (obj: any) => void;
  bringToFront?: (obj: any) => void;
  bringForward?: (obj: any) => void;
  sendBackwards?: (obj: any) => void;
  sendToBack?: (obj: any) => void;
};

export function FabricQuickToolsBar({
  fabricRef,
  logicalDims,
  locale = 'en',
  theme = 'dark',
  hideAlign = false,
  hideInsert = false,
  onStatus,
}: FabricQuickToolsBarProps) {
  const safeLocale: PosterSizeLocale =
    locale === 'tr' || locale === 'id' ? locale : 'en';
  const c = COPY[safeLocale];

  const [fontQuery, setFontQuery] = useState('');
  const [selectedFont, setSelectedFont] = useState<string>('Playfair Display');
  const [showQrInput, setShowQrInput] = useState(false);
  const [qrValue, setQrValue] = useState('https://open.spotify.com');
  const [isLocked, setIsLocked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredFonts = useMemo(() => {
    const q = fontQuery.trim().toLowerCase();
    if (!q) return UNIFIED_FONT_NAMES;
    return UNIFIED_FONT_NAMES.filter((f) => f.toLowerCase().includes(q));
  }, [fontQuery]);

  const notify = (msg: string) => {
    setNotice(msg);
    if (onStatus) onStatus(msg);
    setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 1800);
  };

  const getCanvas = (): AnyFabricCanvas | null => {
    const raw = fabricRef.current;
    return raw && typeof raw === 'object' ? (raw as AnyFabricCanvas) : null;
  };

  const renderCanvas = (canvas: AnyFabricCanvas) => {
    if (typeof canvas.requestRenderAll === 'function') canvas.requestRenderAll();
    else if (typeof canvas.renderAll === 'function') canvas.renderAll();
  };

  const getActive = () => {
    const canvas = getCanvas();
    if (!canvas || typeof canvas.getActiveObject !== 'function') return null;
    const obj = canvas.getActiveObject();
    if (!obj) {
      notify(c.noSelection);
      return null;
    }
    return { canvas, obj };
  };

  const handleAlign = (mode: 'left' | 'cx' | 'right' | 'top' | 'cy' | 'bottom' | 'center') => {
    const pair = getActive();
    if (!pair) return;
    const { canvas, obj } = pair;
    const zoom = typeof canvas.getZoom === 'function' ? canvas.getZoom() || 1 : 1;
    const cw = logicalDims.width || (typeof canvas.getWidth === 'function' ? canvas.getWidth() / zoom : 600);
    const ch = logicalDims.height || (typeof canvas.getHeight === 'function' ? canvas.getHeight() / zoom : 800);

    const bound = obj.getBoundingRect();
    const lLeft = bound.left / zoom;
    const lTop = bound.top / zoom;
    const lW = bound.width / zoom;
    const lH = bound.height / zoom;

    let dx = 0;
    let dy = 0;
    if (mode === 'left') dx = -lLeft;
    else if (mode === 'cx' || mode === 'center') dx = cw / 2 - (lLeft + lW / 2);
    else if (mode === 'right') dx = cw - (lLeft + lW);

    if (mode === 'top') dy = -lTop;
    else if (mode === 'cy' || mode === 'center') dy = ch / 2 - (lTop + lH / 2);
    else if (mode === 'bottom') dy = ch - (lTop + lH);

    obj.set({
      left: (obj.left ?? 0) + dx,
      top: (obj.top ?? 0) + dy,
    });
    if (typeof obj.setCoords === 'function') obj.setCoords();
    renderCanvas(canvas);
  };

  const handleFlip = (axis: 'x' | 'y') => {
    const pair = getActive();
    if (!pair) return;
    const { canvas, obj } = pair;
    if (axis === 'x') obj.set({ flipX: !obj.flipX });
    else obj.set({ flipY: !obj.flipY });
    renderCanvas(canvas);
  };

  const handleRotate = (delta: number | 'reset') => {
    const pair = getActive();
    if (!pair) return;
    const { canvas, obj } = pair;
    const nextAngle = delta === 'reset' ? 0 : ((obj.angle ?? 0) + delta + 360) % 360;
    obj.set({ angle: nextAngle });
    if (typeof obj.setCoords === 'function') obj.setCoords();
    renderCanvas(canvas);
  };

  const handleOrder = (dir: 'front' | 'up' | 'down' | 'back') => {
    const pair = getActive();
    if (!pair) return;
    const { canvas, obj } = pair;
    if (dir === 'front') {
      if (canvas.bringObjectToFront) canvas.bringObjectToFront(obj);
      else if (canvas.bringToFront) canvas.bringToFront(obj);
    } else if (dir === 'up') {
      if (canvas.bringObjectForward) canvas.bringObjectForward(obj);
      else if (canvas.bringForward) canvas.bringForward(obj);
    } else if (dir === 'down') {
      if (canvas.sendObjectBackwards) canvas.sendObjectBackwards(obj);
      else if (canvas.sendBackwards) canvas.sendBackwards(obj);
    } else if (dir === 'back') {
      if (canvas.sendObjectToBack) canvas.sendObjectToBack(obj);
      else if (canvas.sendToBack) canvas.sendToBack(obj);
    }
    renderCanvas(canvas);
  };

  const handleDuplicate = async () => {
    const pair = getActive();
    if (!pair) return;
    const { canvas, obj } = pair;
    if (typeof obj.clone !== 'function' || !canvas.add) return;
    try {
      const cloned = await obj.clone();
      cloned.set({
        left: (obj.left ?? 0) + 18,
        top: (obj.top ?? 0) + 18,
      });
      canvas.add(cloned);
      if (canvas.setActiveObject) canvas.setActiveObject(cloned);
      renderCanvas(canvas);
    } catch {
      // Ignore uncloneable object edge case
    }
  };

  const handleToggleLock = () => {
    const pair = getActive();
    if (!pair) return;
    const { canvas, obj } = pair;
    const currentlyLocked = Boolean(obj.lockMovementX && obj.lockMovementY);
    const nextLocked = !currentlyLocked;
    obj.set({
      lockMovementX: nextLocked,
      lockMovementY: nextLocked,
      lockScalingX: nextLocked,
      lockScalingY: nextLocked,
      lockRotation: nextLocked,
      hasControls: !nextLocked,
    });
    setIsLocked(nextLocked);
    renderCanvas(canvas);
    notify(nextLocked ? c.locked : c.unlocked);
  };

  const handleDelete = () => {
    const pair = getActive();
    if (!pair) return;
    const { canvas, obj } = pair;
    if (canvas.remove) {
      if (obj.type === 'activeselection' && typeof obj.getObjects === 'function') {
        obj.getObjects().forEach((child: any) => canvas.remove?.(child));
      } else {
        canvas.remove(obj);
      }
    }
    if (canvas.discardActiveObject) canvas.discardActiveObject();
    renderCanvas(canvas);
  };

  const handleApplyFont = async (fontName: string) => {
    setSelectedFont(fontName);
    await ensureUnifiedFontLoaded(fontName);
    const pair = getActive();
    if (!pair) return;
    const { canvas, obj } = pair;
    const applyToObj = (target: any) => {
      if (target && typeof target.set === 'function' && ('fontFamily' in target || target.text !== undefined)) {
        target.set({ fontFamily: fontName });
        if (typeof target.initDimensions === 'function') target.initDimensions();
        if (typeof target.setCoords === 'function') target.setCoords();
      }
    };
    if (obj.type === 'activeselection' && typeof obj.getObjects === 'function') {
      obj.getObjects().forEach(applyToObj);
    } else {
      applyToObj(obj);
    }
    renderCanvas(canvas);
  };

  const handleAddText = async () => {
    const canvas = getCanvas();
    if (!canvas || !canvas.add) return;
    await ensureUnifiedFontLoaded(selectedFont);
    const cw = logicalDims.width || 600;
    const ch = logicalDims.height || 800;
    const txt = new fabric.IText('CUSTOM TEXT', {
      left: cw / 2,
      top: ch / 2,
      originX: 'center',
      originY: 'center',
      fontFamily: selectedFont,
      fontSize: Math.max(18, Math.round(cw * 0.055)),
      fill: '#18181b',
      textAlign: 'center',
    });
    canvas.add(txt);
    if (canvas.setActiveObject) canvas.setActiveObject(txt);
    renderCanvas(canvas);
  };

  const handleAddDivider = () => {
    const canvas = getCanvas();
    if (!canvas || !canvas.add) return;
    const cw = logicalDims.width || 600;
    const ch = logicalDims.height || 800;
    const bar = new fabric.Rect({
      left: cw / 2,
      top: ch / 2,
      originX: 'center',
      originY: 'center',
      width: Math.round(cw * 0.4),
      height: Math.max(2, Math.round(cw * 0.004)),
      fill: '#18181b',
    });
    canvas.add(bar);
    if (canvas.setActiveObject) canvas.setActiveObject(bar);
    renderCanvas(canvas);
  };

  const handleInsertQr = async () => {
    const canvas = getCanvas();
    const content = qrValue.trim();
    if (!canvas || !canvas.add || !content) return;
    try {
      const dataUrl = await QRCode.toDataURL(content, {
        width: 480,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
      });
      const img = await fabric.FabricImage.fromURL(dataUrl);
      const cw = logicalDims.width || 600;
      const ch = logicalDims.height || 800;
      const targetSize = Math.round(cw * 0.16);
      const scale = targetSize / Math.max(img.width || 480, 1);
      img.set({
        left: cw / 2,
        top: ch * 0.85,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale,
      });
      canvas.add(img);
      if (canvas.setActiveObject) canvas.setActiveObject(img);
      renderCanvas(canvas);
      setShowQrInput(false);
    } catch {
      notify('QR failed');
    }
  };

  const isLight = theme === 'light';
  const wrapClass = isLight
    ? 'rounded-xl border border-neutral-200 bg-neutral-50/90 p-2.5 text-neutral-900 space-y-2.5'
    : 'rounded-xl border border-white/10 bg-neutral-900/70 p-2.5 text-neutral-100 space-y-2.5';
  const labelClass = isLight
    ? 'text-[10px] font-bold uppercase tracking-wider text-neutral-500'
    : 'text-[10px] font-bold uppercase tracking-wider text-neutral-400';
  const btnClass = isLight
    ? 'inline-flex items-center justify-center gap-1 rounded-md border border-neutral-200 bg-white px-1.5 py-1.5 text-[10px] font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E]'
    : 'inline-flex items-center justify-center gap-1 rounded-md border border-white/10 bg-neutral-950/70 px-1.5 py-1.5 text-[10px] font-semibold text-neutral-300 transition hover:border-[#F1641E] hover:text-white';
  const inputClass = isLight
    ? 'w-full rounded-md border border-neutral-300 bg-white px-2 py-1 text-[11px] text-neutral-900 focus:border-[#F1641E] focus:outline-none'
    : 'w-full rounded-md border border-white/15 bg-neutral-950 px-2 py-1 text-[11px] text-white focus:border-[#F1641E] focus:outline-none';

  return (
    <div className={wrapClass}>
      <div className="flex items-center justify-between gap-2">
        <span className={labelClass}>{c.title}</span>
        {notice && (
          <span className="text-[10px] font-semibold text-[#F1641E]">{notice}</span>
        )}
      </div>

      {/* Align */}
      {!hideAlign && (
        <div className="space-y-1">
          <div className={labelClass}>{c.align}</div>
          <div className="grid grid-cols-7 gap-1">
            <button type="button" title="Left" onClick={() => handleAlign('left')} className={btnClass}>
              <AlignStartVertical className="h-3 w-3" />
            </button>
            <button type="button" title="Center X" onClick={() => handleAlign('cx')} className={btnClass}>
              <AlignCenterVertical className="h-3 w-3" />
            </button>
            <button type="button" title="Right" onClick={() => handleAlign('right')} className={btnClass}>
              <AlignEndVertical className="h-3 w-3" />
            </button>
            <button type="button" title="Top" onClick={() => handleAlign('top')} className={btnClass}>
              <AlignStartHorizontal className="h-3 w-3" />
            </button>
            <button type="button" title="Center Y" onClick={() => handleAlign('cy')} className={btnClass}>
              <AlignCenterHorizontal className="h-3 w-3" />
            </button>
            <button type="button" title="Bottom" onClick={() => handleAlign('bottom')} className={btnClass}>
              <AlignEndHorizontal className="h-3 w-3" />
            </button>
            <button type="button" title={c.center} onClick={() => handleAlign('center')} className={btnClass}>
              <Target className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {/* Transform */}
      <div className="space-y-1">
        <div className={labelClass}>{c.transform}</div>
        <div className="grid grid-cols-5 gap-1">
          <button type="button" title="Flip H" onClick={() => handleFlip('x')} className={btnClass}>
            <FlipHorizontal2 className="h-3 w-3" />
          </button>
          <button type="button" title="Flip V" onClick={() => handleFlip('y')} className={btnClass}>
            <FlipVertical2 className="h-3 w-3" />
          </button>
          <button type="button" title="-90°" onClick={() => handleRotate(-90)} className={btnClass}>
            <RotateCcw className="h-3 w-3" />
          </button>
          <button type="button" title="+90°" onClick={() => handleRotate(90)} className={btnClass}>
            <RotateCw className="h-3 w-3" />
          </button>
          <button type="button" title="0°" onClick={() => handleRotate('reset')} className={btnClass}>
            <span>0°</span>
          </button>
        </div>
      </div>

      {/* Order & Actions */}
      <div className="space-y-1">
        <div className={labelClass}>{c.layers}</div>
        <div className="grid grid-cols-7 gap-1">
          <button type="button" title="Front" onClick={() => handleOrder('front')} className={btnClass}>
            <ArrowUpToLine className="h-3 w-3" />
          </button>
          <button type="button" title="Up" onClick={() => handleOrder('up')} className={btnClass}>
            <ArrowUp className="h-3 w-3" />
          </button>
          <button type="button" title="Down" onClick={() => handleOrder('down')} className={btnClass}>
            <ArrowDown className="h-3 w-3" />
          </button>
          <button type="button" title="Back" onClick={() => handleOrder('back')} className={btnClass}>
            <ArrowDownToLine className="h-3 w-3" />
          </button>
          <button type="button" title="Duplicate" onClick={handleDuplicate} className={btnClass}>
            <CopyPlus className="h-3 w-3" />
          </button>
          <button type="button" title={isLocked ? c.locked : c.unlocked} onClick={handleToggleLock} className={btnClass}>
            {isLocked ? <Lock className="h-3 w-3 text-[#F1641E]" /> : <Unlock className="h-3 w-3" />}
          </button>
          <button
            type="button"
            title="Delete"
            onClick={handleDelete}
            className={`${btnClass} hover:!border-red-500 hover:!text-red-500`}
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Unified 191 Fonts Quick Switcher */}
      <div className="space-y-1">
        <div className={labelClass}>{c.font}</div>
        <input
          type="text"
          value={fontQuery}
          onChange={(e) => setFontQuery(e.target.value)}
          placeholder={c.fontSearch}
          className={inputClass}
        />
        <div className="flex gap-1">
          <select
            value={selectedFont}
            onChange={(e) => handleApplyFont(e.target.value)}
            className={`${inputClass} flex-1`}
          >
            {filteredFonts.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => handleApplyFont(selectedFont)}
            className="shrink-0 rounded-md bg-[#F1641E] px-2 text-[10px] font-bold text-white hover:bg-[#D95314]"
          >
            {c.applyFont}
          </button>
        </div>
      </div>

      {/* Quick Insert */}
      {!hideInsert && (
        <div className="space-y-1.5">
          <div className={labelClass}>{c.insert}</div>
          <div className="grid grid-cols-3 gap-1">
            <button type="button" onClick={handleAddText} className={btnClass}>
              <Type className="h-3 w-3" />
              <span>{c.addText}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQrInput((v) => !v)}
              className={btnClass}
            >
              <QrCode className="h-3 w-3" />
              <span>{c.addQr}</span>
            </button>
            <button type="button" onClick={handleAddDivider} className={btnClass}>
              <Minus className="h-3 w-3" />
              <span>{c.addDivider}</span>
            </button>
          </div>
          {showQrInput && (
            <div className="flex gap-1">
              <input
                type="text"
                value={qrValue}
                onChange={(e) => setQrValue(e.target.value)}
                placeholder={c.qrPlaceholder}
                className={`${inputClass} flex-1`}
              />
              <button
                type="button"
                onClick={handleInsertQr}
                className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-[#F1641E] px-2 text-[10px] font-bold text-white hover:bg-[#D95314]"
              >
                <Plus className="h-3 w-3" />
                <span>{c.qrInsert}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
