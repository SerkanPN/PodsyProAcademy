'use client';

import React, { useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpToLine,
  ChevronDown,
  ChevronRight,
  Copy,
  Crop,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  History,
  Image as ImageIcon,
  Keyboard,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Lock,
  Maximize,
  Move,
  Palette,
  Pipette,
  Plus,
  QrCode,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Ungroup,
  Unlock,
  Upload,
  Wand2,
} from 'lucide-react';
import { PosterSizeControls } from '@/components/tools/shared/PosterSizeControls';
import type { ResolvedPosterDimensions } from '@/lib/tools/poster-dimensions';
import {
  getLayoutsForTool,
  STUDIO_FILTER_PRESETS,
  STUDIO_FRAME_OPTIONS,
  STUDIO_ICONS,
  STUDIO_PALETTE_PRESETS,
  STUDIO_SHAPES,
  STUDIO_STICKERS,
} from './studio-presets';
import type {
  StudioBlendMode,
  StudioContentState,
  StudioDocument,
  StudioLayer,
  StudioLayerType,
  StudioSectionId,
} from './studio-types';
import { STUDIO_SECTION_ORDER, type StudioCopy } from './studio-copy';
import { StudioContentModules } from './StudioContentModules';
import { extractDominantColorsFromImage, loadImageElement, uid } from './studio-utils';

