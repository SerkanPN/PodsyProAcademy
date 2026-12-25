'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { DEFAULT_CONFIG, POSTER_SIZES } from './constants/calendarPresets';
import { PosterConfig, TextLayer } from './types/calendar';
import {
  normalizeUnifiedRatioId,
  resolvePosterDimensions,
} from '@/lib/tools/poster-dimensions';
import {
  captureDomElementToCanvas,
  exportCanvasSourceAs300DpiJpeg,
  exportCanvasSourceAs300DpiPng,
  exportCanvasSourceAsMockupJpeg72,
  registerPosterMockupExporter,
} from '@/lib/tools/poster-export';
import { ensureAllUnifiedFontsLoaded } from '@/lib/tools/unified-fonts';
import { StudioHeader } from './components/StudioHeader';
import { PosterArtboard } from './components/PosterArtboard';
import { CanvasAlignmentBar } from './components/CanvasAlignmentBar';
import { ThemePresetsTab } from './components/Sidebar/ThemePresetsTab';
import { PhotoUploadTab } from './components/Sidebar/PhotoUploadTab';
import { CalendarEngineTab } from './components/Sidebar/CalendarEngineTab';
import { TypographyColorsTab } from './components/Sidebar/TypographyColorsTab';
import { CropTarget, LayersTab } from './components/Sidebar/LayersTab';
import { TextPersonalizeTab } from './components/Sidebar/TextPersonalizeTab';
import { EyedropperProvider } from './components/common/EyedropperProvider';
import { ImageCropModal } from './components/common/ImageCropModal';
import {
  Sparkles,
  Image as ImageIcon,
  Layers,
  Calendar,
  Palette,
  FileText,
  Eye,
  Sliders,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Type,
  Crosshair,
} from 'lucide-react';

type ActiveTab = 'presets' | 'layers' | 'photo' | 'calendar' | 'style' | 'text';