interface StudioFixedInspectorProps {
  doc: StudioDocument;
  copy: StudioCopy;
  locale: 'en' | 'tr' | 'id';
  selectedLayerIds: string[];
  onSelectLayers: (ids: string[]) => void;
  openSections: Record<StudioSectionId, boolean>;
  onToggleSection: (id: StudioSectionId) => void;
  onPatchDoc: (patch: Partial<StudioDocument>) => void;
  onPatchContent: (patch: Partial<StudioContentState>) => void;
  onPatchColors: (patch: Partial<StudioDocument['colors']>) => void;
  onPatchFonts: (patch: Partial<StudioDocument['fonts']>) => void;
  onPatchFilters: (patch: Partial<StudioDocument['filters']>) => void;
  onPatchBorderShadow: (patch: Partial<StudioDocument['borderShadow']>) => void;
  onPatchView: (patch: Partial<StudioDocument['view']>) => void;
  onPatchBg: (patch: Partial<StudioDocument['bg']>) => void;
  onAddLayer: (type: StudioLayerType, extra?: Partial<StudioLayer>) => void;
  onUpdateLayer: (id: string, patch: Partial<StudioLayer>) => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onOrderLayer: (dir: 'front' | 'up' | 'down' | 'back') => void;
  onAlignSelected: (mode: 'left' | 'cx' | 'right' | 'top' | 'cy' | 'bottom' | 'center' | 'dist-h' | 'dist-v') => void;
  onGroupSelected: (group: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  historyIndex: number;
  historyLength: number;
  onScrubHistory: (idx: number) => void;
  onOpenFontModal: (target: keyof StudioDocument['fonts'] | 'layer') => void;
  onOpenCropModal: (target: 'base' | 'layer') => void;
  onOpenGallery: () => void;
  onOpenShortcuts: () => void;
  onResetDesign: () => void;
  onStartEyedropper: (target: string) => void;
  onExportPng: (dims: ResolvedPosterDimensions) => void;
  onExportJpeg: (dims: ResolvedPosterDimensions) => void;
  exporting: boolean;
  exportProgress: number | null;
  onCaptureCurrentToSlot: (idx: number) => void;
}

const SECTION_ICON: Record<StudioSectionId, React.ElementType> = {
  history: History,
  templates: LayoutTemplate,
  canvas: Maximize,
  transform: Move,
  align: AlignCenterHorizontal,
  layers: Layers,
  typography: Type,
  colors: Palette,
  border: Square,
  image: ImageIcon,
  filters: Wand2,
  decor: Sparkles,
  slots: LayoutGrid,
  content: Search,
};

const inputCls =
  'w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#F1641E] focus:outline-none';
const lblCls = 'mb-1 block text-[10px] font-semibold text-zinc-400';
const btnCls =
  'inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-[#F1641E] hover:text-white disabled:opacity-45';

export function StudioFixedInspector({
  doc,
  copy,
  locale,
  selectedLayerIds,
  onSelectLayers,
  openSections,
  onToggleSection,
  onPatchDoc,
  onPatchContent,
  onPatchColors,
  onPatchFonts,
  onPatchFilters,
  onPatchBorderShadow,
  onPatchView,
  onPatchBg,
  onAddLayer,
  onUpdateLayer,
  onDeleteSelected,
  onDuplicateSelected,
  onOrderLayer,
  onAlignSelected,
  onGroupSelected,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  historyIndex,
  historyLength,
  onScrubHistory,
  onOpenFontModal,
  onOpenCropModal,
  onOpenGallery,
  onOpenShortcuts,
  onResetDesign,
  onStartEyedropper,
  onExportPng,
  onExportJpeg,
  exporting,
  exportProgress,
  onCaptureCurrentToSlot,
}: StudioFixedInspectorProps) {
  const [stickerSearch, setStickerSearch] = useState('');
  const [stickerCat, setStickerCat] = useState<string>('all');
  const [renamePrefix, setRenamePrefix] = useState('');
  const [renameSuffix, setRenameSuffix] = useState('');
  const [qrInput, setQrInput] = useState(doc.content.qrUrl || 'https://podsy.pro');
  const [barcodeInput, setBarcodeInput] = useState(doc.content.barcodeValue || '880202648219');

  const selectedLayer =
    selectedLayerIds.length > 0
      ? doc.layers.find((l) => l.id === selectedLayerIds[0]) || null
      : null;

  const layouts = getLayoutsForTool(doc.toolSlug);

  const readFileDataUrl = (file: File): Promise<string> =>
    new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(typeof r.result === 'string' ? r.result : '');
      r.readAsDataURL(file);
    });

  const handleScanDominantColors = async () => {
    const src = doc.content.photoUrl || doc.bg.imageUrl || doc.content.polaroidPhotos.find((p) => p.url)?.url;
    if (src) {
      const img = await loadImageElement(src);
      if (img) {
        const cols = extractDominantColorsFromImage(img, 6);
        if (cols.length) onPatchDoc({ dominantColors: cols });
      }
    }
  };

  const scrollToSection = (id: StudioSectionId) => {
    if (!openSections[id]) onToggleSection(id);
    const el = document.getElementById(`studio-sec-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const filteredStickers = STUDIO_STICKERS.filter((st) => {
    if (stickerCat !== 'all' && st.category !== stickerCat) return false;
    if (!stickerSearch.trim()) return true;
    return st.label.toLowerCase().includes(stickerSearch.toLowerCase());
  });

  return (
    <aside className="flex w-full shrink-0 border-b border-zinc-800 bg-[#151518] lg:h-[calc(100vh-124px)] lg:w-[372px] lg:border-r lg:border-b-0">
      {/* Slim fixed Icon Rail for instant jump to any of the 14 blocks */}
      <nav
        aria-label="Studio editing blocks"
        className="hidden w-11 shrink-0 flex-col items-center gap-0.5 overflow-y-auto border-r border-zinc-800/80 bg-[#111114] py-2 sm:flex"
      >
        {STUDIO_SECTION_ORDER.map((id) => {
          const Icon = SECTION_ICON[id];
          const active = openSections[id];
          return (
            <button
              key={id}
              type="button"
              title={copy.sections[id].label}
              onClick={() => scrollToSection(id)}
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                active
                  ? 'bg-[#F1641E]/20 text-[#F1641E]'
                  : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </nav>

      {/* Main Scrollable 14-Block Fixed Inspector */}
      <div className="flex-1 overflow-y-auto">
        {STUDIO_SECTION_ORDER.map((secId) => {
          const Icon = SECTION_ICON[secId];
          const isOpen = !!openSections[secId];

          return (
            <section
              key={secId}
              id={`studio-sec-${secId}`}
              className="border-b border-zinc-800/80"
            >
              <button
                type="button"
                onClick={() => onToggleSection(secId)}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-white/[0.03]"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-zinc-100">
                  <Icon className={`h-3.5 w-3.5 ${isOpen ? 'text-[#F1641E]' : 'text-zinc-400'}`} />
                  <span className="truncate">{copy.sections[secId].label}</span>
                </span>
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                )}
              </button>

              {isOpen && (
                <div className="space-y-3 px-3.5 pb-4 pt-1 text-xs">
                  {/* 1. HISTORY, SESSION & SAVED */}
                  {secId === 'history' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" disabled={!canUndo} onClick={onUndo} className={btnCls}>
                          <Undo2 className="h-3.5 w-3.5" /> {copy.undo}
                        </button>
                        <button type="button" disabled={!canRedo} onClick={onRedo} className={btnCls}>
                          <Redo2 className="h-3.5 w-3.5" /> {copy.redo}
                        </button>
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-[10px] text-zinc-400">
                          <span>History Scrubber</span>
                          <span className="font-mono tabular-nums">
                            {historyIndex + 1}/{historyLength}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, historyLength - 1)}
                          value={historyIndex}
                          onChange={(e) => onScrubHistory(Number(e.target.value))}
                          className="w-full accent-[#F1641E]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" onClick={onOpenGallery} className={btnCls}>
                          <Save className="h-3.5 w-3.5" /> {copy.savedGallery.split(' ')[0]}
                        </button>
                        <button type="button" onClick={onOpenShortcuts} className={btnCls}>
                          <Keyboard className="h-3.5 w-3.5" /> {copy.shortcuts}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={onResetDesign}
                        className={`${btnCls} w-full text-amber-300 hover:border-amber-400`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> {copy.resetAll}
                      </button>
                    </div>
                  )}

                  {/* 2. TEMPLATES, THEMES & LAYOUT */}
                  {secId === 'templates' && (
                    <div className="space-y-2.5">
                      <div>
                        <label className={lblCls}>Layout Mode</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {layouts.map((ly) => (
                            <button
                              key={ly.id}
                              type="button"
                              onClick={() => onPatchContent({ layoutMode: ly.id })}
                              className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                                doc.content.layoutMode === ly.id
                                  ? 'border-[#F1641E] bg-[#F1641E] text-white'
                                  : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600'
                              }`}
                            >
                              {ly.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className={lblCls}>Curated Themes</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {STUDIO_PALETTE_PRESETS.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                onPatchContent({ themeId: p.id });
                                onPatchColors({
                                  outerBg: p.outerBg,
                                  paper: p.paper,
                                  ink: p.ink,
                                  text: p.ink,
                                  accent: p.accent,
                                  activeMonth: p.accent,
                                  badge: p.accent,
                                  wave: p.accent,
                                });
                                onPatchBg({ color: p.outerBg });
                              }}
                              className={`flex flex-col gap-1 rounded-lg border p-2 text-left transition ${
                                doc.content.themeId === p.id
                                  ? 'border-[#F1641E] bg-[#F1641E]/10'
                                  : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'
                              }`}
                            >
                              <div className="flex gap-0.5">
                                {p.colors.map((hex) => (
                                  <span key={hex} className="h-3 flex-1 rounded-sm" style={{ backgroundColor: hex }} />
                                ))}
                              </div>
                              <span className="truncate text-[10px] font-semibold text-zinc-200">{p.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 3. SIZE, CANVAS & VIEW */}
                  {secId === 'canvas' && (
                    <div className="space-y-2.5">
                      <PosterSizeControls
                        locale={locale}
                        theme="dark"
                        compact
                        orientation={doc.orientation}
                        ratioId={doc.ratioId}
                        customWidthIn={doc.customWidthIn}
                        customHeightIn={doc.customHeightIn}
                        onOrientationChange={(orientation) => onPatchDoc({ orientation })}
                        onRatioChange={(ratioId) => onPatchDoc({ ratioId })}
                        onCustomSizeChange={(customWidthIn, customHeightIn) =>
                          onPatchDoc({ customWidthIn, customHeightIn })
                        }
                        onDownloadPng={onExportPng}
                        onDownloadJpeg={onExportJpeg}
                        exportFilenamePrefix={doc.toolSlug}
                        exporting={exporting}
                        exportProgress={exportProgress}
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                          <input type="checkbox" checked={doc.view.showGrid} onChange={(e) => onPatchView({ showGrid: e.target.checked })} className="accent-[#F1641E]" /> Grid (G)
                        </label>
                        <label className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                          <input type="checkbox" checked={doc.view.showRulers} onChange={(e) => onPatchView({ showRulers: e.target.checked })} className="accent-[#F1641E]" /> Rulers (R)
                        </label>
                        <label className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                          <input type="checkbox" checked={doc.view.showGuides} onChange={(e) => onPatchView({ showGuides: e.target.checked })} className="accent-[#F1641E]" /> Print Guides
                        </label>
                        <label className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                          <input type="checkbox" checked={doc.view.snapEnabled} onChange={(e) => onPatchView({ snapEnabled: e.target.checked })} className="accent-[#F1641E]" /> Snap Guides
                        </label>
                      </div>
                      <div>
                        <span className={lblCls}>Inner Padding ({doc.view.paddingPx}px)</span>
                        <input type="range" min={0} max={90} value={doc.view.paddingPx} onChange={(e) => onPatchView({ paddingPx: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                      </div>
                      <div className="flex flex-wrap gap-3 text-[11px] text-zinc-300">
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" checked={doc.view.showFrame} onChange={(e) => onPatchView({ showFrame: e.target.checked })} className="accent-[#F1641E]" /> Frame View
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" checked={doc.view.galleryFrameView} onChange={(e) => onPatchView({ galleryFrameView: e.target.checked })} className="accent-[#F1641E]" /> Gallery View
                        </label>
                      </div>
                      {(doc.view.showFrame || doc.view.galleryFrameView) && (
                        <div className="grid grid-cols-3 gap-1">
                          {STUDIO_FRAME_OPTIONS.map((fr) => (
                            <button
                              key={fr.id}
                              type="button"
                              onClick={() => onPatchView({ frameStyle: fr.id })}
                              className={`rounded-md border px-1.5 py-1 text-[10px] font-semibold ${
                                doc.view.frameStyle === fr.id
                                  ? 'border-[#F1641E] bg-[#F1641E] text-white'
                                  : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                              }`}
                            >
                              {fr.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 4. SELECTION, POSITION & TRANSFORM */}
                  {secId === 'transform' && (
                    <div className="space-y-2.5">
                      {selectedLayer ? (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <div><label className={lblCls}>X (%)</label><input type="number" className={inputCls} value={Math.round(selectedLayer.x)} onChange={(e) => onUpdateLayer(selectedLayer.id, { x: Number(e.target.value) })} /></div>
                            <div><label className={lblCls}>Y (%)</label><input type="number" className={inputCls} value={Math.round(selectedLayer.y)} onChange={(e) => onUpdateLayer(selectedLayer.id, { y: Number(e.target.value) })} /></div>
                            <div><label className={lblCls}>W (%)</label><input type="number" className={inputCls} value={Math.round(selectedLayer.w)} onChange={(e) => onUpdateLayer(selectedLayer.id, { w: Number(e.target.value) })} /></div>
                            <div><label className={lblCls}>H (%)</label><input type="number" className={inputCls} value={Math.round(selectedLayer.h)} onChange={(e) => onUpdateLayer(selectedLayer.id, { h: Number(e.target.value) })} /></div>
                            <div><label className={lblCls}>Offset X (px)</label><input type="number" className={inputCls} value={selectedLayer.offsetX} onChange={(e) => onUpdateLayer(selectedLayer.id, { offsetX: Number(e.target.value) })} /></div>
                            <div><label className={lblCls}>Offset Y (px)</label><input type="number" className={inputCls} value={selectedLayer.offsetY} onChange={(e) => onUpdateLayer(selectedLayer.id, { offsetY: Number(e.target.value) })} /></div>
                          </div>
                          <div>
                            <span className={lblCls}>Scale ({selectedLayer.scale}%)</span>
                            <input type="range" min={20} max={250} value={selectedLayer.scale} onChange={(e) => onUpdateLayer(selectedLayer.id, { scale: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                          </div>
                          <div>
                            <span className={lblCls}>Rotate ({selectedLayer.rotation}° · Shift snaps 15°)</span>
                            <input type="range" min={-180} max={180} value={selectedLayer.rotation} onChange={(e) => onUpdateLayer(selectedLayer.id, { rotation: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {[
                              { l: 'TL', x: 18, y: 15 }, { l: 'TC', x: 50, y: 15 }, { l: 'TR', x: 82, y: 15 },
                              { l: 'ML', x: 18, y: 50 }, { l: 'C', x: 50, y: 50 }, { l: 'MR', x: 82, y: 50 },
                              { l: 'BL', x: 18, y: 85 }, { l: 'BC', x: 50, y: 85 }, { l: 'BR', x: 82, y: 85 },
                            ].map((pt) => (
                              <button key={pt.l} type="button" onClick={() => onUpdateLayer(selectedLayer.id, { x: pt.x, y: pt.y })} className={btnCls}>
                                {pt.l}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center justify-center gap-1.5">
                            <button type="button" onClick={() => onUpdateLayer(selectedLayer.id, { x: selectedLayer.x - 1 })} className={btnCls}><ArrowLeft className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => onUpdateLayer(selectedLayer.id, { y: selectedLayer.y - 1 })} className={btnCls}><ArrowUp className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => onUpdateLayer(selectedLayer.id, { y: selectedLayer.y + 1 })} className={btnCls}><ArrowDown className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => onUpdateLayer(selectedLayer.id, { x: selectedLayer.x + 1 })} className={btnCls}><ArrowRight className="h-3.5 w-3.5" /></button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button type="button" onClick={() => onUpdateLayer(selectedLayer.id, { x: 50, y: 50, offsetX: 0, offsetY: 0, rotation: 0, scale: 100 })} className={btnCls}>
                              Reset Pos
                            </button>
                            <button type="button" onClick={() => onSelectLayers([selectedLayer.id])} className={btnCls}>
                              Single Select
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2">
                          <div className="text-[11px] text-zinc-500">{copy.noLayerSelected}</div>
                          <div><span className={lblCls}>Content Vertical Pos ({doc.view.contentVerticalPct}%)</span><input type="range" min={0} max={100} value={doc.view.contentVerticalPct} onChange={(e) => onPatchView({ contentVerticalPct: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></div>
                          <div><span className={lblCls}>Content Width ({doc.view.contentWidthPct}%)</span><input type="range" min={40} max={100} value={doc.view.contentWidthPct} onChange={(e) => onPatchView({ contentWidthPct: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></div>
                          <div><span className={lblCls}>Content Scale ({doc.view.contentScale}%)</span><input type="range" min={50} max={150} value={doc.view.contentScale} onChange={(e) => onPatchView({ contentScale: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></div>
                          <button type="button" onClick={() => onPatchView({ contentVerticalPct: 50, contentWidthPct: 100, contentScale: 100, contentOffsetX: 0, contentOffsetY: 0 })} className={`${btnCls} w-full`}>
                            Reset Artwork Transform
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 5. ALIGN, DISTRIBUTE & GROUP */}
                  {secId === 'align' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-4 gap-1">
                        <button type="button" disabled={!selectedLayer} onClick={() => onAlignSelected('left')} title="Left" className={btnCls}><AlignStartVertical className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => onAlignSelected('cx')} title="Center X" className={btnCls}><AlignCenterVertical className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => onAlignSelected('right')} title="Right" className={btnCls}><AlignEndVertical className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => onAlignSelected('center')} title="Center Both" className={btnCls}><Maximize className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => onAlignSelected('top')} title="Top" className={btnCls}><AlignStartHorizontal className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => onAlignSelected('cy')} title="Center Y" className={btnCls}><AlignCenterHorizontal className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => onAlignSelected('bottom')} title="Bottom" className={btnCls}><AlignEndHorizontal className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => selectedLayer && onUpdateLayer(selectedLayer.id, { flipH: !selectedLayer.flipH })} title="Flip H" className={btnCls}><FlipHorizontal2 className="h-3.5 w-3.5" /></button>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        <button type="button" disabled={!selectedLayer} onClick={() => selectedLayer && onUpdateLayer(selectedLayer.id, { flipV: !selectedLayer.flipV })} className={btnCls}><FlipVertical2 className="h-3.5 w-3.5" /> Flip V</button>
                        <button type="button" disabled={selectedLayerIds.length < 3} onClick={() => onAlignSelected('dist-h')} className={btnCls}><AlignHorizontalDistributeCenter className="h-3.5 w-3.5" /> Dist H</button>
                        <button type="button" disabled={selectedLayerIds.length < 3} onClick={() => onAlignSelected('dist-v')} className={btnCls}><AlignVerticalDistributeCenter className="h-3.5 w-3.5" /> Dist V</button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" disabled={selectedLayerIds.length < 2} onClick={() => onGroupSelected(true)} className={btnCls}><Group className="h-3.5 w-3.5" /> Group</button>
                        <button type="button" disabled={!selectedLayer?.groupId} onClick={() => onGroupSelected(false)} className={btnCls}><Ungroup className="h-3.5 w-3.5" /> Ungroup</button>
                      </div>
                    </div>
                  )}

                  {/* 6. LAYERS */}
                  {secId === 'layers' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" onClick={() => onAddLayer('text')} className={btnCls}><Plus className="h-3 w-3" /> {copy.addText}</button>
                        <label className={`${btnCls} cursor-pointer`}>
                          <ImageIcon className="h-3 w-3" /> {copy.addImage}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await readFileDataUrl(f);
                              onAddLayer('image', { imageUrl: url, name: f.name });
                            }}
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        <button type="button" disabled={!selectedLayer} onClick={() => onOrderLayer('front')} title="To Front" className={btnCls}><ArrowUpToLine className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => onOrderLayer('up')} title="Forward" className={btnCls}><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => onOrderLayer('down')} title="Backward" className={btnCls}><ArrowDown className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={!selectedLayer} onClick={() => onOrderLayer('back')} title="To Back" className={btnCls}><ArrowDownToLine className="h-3.5 w-3.5" /></button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" onClick={() => onPatchDoc({ layers: doc.layers.map((l) => ({ ...l, locked: true })) })} className={btnCls}><Lock className="h-3 w-3" /> Lock All</button>
                        <button type="button" onClick={() => onPatchDoc({ layers: doc.layers.map((l) => ({ ...l, locked: false })) })} className={btnCls}><Unlock className="h-3 w-3" /> Unlock All</button>
                      </div>
                      {doc.layers.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-zinc-800 p-3 text-center text-[11px] text-zinc-500">
                          {copy.emptyLayers}
                        </div>
                      ) : (
                        <div className="max-h-48 space-y-1 overflow-y-auto">
                          {[...doc.layers].reverse().map((l) => {
                            const sel = selectedLayerIds.includes(l.id);
                            return (
                              <div
                                key={l.id}
                                onClick={(e) =>
                                  onSelectLayers(
                                    e.shiftKey
                                      ? sel ? selectedLayerIds.filter((x) => x !== l.id) : [...selectedLayerIds, l.id]
                                      : [l.id]
                                  )
                                }
                                className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] transition ${
                                  sel ? 'border-[#F1641E] bg-[#F1641E]/15 text-white' : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                                }`}
                              >
                                <span className="min-w-0 flex-1 truncate font-medium">{l.name}</span>
                                <button type="button" onClick={(e) => { e.stopPropagation(); onUpdateLayer(l.id, { visible: !l.visible }); }} className="text-zinc-400 hover:text-white">
                                  {l.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                                </button>
                                <button type="button" onClick={(e) => { e.stopPropagation(); onUpdateLayer(l.id, { locked: !l.locked }); }} className="text-zinc-400 hover:text-white">
                                  {l.locked ? <Lock className="h-3 w-3 text-amber-400" /> : <Unlock className="h-3 w-3" />}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      {selectedLayer && (
                        <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/70 p-2">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className={lblCls}>Blend Mode</label>
                              <select
                                className={inputCls}
                                value={selectedLayer.blendMode}
                                onChange={(e) =>
                                  onUpdateLayer(selectedLayer.id, {
                                    blendMode: e.target.value as StudioBlendMode,
                                  })
                                }
                              >
                                <option value="source-over">Normal</option>
                                <option value="multiply">Multiply</option>
                                <option value="screen">Screen</option>
                                <option value="overlay">Overlay</option>
                                <option value="darken">Darken</option>
                                <option value="lighten">Lighten</option>
                                <option value="soft-light">Soft Light</option>
                              </select>
                            </div>
                            <div>
                              <label className={lblCls}>Opacity ({selectedLayer.opacity}%)</label>
                              <input
                                type="range"
                                min={5}
                                max={100}
                                value={selectedLayer.opacity}
                                onChange={(e) =>
                                  onUpdateLayer(selectedLayer.id, {
                                    opacity: Number(e.target.value),
                                  })
                                }
                                className="mt-2 w-full accent-[#F1641E]"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button type="button" onClick={onDuplicateSelected} className={btnCls}><Copy className="h-3 w-3" /> Duplicate</button>
                            <button type="button" onClick={onDeleteSelected} className={`${btnCls} text-red-400 hover:border-red-500`}><Trash2 className="h-3 w-3" /> Delete</button>
                          </div>
                        </div>
                      )}
                      <div className="flex gap-1.5">
                        <input className={inputCls} placeholder="Prefix" value={renamePrefix} onChange={(e) => setRenamePrefix(e.target.value)} />
                        <input className={inputCls} placeholder="Suffix" value={renameSuffix} onChange={(e) => setRenameSuffix(e.target.value)} />
                        <button
                          type="button"
                          className={btnCls}
                          onClick={() =>
                            onPatchDoc({
                              layers: doc.layers.map((l) => ({
                                ...l,
                                name: `${renamePrefix}${l.name}${renameSuffix}`.trim() || l.name,
                              })),
                            })
                          }
                        >
                          Rename
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 7. TEXT & TYPOGRAPHY */}
                  {secId === 'typography' && (
                    <div className="space-y-2.5">
                      {selectedLayer && (selectedLayer.type === 'text' || selectedLayer.type === 'arc-text' || selectedLayer.type === 'badge' || selectedLayer.type === 'brand-bar') && (
                        <div className="space-y-2 rounded-lg border border-[#F1641E]/40 bg-[#F1641E]/5 p-2">
                          <div className="text-[10px] font-bold text-[#FF9B6B]">Selected Layer Text</div>
                          <input className={inputCls} value={selectedLayer.text || ''} onChange={(e) => onUpdateLayer(selectedLayer.id, { text: e.target.value })} />
                          <button type="button" onClick={() => onOpenFontModal('layer')} className={`${btnCls} w-full justify-between`}>
                            <span className="truncate">{selectedLayer.fontFamily || 'Oswald'}</span>
                            <span className="text-[10px] text-zinc-400">Change</span>
                          </button>
                          <div className="grid grid-cols-2 gap-2">
                            <div><label className={lblCls}>Size</label><input type="number" className={inputCls} value={selectedLayer.fontSize || 36} onChange={(e) => onUpdateLayer(selectedLayer.id, { fontSize: Number(e.target.value) })} /></div>
                            <div><label className={lblCls}>Color</label><input type="color" className="h-8 w-full rounded border border-zinc-700 bg-transparent" value={selectedLayer.textColor || '#1E1B18'} onChange={(e) => onUpdateLayer(selectedLayer.id, { textColor: e.target.value })} /></div>
                          </div>
                          {selectedLayer.type === 'arc-text' && (
                            <label className="block text-[10px] text-zinc-400">
                              Arc Curve ({selectedLayer.arcCurve ?? 140}°)
                              <input type="range" min={-360} max={360} value={selectedLayer.arcCurve ?? 140} onChange={(e) => onUpdateLayer(selectedLayer.id, { arcCurve: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                            </label>
                          )}
                        </div>
                      )}
                      <div className="space-y-1.5">
                        {(
                          [
                            ['title', 'Title Font'],
                            ['body', 'Body Font'],
                            ['date', 'Date Font'],
                            ['month', 'Month Font'],
                            ['label', 'Label Font'],
                            ['script', 'Handwriting / Script'],
                            ['spiral', 'Spiral Text Font'],
                          ] as const
                        ).map(([role, label]) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => onOpenFontModal(role)}
                            className={`${btnCls} w-full justify-between`}
                          >
                            <span className="text-zinc-400">{label}</span>
                            <span className="max-w-[145px] truncate text-white">{doc.fonts[role]}</span>
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={lblCls}>Text Case</label>
                          <select className={inputCls} value={doc.content.textCase} onChange={(e) => onPatchContent({ textCase: e.target.value as StudioContentState['textCase'] })}>
                            <option value="none">Normal</option>
                            <option value="upper">UPPER</option>
                            <option value="lower">lower</option>
                            <option value="title">Title Case</option>
                          </select>
                        </div>
                        <div>
                          <label className={lblCls}>Divider (px)</label>
                          <input type="number" min={0} max={16} className={inputCls} value={doc.content.dividerThickness} onChange={(e) => onPatchContent({ dividerThickness: Number(e.target.value) })} />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-zinc-300">
                        <input type="checkbox" checked={doc.content.showDivider} onChange={(e) => onPatchContent({ showDivider: e.target.checked })} className="accent-[#F1641E]" /> Show Dividers
                      </label>
                    </div>
                  )}

                  {/* 8. COLOR & BACKGROUND */}
                  {secId === 'colors' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <select className={inputCls} value={doc.bg.mode} onChange={(e) => onPatchBg({ mode: e.target.value as StudioDocument['bg']['mode'] })}>
                          <option value="solid">Solid Fill</option>
                          <option value="linear">Linear Gradient</option>
                          <option value="radial">Radial Gradient</option>
                          <option value="image">BG Photo</option>
                        </select>
                        <button type="button" onClick={() => onStartEyedropper('accent')} className={btnCls}>
                          <Pipette className="h-3.5 w-3.5" /> Eyedropper
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div><label className={lblCls}>BG Color 1</label><input type="color" className="h-8 w-full rounded border border-zinc-700 bg-transparent" value={doc.bg.color} onChange={(e) => { onPatchBg({ color: e.target.value }); onPatchColors({ outerBg: e.target.value }); }} /></div>
                        <div><label className={lblCls}>BG Color 2</label><input type="color" className="h-8 w-full rounded border border-zinc-700 bg-transparent" value={doc.bg.color2} onChange={(e) => onPatchBg({ color2: e.target.value })} /></div>
                      </div>
                      {doc.bg.mode === 'linear' && (
                        <label className="block text-[10px] text-zinc-400">
                          Gradient Angle ({doc.bg.angle}°)
                          <input type="range" min={0} max={360} value={doc.bg.angle} onChange={(e) => onPatchBg({ angle: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
                        </label>
                      )}
                      {doc.bg.mode === 'image' && (
                        <div className="space-y-1.5">
                          <label className={`${btnCls} w-full cursor-pointer`}>
                            <Upload className="h-3.5 w-3.5" /> Upload BG Photo
                            <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) onPatchBg({ imageUrl: await readFileDataUrl(f) }); }} />
                          </label>
                          <label className="block text-[10px] text-zinc-400">BG Blur ({doc.bg.blur}px)<input type="range" min={0} max={32} value={doc.bg.blur} onChange={(e) => onPatchBg({ blur: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                        </div>
                      )}
                      <button type="button" onClick={handleScanDominantColors} className={`${btnCls} w-full`}>
                        Scan Dominant Palette from Photo
                      </button>
                      <div className="flex gap-1">
                        {doc.dominantColors.map((hex, i) => (
                          <button key={`${hex}-${i}`} type="button" title={hex} onClick={() => onPatchColors({ accent: hex })} className="h-6 flex-1 rounded border border-zinc-700" style={{ backgroundColor: hex }} />
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            ['paper', 'Paper / Card'],
                            ['ink', 'Ink / Main Text'],
                            ['accent', 'Accent'],
                            ['label', 'Label'],
                            ['body', 'Body'],
                            ['wave', 'Wave / Logo'],
                          ] as const
                        ).map(([role, label]) => (
                          <label key={role} className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-300">
                            <span className="truncate">{label}</span>
                            <input type="color" value={doc.colors[role]} onChange={(e) => onPatchColors({ [role]: e.target.value })} className="h-5 w-6 rounded border-0 bg-transparent" />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 9. BORDER & SHADOW */}
                  {secId === 'border' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div><label className={lblCls}>Border Width (px)</label><input type="number" min={0} max={40} className={inputCls} value={doc.borderShadow.borderWidth} onChange={(e) => onPatchBorderShadow({ borderWidth: Number(e.target.value) })} /></div>
                        <div><label className={lblCls}>Border Color</label><input type="color" className="h-8 w-full rounded border border-zinc-700 bg-transparent" value={doc.borderShadow.borderColor} onChange={(e) => onPatchBorderShadow({ borderColor: e.target.value })} /></div>
                        <div>
                          <label className={lblCls}>Style</label>
                          <select className={inputCls} value={doc.borderShadow.borderStyle} onChange={(e) => onPatchBorderShadow({ borderStyle: e.target.value as StudioDocument['borderShadow']['borderStyle'] })}>
                            <option value="solid">Solid</option>
                            <option value="dashed">Dashed</option>
                            <option value="dotted">Dotted</option>
                            <option value="double">Double</option>
                          </select>
                        </div>
                        <div><label className={lblCls}>Radius (px)</label><input type="number" min={0} max={80} className={inputCls} value={doc.borderShadow.borderRadius} onChange={(e) => onPatchBorderShadow({ borderRadius: Number(e.target.value) })} /></div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-zinc-300">
                        <input type="checkbox" checked={doc.borderShadow.shadowEnabled} onChange={(e) => onPatchBorderShadow({ shadowEnabled: e.target.checked })} className="accent-[#F1641E]" /> Cast Drop Shadow
                      </label>
                      {doc.borderShadow.shadowEnabled && (
                        <div className="grid grid-cols-2 gap-2">
                          <div><label className={lblCls}>Shadow Color</label><input type="color" className="h-8 w-full rounded border border-zinc-700 bg-transparent" value={doc.borderShadow.shadowColor} onChange={(e) => onPatchBorderShadow({ shadowColor: e.target.value })} /></div>
                          <div><label className={lblCls}>Opacity ({doc.borderShadow.shadowOpacity}%)</label><input type="range" min={0} max={100} value={doc.borderShadow.shadowOpacity} onChange={(e) => onPatchBorderShadow({ shadowOpacity: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></div>
                          <div><label className={lblCls}>Blur ({doc.borderShadow.shadowBlur})</label><input type="range" min={0} max={60} value={doc.borderShadow.shadowBlur} onChange={(e) => onPatchBorderShadow({ shadowBlur: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></div>
                          <div><label className={lblCls}>Offset Y ({doc.borderShadow.shadowY})</label><input type="range" min={-30} max={40} value={doc.borderShadow.shadowY} onChange={(e) => onPatchBorderShadow({ shadowY: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 10. IMAGE EDITING */}
                  {secId === 'image' && (
                    <div className="space-y-2.5">
                      <label className={`${btnCls} w-full cursor-pointer`}>
                        <Upload className="h-3.5 w-3.5" /> Upload Primary Artwork / Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await readFileDataUrl(f);
                            onPatchContent({ photoUrl: url });
                            const img = await loadImageElement(url);
                            if (img) onPatchDoc({ dominantColors: extractDominantColorsFromImage(img, 6) });
                          }}
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" onClick={() => onOpenCropModal(selectedLayer?.type === 'image' ? 'layer' : 'base')} className={btnCls}>
                          <Crop className="h-3.5 w-3.5" /> Crop Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => onPatchView({ artworkZoom: 100, artworkPanX: 0, artworkPanY: 0, artworkCropX: 0, artworkCropY: 0, artworkCropW: 100, artworkCropH: 100 })}
                          className={btnCls}
                        >
                          Reset View
                        </button>
                      </div>
                      <select className={inputCls} value={doc.view.contentFit} onChange={(e) => onPatchView({ contentFit: e.target.value as StudioDocument['view']['contentFit'] })}>
                        <option value="cover">Cover Fit</option>
                        <option value="contain">Contain Fit</option>
                        <option value="fill">Stretch Fill</option>
                      </select>
                      <label className="block text-[10px] text-zinc-400">Zoom ({doc.view.artworkZoom}%)<input type="range" min={50} max={250} value={doc.view.artworkZoom} onChange={(e) => onPatchView({ artworkZoom: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Pan X ({doc.view.artworkPanX}%)<input type="range" min={-50} max={50} value={doc.view.artworkPanX} onChange={(e) => onPatchView({ artworkPanX: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Pan Y ({doc.view.artworkPanY}%)<input type="range" min={-50} max={50} value={doc.view.artworkPanY} onChange={(e) => onPatchView({ artworkPanY: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Artwork Opacity ({doc.view.artworkOpacity}%)<input type="range" min={10} max={100} value={doc.view.artworkOpacity} onChange={(e) => onPatchView({ artworkOpacity: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                    </div>
                  )}

                  {/* 11. FILTERS, TEXTURE & DISTRESS */}
                  {secId === 'filters' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-4 gap-1">
                        {STUDIO_FILTER_PRESETS.map((fp) => (
                          <button
                            key={fp.id}
                            type="button"
                            onClick={() => onPatchFilters(fp.patch)}
                            className={`rounded-md border px-1 py-1 text-[10px] font-semibold ${
                              doc.filters.colorFilter === fp.id
                                ? 'border-[#F1641E] bg-[#F1641E] text-white'
                                : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                            }`}
                          >
                            {fp.label}
                          </button>
                        ))}
                      </div>
                      <label className="block text-[10px] text-zinc-400">Brightness ({doc.filters.brightness}%)<input type="range" min={50} max={160} value={doc.filters.brightness} onChange={(e) => onPatchFilters({ brightness: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Contrast ({doc.filters.contrast}%)<input type="range" min={50} max={180} value={doc.filters.contrast} onChange={(e) => onPatchFilters({ contrast: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Saturation ({doc.filters.saturation}%)<input type="range" min={0} max={200} value={doc.filters.saturation} onChange={(e) => onPatchFilters({ saturation: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Blur ({doc.filters.blur}px)<input type="range" min={0} max={12} value={doc.filters.blur} onChange={(e) => onPatchFilters({ blur: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Paper Grain ({doc.filters.paperGrain}%)<input type="range" min={0} max={100} value={doc.filters.paperGrain} onChange={(e) => onPatchFilters({ paperGrain: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Analog Tone ({doc.filters.analogTone}%)<input type="range" min={0} max={100} value={doc.filters.analogTone} onChange={(e) => onPatchFilters({ analogTone: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Vignette ({doc.filters.vignette}%)<input type="range" min={0} max={100} value={doc.filters.vignette} onChange={(e) => onPatchFilters({ vignette: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Edge Wear ({doc.filters.edgeWear}%)<input type="range" min={0} max={100} value={doc.filters.edgeWear} onChange={(e) => onPatchFilters({ edgeWear: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <label className="block text-[10px] text-zinc-400">Scratches ({doc.filters.scratches}%)<input type="range" min={0} max={100} value={doc.filters.scratches} onChange={(e) => onPatchFilters({ scratches: Number(e.target.value) })} className="w-full accent-[#F1641E]" /></label>
                      <select className={inputCls} value={doc.filters.paperTexture} onChange={(e) => onPatchFilters({ paperTexture: e.target.value as StudioDocument['filters']['paperTexture'] })}>
                        <option value="none">No Paper Texture</option>
                        <option value="cotton">Cotton Paper</option>
                        <option value="newsprint">Newsprint</option>
                        <option value="parchment">Parchment</option>
                        <option value="linen">Linen Canvas</option>
                        <option value="halftone">Halftone Dots</option>
                      </select>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-zinc-300">
                        <label className="flex items-center gap-1.5"><input type="checkbox" checked={doc.filters.archivalTape} onChange={(e) => onPatchFilters({ archivalTape: e.target.checked })} className="accent-[#F1641E]" /> Archival Tape</label>
                        <label className="flex items-center gap-1.5"><input type="checkbox" checked={doc.filters.glassLook} onChange={(e) => onPatchFilters({ glassLook: e.target.checked })} className="accent-[#F1641E]" /> Glass Sheen</label>
                        <label className="flex items-center gap-1.5"><input type="checkbox" checked={doc.filters.serratedEdge} onChange={(e) => onPatchFilters({ serratedEdge: e.target.checked })} className="accent-[#F1641E]" /> Serrated Edge</label>
                        <label className="flex items-center gap-1.5"><input type="checkbox" checked={doc.filters.sprocketHoles} onChange={(e) => onPatchFilters({ sprocketHoles: e.target.checked })} className="accent-[#F1641E]" /> Film Sprockets</label>
                      </div>
                    </div>
                  )}

                  {/* 12. DECOR & GRAPHIC ELEMENTS */}
                  {secId === 'decor' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-3 gap-1">
                        <button type="button" onClick={() => onAddLayer('arc-text', { text: 'CURVED EDITION' })} className={btnCls}>Arc Text</button>
                        <button type="button" onClick={() => onAddLayer('divider')} className={btnCls}>{copy.addDivider}</button>
                        <button type="button" onClick={() => onAddLayer('badge', { text: 'LIMITED', badgeSubtext: '2026' })} className={btnCls}>Badge</button>
                        <button type="button" onClick={() => onAddLayer('stars', { rating: 5 })} className={btnCls}>{copy.addStars}</button>
                        <button type="button" onClick={() => onAddLayer('brand-bar', { text: doc.content.brandBarText })} className={btnCls}>{copy.addBrandBar}</button>
                        <button type="button" onClick={() => onAddLayer('player-bar', { playerTitle: doc.content.songTitle, playerArtist: doc.content.artist })} className={btnCls}>{copy.addPlayer}</button>
                        <button type="button" onClick={() => onAddLayer('soundwave')} className={btnCls}>{copy.addWave}</button>
                        <button type="button" onClick={() => onAddLayer('stripes', { stripeColors: doc.content.stripeColors })} className={btnCls}>{copy.addStripes}</button>
                      </div>
                      <div className="flex gap-1">
                        <input className={inputCls} value={qrInput} onChange={(e) => setQrInput(e.target.value)} placeholder="QR URL..." />
                        <button type="button" onClick={() => onAddLayer('qr', { qrValue: qrInput })} className={btnCls}><QrCode className="h-3.5 w-3.5" /></button>
                      </div>
                      <div className="flex gap-1">
                        <input className={inputCls} value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)} placeholder="Barcode value..." />
                        <button type="button" onClick={() => onAddLayer('barcode', { barcodeValue: barcodeInput })} className={btnCls}>Add</button>
                      </div>
                      <div>
                        <label className={lblCls}>Shapes</label>
                        <div className="grid grid-cols-3 gap-1">
                          {STUDIO_SHAPES.map((sh) => (
                            <button key={sh.id} type="button" onClick={() => onAddLayer('shape', { shapeKind: sh.id, name: sh.label })} className={btnCls}>
                              {sh.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className={lblCls}>Vector Icons</label>
                        <div className="grid grid-cols-4 gap-1">
                          {STUDIO_ICONS.map((ic) => (
                            <button key={ic.id} type="button" onClick={() => onAddLayer('icon', { iconKind: ic.id, name: ic.label })} className={btnCls}>
                              {ic.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className={lblCls}>Emoji & Stickers</label>
                        <div className="mb-1.5 flex gap-1">
                          <input className={inputCls} placeholder="Search sticker..." value={stickerSearch} onChange={(e) => setStickerSearch(e.target.value)} />
                          <select className={`${inputCls} max-w-[96px]`} value={stickerCat} onChange={(e) => setStickerCat(e.target.value)}>
                            <option value="all">All</option>
                            <option value="celebration">Party</option>
                            <option value="love">Love</option>
                            <option value="music">Music</option>
                            <option value="travel">Travel</option>
                            <option value="seasons">Season</option>
                            <option value="everyday">Daily</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-8 gap-1">
                          {filteredStickers.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              title={st.label}
                              onClick={() => onAddLayer('emoji', { text: st.emoji, name: st.label, w: 14, h: 14 })}
                              className="flex h-8 items-center justify-center rounded border border-zinc-800 bg-zinc-950 text-base hover:border-[#F1641E]"
                            >
                              {st.emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 13. MULTI-SLOT & EXPORT */}
                  {secId === 'slots' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-zinc-300">8-Slot Poster Studio</span>
                        <button type="button" onClick={() => onPatchDoc({ multiSlotMode: !doc.multiSlotMode })} className={btnCls}>
                          {doc.multiSlotMode ? copy.singlePoster : copy.multiSlot}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {doc.slots.map((sl, idx) => (
                          <div key={sl.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-[10px]">
                            <div className="truncate font-semibold text-zinc-200">{sl.title}</div>
                            <div className="mt-1 flex gap-1">
                              <button type="button" onClick={() => onCaptureCurrentToSlot(idx)} className="flex-1 rounded bg-[#F1641E]/20 py-0.5 font-semibold text-[#FF9B6B] hover:bg-[#F1641E]/35">
                                Fill
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onPatchDoc({
                                    slots: doc.slots.map((x, i) => (i === idx ? { ...x, imageUrl: null, title: `Slot ${i + 1}` } : x)),
                                  })
                                }
                                className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-400 hover:text-red-400"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onPatchDoc({
                            slots: doc.slots.map((x, i) => ({ ...x, imageUrl: null, title: `Slot ${i + 1}`, id: x.id || uid('slot') })),
                          })
                        }
                        className={`${btnCls} w-full`}
                      >
                        Clear All 8 Slots
                      </button>
                    </div>
                  )}

                  {/* 14. CONTENT & DATA SOURCES */}
                  {secId === 'content' && (
                    <StudioContentModules
                      doc={doc}
                      onPatchContent={onPatchContent}
                      onPatchColors={onPatchColors}
                      onSetDominantColors={(dominantColors) => onPatchDoc({ dominantColors })}
                    />
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </aside>
  );
}