export default function AestheticCalendarCreator() {
  const [config, setConfig] = useState<PosterConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<ActiveTab>('presets');
    const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [mobileViewMode, setMobileViewMode] = useState<'editor' | 'preview'>('editor');
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);
  const [isPlacingText, setIsPlacingText] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const artboardRef = useRef<HTMLDivElement>(null);

  const currentSize =
    POSTER_SIZES.find((s) => s.id === config.sizeId) || POSTER_SIZES[0];

  const ratioId =
    config.sizeId === 'custom'
      ? 'custom'
      : normalizeUnifiedRatioId(
          config.sizeId.replace(/^ratio-/, '').replace(/-/g, ':')
        );

  const posterDims = useMemo(
    () =>
      resolvePosterDimensions(
        ratioId,
        config.orientation,
        config.customWidthIn ?? 40,
        config.customHeightIn ?? 60
      ),
    [ratioId, config.orientation, config.customWidthIn, config.customHeightIn]
  );

  const posterAspectRatio = posterDims.aspectRatio;

  useEffect(() => {
    ensureAllUnifiedFontsLoaded();
  }, []);

  useEffect(() => {
    return registerPosterMockupExporter(async () => {
      const el = artboardRef.current;
      if (!el) return null;
      const src = await captureDomElementToCanvas(
        el,
        Math.min(2000, posterDims.px72.w)
      );
      return await exportCanvasSourceAsMockupJpeg72(
        src,
        posterDims,
        0.92,
        config.bgColor || '#ffffff'
      );
    });
  }, [posterDims, config.bgColor]);

  const handleDownloadPng = async () => {
    const el = artboardRef.current;
    if (!el) return;
    setExporting(true);
    setExportProgress(0);
    try {
      const src = await captureDomElementToCanvas(
        el,
        Math.min(3600, posterDims.px300.w)
      );
      await exportCanvasSourceAs300DpiPng(
        src,
        src.width,
        src.height,
        posterDims,
        `aesthetic-calendar-${config.year}-${posterDims.widthIn}x${posterDims.heightIn}in-300dpi.png`,
        (pct) => setExportProgress(pct)
      );
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  };

  const handleDownloadJpeg = async () => {
    const el = artboardRef.current;
    if (!el) return;
    setExporting(true);
    try {
      const src = await captureDomElementToCanvas(
        el,
        Math.min(3600, posterDims.px300.w)
      );
      await exportCanvasSourceAs300DpiJpeg(
        src,
        posterDims,
        `aesthetic-calendar-${config.year}-${posterDims.widthIn}x${posterDims.heightIn}in-300dpi.jpg`,
        0.94,
        config.bgColor || '#ffffff'
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePlaceTextAt = (xPct: number, yPct: number) => {
    const count = (config.layers || []).filter((l) => l.type === 'text').length + 1;
    const newLayer: TextLayer = {
      id: `text-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'text',
      name: `Text ${count}`,
      visible: true,
      locked: false,
      opacity: 1,
      text: 'Signature 2027',
      fontFamily: "'Great Vibes', cursive",
      fontSizePx: 44,
      color: '#FFFFFF',
      bgColor: 'transparent',
      fontWeight: 'normal',
      italic: false,
      uppercase: false,
      textAlign: 'center',
      letterSpacing: 'normal',
      shadowEnabled: true,
      x: xPct,
      y: yPct,
      widthPct: 60,
      scale: 1,
      rotation: 0,
      borderRadius: 10,
    };
    setConfig((prev) => ({
      ...prev,
      layers: [...(prev.layers || []), newLayer],
      activeLayerId: newLayer.id,
      selectedLayerIds: [newLayer.id],
    }));
    setIsPlacingText(false);
    setActiveTab('layers');
  };

  const handleQuickAddText = () => {
    handlePlaceTextAt(50, 28);
  };

  const cropImageUrl =
    cropTarget?.kind === 'background'
      ? config.imageUrl
      : cropTarget?.kind === 'image'
      ? cropTarget.url
      : null;

  const cropModalTitle =
    cropTarget?.kind === 'background'
      ? 'Crop Base Background Photo'
      : cropTarget?.kind === 'image'
      ? `Crop Image Layer: ${cropTarget.name}`
      : 'Crop Image';

  const handleApplyCrop = (croppedDataUrl: string) => {
    if (!cropTarget) return;
    if (cropTarget.kind === 'background') {
      setConfig((prev) => ({
        ...prev,
        imageUrl: croppedDataUrl,
        imageScale: 1,
        imageX: 0,
        imageY: 0,
      }));
    } else if (cropTarget.kind === 'image') {
      setConfig((prev) => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === cropTarget.layerId && l.type === 'image'
            ? { ...l, url: croppedDataUrl, scale: 1 }
            : l
        ),
      }));
    }
    setCropTarget(null);
  };

  const tabs: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'presets', label: 'Themes', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'layers', label: 'Layers', icon: <Layers className="w-4 h-4" /> },
    { id: 'photo', label: 'Artwork', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4" /> },
    { id: 'style', label: 'Colors', icon: <Palette className="w-4 h-4" /> },
    { id: 'text', label: 'Titles', icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <EyedropperProvider>
      <div className="min-h-[calc(100vh-104px)] bg-neutral-950 text-neutral-100 flex flex-col font-sans select-none">
        {/* Top Navigation */}
        <StudioHeader
          config={config}
          onChangeConfig={setConfig}
          onDownloadPng={handleDownloadPng}
          onDownloadJpeg={handleDownloadJpeg}
          exporting={exporting}
          exportProgress={exportProgress}
        />

        {/* Mobile Tab/Preview Toggle */}
        <div className="lg:hidden flex border-b border-neutral-800 bg-neutral-900 px-4 py-2 justify-between items-center z-30">
          <div className="flex bg-neutral-950 p-1 rounded-xl border border-neutral-800 w-full justify-center">
            <button
              onClick={() => setMobileViewMode('editor')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                mobileViewMode === 'editor'
                  ? 'bg-amber-500 text-neutral-950 shadow-sm'
                  : 'text-neutral-400'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Customize</span>
            </button>
            <button
              onClick={() => setMobileViewMode('preview')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                mobileViewMode === 'preview'
                  ? 'bg-amber-500 text-neutral-950 shadow-sm'
                  : 'text-neutral-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Live Preview</span>
            </button>
          </div>
        </div>

        {/* Main Studio Workspace */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
          {/* SIDEBAR: CONTROLS */}
          <aside
            className={`w-full lg:w-[440px] xl:w-[480px] bg-neutral-900 border-r border-neutral-800 flex flex-col h-[calc(100vh-10rem)] z-20 shrink-0 ${
              mobileViewMode === 'preview' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Tabs Navigation */}
            <div className="flex border-b border-neutral-800 bg-neutral-950/70 p-2 gap-1 overflow-x-auto">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex-1 py-2 px-2.5 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                    activeTab === t.id
                      ? 'bg-neutral-800 text-amber-300 shadow-sm border border-neutral-700'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-850'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* Active Tab Content Panel */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {activeTab === 'presets' && (
                <ThemePresetsTab config={config} onChangeConfig={setConfig} />
              )}
              {activeTab === 'layers' && (
                <LayersTab
                  config={config}
                  onChangeConfig={setConfig}
                  onRequestCrop={setCropTarget}
                />
              )}
              {activeTab === 'photo' && (
                <PhotoUploadTab
                  config={config}
                  onChangeConfig={setConfig}
                  onRequestCrop={() => setCropTarget({ kind: 'background' })}
                />
              )}
              {activeTab === 'calendar' && (
                <CalendarEngineTab config={config} onChangeConfig={setConfig} />
              )}
              {activeTab === 'style' && (
                <TypographyColorsTab config={config} onChangeConfig={setConfig} />
              )}
              {activeTab === 'text' && (
                <TextPersonalizeTab config={config} onChangeConfig={setConfig} />
              )}
            </div>
          </aside>

          {/* MAIN PREVIEW AREA */}
          <main
            className={`flex-1 bg-radial from-neutral-900 via-neutral-950 to-black flex flex-col overflow-hidden relative h-[calc(100vh-10rem)] ${
              mobileViewMode === 'editor' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Fixed Top Preview Controls & Alignment Bar Above Canvas */}
            <div className="shrink-0 w-full border-b border-neutral-800/80 bg-neutral-950/90 backdrop-blur-md px-3 sm:px-4 py-2 flex flex-col items-center gap-2 z-20">
              <div className="flex flex-wrap items-center justify-center gap-2 bg-neutral-900/90 px-3.5 py-1.5 rounded-full border border-neutral-800 text-xs text-neutral-300 shadow-lg">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-neutral-200">
                  {posterDims.widthIn}&quot; × {posterDims.heightIn}&quot;
                </span>
                <span className="text-neutral-500">·</span>
                <span className="text-amber-400 font-mono">
                  {posterDims.px300.w.toLocaleString()} × {posterDims.px300.h.toLocaleString()} px · 300 DPI
                </span>

                {/* Quick Add & Click-to-Place Text Controls */}
                <div className="flex items-center gap-1 ml-1 pl-2 border-l border-neutral-800">
                  <button
                    type="button"
                    onClick={handleQuickAddText}
                    title="Add a resizable text layer at top center"
                    className="px-2 py-0.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                  >
                    <Type className="w-3 h-3 text-amber-400" />
                    <span>+ Text</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlacingText((v) => !v)}
                    title="Click any spot on the canvas to drop a resizable text box"
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 border transition-colors ${
                      isPlacingText
                        ? 'bg-amber-500 text-neutral-950 border-amber-400'
                        : 'bg-neutral-800 hover:bg-neutral-700 border-transparent text-neutral-200'
                    }`}
                  >
                    <Crosshair className="w-3 h-3" />
                    <span>{isPlacingText ? 'Cancel Place' : 'Place on Canvas'}</span>
                  </button>
                </div>

                {/* Quick Zoom Buttons */}
                <div className="flex items-center gap-1 ml-1 pl-2 border-l border-neutral-800">
                  <button
                    onClick={() => setPreviewZoom((z) => Math.max(0.6, z - 0.1))}
                    className="p-1 hover:text-white transition-colors"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-[10px] w-9 text-center">
                    {Math.round(previewZoom * 100)}%
                  </span>
                  <button
                    onClick={() => setPreviewZoom((z) => Math.min(1.4, z + 0.1))}
                    className="p-1 hover:text-white transition-colors"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setPreviewZoom(1)}
                    className="p-1 hover:text-white transition-colors text-[10px]"
                    title="Reset Zoom"
                  >
                    <Maximize2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <CanvasAlignmentBar config={config} onChangeConfig={setConfig} />
            </div>

            {/* Scrollable Canvas Viewport Below Fixed Bar */}
            <div className="flex-1 w-full overflow-auto p-4 sm:p-8 flex items-start justify-center">
              <div
                className="w-full flex items-center justify-center transition-transform duration-200 my-auto"
                style={{ transform: `scale(${previewZoom})`, transformOrigin: 'top center' }}
              >
                <div className="w-full max-w-xl xl:max-w-2xl">
                  <PosterArtboard
                    ref={artboardRef}
                    config={config}
                    size={currentSize}
                    onChangeConfig={setConfig}
                    onRequestCrop={setCropTarget}
                    isPlacingText={isPlacingText}
                    onPlaceTextAt={handlePlaceTextAt}
                  />
                </div>
              </div>
            </div>
          </main>
        </div>

        

        {/* Interactive Image Crop Modal */}
        <ImageCropModal
          isOpen={Boolean(cropTarget && cropImageUrl)}
          imageUrl={cropImageUrl}
          title={cropModalTitle}
          posterAspectRatio={posterAspectRatio}
          onClose={() => setCropTarget(null)}
          onApplyCrop={handleApplyCrop}
        />
      </div>
    </EyedropperProvider>
  );
}

