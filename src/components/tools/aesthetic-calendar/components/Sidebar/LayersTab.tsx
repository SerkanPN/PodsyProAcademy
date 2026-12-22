import React, { useRef } from 'react';
import { SAMPLE_IMAGES } from '../../constants/calendarPresets';
import { FontPicker } from '../common/FontPicker';
import { ColorPickerWithEyedropper } from '../common/ColorPickerWithEyedropper';
import {
  CanvasLayer,
  ColorLayer,
  ImageLayer,
  PosterConfig,
  TextLayer,
} from '../../types/calendar';
import {
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Crop,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Type,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AlignDirection,
  applySelectionAlignment,
  getEffectiveSelectedIds,
  isAlignableLayer,
  toggleLayerSelection,
} from '../../utils/snapGuides';

export type CropTarget =
  | { kind: 'background' }
  | { kind: 'image'; layerId: string; url: string; name: string };

interface LayersTabProps {
  config: PosterConfig;
  onChangeConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
  onRequestCrop?: (target: CropTarget) => void;
}

const QUICK_COLOR_SWATCHES = [
  { label: 'Warm Cream', color: '#FAF7F2' },
  { label: 'Midnight', color: '#141416' },
  { label: 'Sage', color: '#D8E2DC' },
  { label: 'Terracotta', color: '#C4623F' },
  { label: 'Dusk Navy', color: '#1E293B' },
  { label: 'Blush', color: '#F4DCD6' },
  { label: 'Forest', color: '#1D2A20' },
  { label: 'Gold', color: '#D4AF37' },
];

export const LayersTab: React.FC<LayersTabProps> = ({
  config,
  onChangeConfig,
  onRequestCrop,
}) => {
  const imageInputRef = useRef<HTMLInputElement>(null);

  const layers = config.layers || [];
  const hasCalendarLayer = layers.some((l) => l.type === 'calendar');
  const hasBgLayer = layers.some((l) => l.type === 'background');
  const selectedIds = getEffectiveSelectedIds(config);
  const alignableSelectedCount = selectedIds
    .map((id) => layers.find((l) => l.id === id))
    .filter((l): l is CanvasLayer =>
      Boolean(l && isAlignableLayer(l) && !l.locked && (l.type !== 'background' || config.imageUrl))
    ).length;
  const selectedLayer = layers.find((l) => l.id === config.activeLayerId) || null;

  const updateLayer = (layerId: string, patch: Partial<CanvasLayer>) => {
    onChangeConfig((prev) => ({
      ...prev,
      layers: prev.layers.map((l) =>
        l.id === layerId ? ({ ...l, ...patch } as CanvasLayer) : l
      ),
    }));
  };

  const moveLayer = (layerId: string, direction: 'up' | 'down') => {
    onChangeConfig((prev) => {
      const idx = prev.layers.findIndex((l) => l.id === layerId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= prev.layers.length) return prev;
      const next = [...prev.layers];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, layers: next };
    });
  };

  const deleteLayer = (layerId: string) => {
    onChangeConfig((prev) => {
      const target = prev.layers.find((l) => l.id === layerId);
      if (!target || target.locked) return prev;
      const remaining = prev.layers.filter((l) => l.id !== layerId);
      const nextSelected = (prev.selectedLayerIds || []).filter((id) => id !== layerId);
      const fallbackId = remaining.length > 0 ? remaining[remaining.length - 1].id : null;
      return {
        ...prev,
        layers: remaining,
        activeLayerId: prev.activeLayerId === layerId ? fallbackId : prev.activeLayerId,
        selectedLayerIds:
          nextSelected.length > 0 ? nextSelected : fallbackId ? [fallbackId] : [],
      };
    });
  };

  const handleAddImageLayers = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const url = evt.target?.result as string;
        if (!url) return;
        const newLayer: ImageLayer = {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: 'image',
          name: file.name.replace(/\.[^.]+$/, '') || `Image ${idx + 1}`,
          visible: true,
          locked: false,
          opacity: 1,
          url,
          x: 50 + (idx % 3) * 4,
          y: 42 + (idx % 3) * 4,
          widthPct: 45,
          scale: 1,
          borderRadius: 8,
        };
        onChangeConfig((prev) => ({
          ...prev,
          layers: [...prev.layers, newLayer],
          activeLayerId: newLayer.id,
          selectedLayerIds: [newLayer.id],
        }));
      };
      reader.readAsDataURL(file);
    });
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const handleAddColorLayer = (fullCanvas = true) => {
    const count = layers.filter((l) => l.type === 'color').length + 1;
    const newLayer: ColorLayer = {
      id: `color-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'color',
      name: `Color Layer ${count}`,
      visible: true,
      locked: false,
      opacity: 1,
      fillType: 'solid',
      color: '#FAF7F2',
      gradientEnd: '#E5DDD0',
      gradientAngle: 135,
      fullCanvas,
      x: 50,
      y: 45,
      widthPct: 60,
      heightPct: 45,
      borderRadius: fullCanvas ? 0 : 16,
    };
    onChangeConfig((prev) => {
      // Place fullCanvas color layers right above background (below calendar) by default if calendar exists
      const calIdx = prev.layers.findIndex((l) => l.type === 'calendar');
      if (fullCanvas && calIdx > 0) {
        const next = [...prev.layers];
        next.splice(calIdx, 0, newLayer);
        return {
          ...prev,
          layers: next,
          activeLayerId: newLayer.id,
          selectedLayerIds: [newLayer.id],
        };
      }
      return {
        ...prev,
        layers: [...prev.layers, newLayer],
        activeLayerId: newLayer.id,
        selectedLayerIds: [newLayer.id],
      };
    });
  };

  const handleAddTextLayer = () => {
    const count = layers.filter((l) => l.type === 'text').length + 1;
    const newLayer: TextLayer = {
      id: `text-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'text',
      name: `Text ${count}`,
      visible: true,
      locked: false,
      opacity: 1,
      text: 'GOOD VIBES · 2027',
      fontFamily: "'Shrikhand', cursive",
      fontSizePx: 34,
      color: '#FFFFFF',
      bgColor: 'transparent',
      fontWeight: 'normal',
      italic: false,
      uppercase: false,
      textAlign: 'center',
      letterSpacing: 'normal',
      shadowEnabled: true,
      x: 50,
      y: 28,
      widthPct: 70,
      scale: 1,
      rotation: 0,
      borderRadius: 10,
    };
    onChangeConfig((prev) => ({
      ...prev,
      layers: [...prev.layers, newLayer],
      activeLayerId: newLayer.id,
      selectedLayerIds: [newLayer.id],
    }));
  };

  const handleRestoreCalendarLayer = () => {
    onChangeConfig((prev) => {
      if (prev.layers.some((l) => l.type === 'calendar')) return prev;
      const restored: CanvasLayer = {
        id: 'layer-calendar',
        type: 'calendar',
        name: '2027 Calendar & Months',
        visible: true,
        locked: false,
        opacity: 1,
      };
      return {
        ...prev,
        layers: [...prev.layers, restored],
        activeLayerId: restored.id,
        selectedLayerIds: [restored.id],
      };
    });
  };

  const handleRestoreBgLayer = () => {
    onChangeConfig((prev) => {
      if (prev.layers.some((l) => l.type === 'background')) return prev;
      const restored: CanvasLayer = {
        id: 'layer-bg',
        type: 'background',
        name: 'Base Background Photo',
        visible: true,
        locked: false,
        opacity: 1,
      };
      return {
        ...prev,
        imageUrl: prev.imageUrl || SAMPLE_IMAGES[0].url,
        layers: [restored, ...prev.layers],
        activeLayerId: restored.id,
        selectedLayerIds: [restored.id],
      };
    });
  };

  const layersTopToBottom = [...layers].reverse();

  return (
    <div className="space-y-5">
      {/* ADD NEW LAYER BAR */}
      <div className="p-3.5 rounded-2xl bg-neutral-950/80 border border-amber-500/30 space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            <span>Add Canvas Layer</span>
          </label>
          <span className="text-[10px] font-mono text-neutral-400">{layers.length} layers</span>
        </div>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleAddImageLayers}
          className="hidden"
        />

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => imageInputRef.current?.click()}
            className="py-2 px-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-amber-500/60 text-neutral-100 text-[11px] font-semibold flex flex-col items-center gap-1 transition-all"
          >
            <ImageIcon className="w-4 h-4 text-amber-400" />
            <span>+ Image</span>
          </button>
          <button
            onClick={() => handleAddColorLayer(true)}
            className="py-2 px-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-amber-500/60 text-neutral-100 text-[11px] font-semibold flex flex-col items-center gap-1 transition-all"
          >
            <Palette className="w-4 h-4 text-amber-400" />
            <span>+ Color</span>
          </button>
          <button
            onClick={handleAddTextLayer}
            className="py-2 px-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-amber-500/60 text-neutral-100 text-[11px] font-semibold flex flex-col items-center gap-1 transition-all"
          >
            <Type className="w-4 h-4 text-amber-400" />
            <span>+ Text</span>
          </button>
        </div>

        {(!hasCalendarLayer || !hasBgLayer) && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {!hasCalendarLayer && (
              <button
                onClick={handleRestoreCalendarLayer}
                className="flex-1 py-1.5 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[11px] font-semibold flex items-center justify-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Restore Calendar Layer</span>
              </button>
            )}
            {!hasBgLayer && (
              <button
                onClick={handleRestoreBgLayer}
                className="flex-1 py-1.5 px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center justify-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Restore Base Photo</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* UNIFIED LAYER STACK (TOP TO BOTTOM) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            Layer Stack (Front → Back)
          </span>
          {selectedIds.length > 1 ? (
            <button
              type="button"
              onClick={() =>
                onChangeConfig((prev) => ({
                  ...prev,
                  selectedLayerIds: prev.activeLayerId ? [prev.activeLayerId] : [],
                }))
              }
              className="text-[10px] font-semibold text-amber-300 hover:text-amber-200"
            >
              {selectedIds.length} Selected · Reset
            </button>
          ) : (
            <span className="text-[10px] text-neutral-500">Shift+Click to multi-select</span>
          )}
        </div>

        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
          {layersTopToBottom.map((layer, revIdx) => {
            const actualIdx = layers.length - 1 - revIdx;
            const isFrontmost = actualIdx === layers.length - 1;
            const isBackmost = actualIdx === 0;
            const isSelected = selectedIds.includes(layer.id);
            const canMulti = isAlignableLayer(layer);

            return (
              <div
                key={layer.id}
                onClick={(e) =>
                  onChangeConfig((prev) =>
                    toggleLayerSelection(prev, layer.id, e.shiftKey || e.metaKey || e.ctrlKey)
                  )
                }
                className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'border-amber-500 bg-amber-500/15'
                    : 'border-neutral-800 bg-neutral-900/75 hover:border-neutral-700'
                } ${!layer.visible ? 'opacity-55' : ''}`}
              >
                {canMulti && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChangeConfig((prev) => toggleLayerSelection(prev, layer.id, true));
                    }}
                    title="Toggle Multi-Select"
                    aria-label="Toggle Multi-Select"
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-amber-500 border-amber-400 text-neutral-950'
                        : 'bg-neutral-950 border-neutral-700 text-transparent hover:border-amber-500/60'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </button>
                )}
                {/* Layer Thumbnail / Icon */}
                {layer.type === 'image' ? (
                  <img
                    src={layer.url}
                    alt={layer.name}
                    className="w-8 h-8 rounded-lg object-cover border border-neutral-700 shrink-0"
                  />
                ) : layer.type === 'background' ? (
                  <div className="w-8 h-8 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center overflow-hidden shrink-0">
                    {config.imageUrl ? (
                      <img
                        src={config.imageUrl}
                        alt="BG"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-neutral-400" />
                    )}
                  </div>
                ) : layer.type === 'color' ? (
                  <div
                    className="w-8 h-8 rounded-lg border border-neutral-600 shrink-0"
                    style={{
                      background:
                        layer.fillType === 'gradient'
                          ? `linear-gradient(${layer.gradientAngle}deg, ${layer.color}, ${layer.gradientEnd})`
                          : layer.color,
                    }}
                  />
                ) : layer.type === 'text' ? (
                  <div className="w-8 h-8 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center text-amber-300 shrink-0">
                    <Type className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                )}

                {/* Title & Status */}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-neutral-100 truncate flex items-center gap-1">
                    <span className="truncate">
                      {layer.type === 'text' ? layer.text || layer.name : layer.name}
                    </span>
                    {layer.locked && (
                      <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-[10px] text-neutral-400 font-mono">
                    {layer.type.toUpperCase()} · {Math.round(layer.opacity * 100)}% opacity
                  </div>
                </div>

                {/* Action Buttons */}
                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => moveLayer(layer.id, 'up')}
                    disabled={isFrontmost}
                    title="Bring Forward"
                    className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-25"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveLayer(layer.id, 'down')}
                    disabled={isBackmost}
                    title="Send Backward"
                    className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-25"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => updateLayer(layer.id, { locked: !layer.locked })}
                    title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                    className={`p-1 rounded hover:bg-neutral-800 ${
                      layer.locked ? 'text-amber-400' : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {layer.locked ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
                    title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                    className="p-1 rounded hover:bg-neutral-800 text-neutral-300"
                  >
                    {layer.visible ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-neutral-500" />
                    )}
                  </button>
                  <button
                    onClick={() => deleteLayer(layer.id)}
                    disabled={layer.locked}
                    title={layer.locked ? 'Unlock before deleting' : 'Delete Layer'}
                    className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-red-400 disabled:opacity-25"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SELECTED LAYER INSPECTOR */}
      {selectedLayer && (
        <div className="p-3.5 rounded-2xl bg-neutral-950/85 border border-neutral-800 space-y-3.5">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
            <span className="text-xs font-bold text-amber-300 truncate max-w-[200px]">
              {selectedLayer.type === 'text'
                ? selectedLayer.text || selectedLayer.name
                : selectedLayer.name}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() =>
                  updateLayer(selectedLayer.id, { locked: !selectedLayer.locked })
                }
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border flex items-center gap-1 ${
                  selectedLayer.locked
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-neutral-900 border-neutral-700 text-neutral-300'
                }`}
              >
                {selectedLayer.locked ? (
                  <>
                    <Lock className="w-2.5 h-2.5" /> Locked
                  </>
                ) : (
                  <>
                    <Unlock className="w-2.5 h-2.5" /> Unlocked
                  </>
                )}
              </button>
              <button
                onClick={() =>
                  updateLayer(selectedLayer.id, { visible: !selectedLayer.visible })
                }
                className="px-2 py-0.5 rounded-md text-[10px] font-semibold border bg-neutral-900 border-neutral-700 text-neutral-300"
              >
                {selectedLayer.visible ? 'Visible' : 'Hidden'}
              </button>
            </div>
          </div>

          {/* UNIVERSAL OPACITY CONTROL (AVAILABLE ON ALL LAYERS) */}
          <div>
            <div className="flex justify-between text-xs text-neutral-300 mb-1">
              <span>Layer Opacity</span>
              <span className="font-mono text-amber-300">
                {Math.round(selectedLayer.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={selectedLayer.opacity}
              onChange={(e) =>
                updateLayer(selectedLayer.id, { opacity: parseFloat(e.target.value) })
              }
              className="w-full accent-amber-500"
            />
          </div>

          {/* CONTEXTUAL ALIGNMENT TOOLS (SINGLE -> CANVAS, MULTI -> SELECTION BOUNDS) */}
          {( (isAlignableLayer(selectedLayer) && (selectedLayer.type !== 'background' || Boolean(config.imageUrl))) || alignableSelectedCount >= 2 ) && (
            <div className="pt-2 border-t border-neutral-800/80 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-300">
                <span className="font-semibold">
                  {alignableSelectedCount >= 2
                    ? `Selection Align (${alignableSelectedCount})`
                    : 'Canvas Alignment'}
                </span>
                <span className="text-[10px] text-neutral-500">
                  {alignableSelectedCount >= 2
                    ? 'Aligns selected items'
                    : 'Edge Snap · Alt free-drag'}
                </span>
              </div>
              <div
                className={`grid gap-1 ${
                  alignableSelectedCount >= 3 ? 'grid-cols-8' : 'grid-cols-6'
                }`}
              >
                {(
                  [
                    {
                      dir: 'left' as AlignDirection,
                      label:
                        alignableSelectedCount >= 2
                          ? 'Align Left Edges of Selection'
                          : 'Align Left Edge',
                      Icon: AlignHorizontalJustifyStart,
                    },
                    {
                      dir: 'center-x' as AlignDirection,
                      label:
                        alignableSelectedCount >= 2
                          ? 'Center Selection Horizontally'
                          : 'Center Horizontally',
                      Icon: AlignHorizontalJustifyCenter,
                    },
                    {
                      dir: 'right' as AlignDirection,
                      label:
                        alignableSelectedCount >= 2
                          ? 'Align Right Edges of Selection'
                          : 'Align Right Edge',
                      Icon: AlignHorizontalJustifyEnd,
                    },
                    {
                      dir: 'top' as AlignDirection,
                      label:
                        alignableSelectedCount >= 2
                          ? 'Align Top Edges of Selection'
                          : 'Align Top Edge',
                      Icon: AlignVerticalJustifyStart,
                    },
                    {
                      dir: 'center-y' as AlignDirection,
                      label:
                        alignableSelectedCount >= 2
                          ? 'Center Selection Vertically'
                          : 'Center Vertically',
                      Icon: AlignVerticalJustifyCenter,
                    },
                    {
                      dir: 'bottom' as AlignDirection,
                      label:
                        alignableSelectedCount >= 2
                          ? 'Align Bottom Edges of Selection'
                          : 'Align Bottom Edge',
                      Icon: AlignVerticalJustifyEnd,
                    },
                  ] as const
                ).map(({ dir, label, Icon }) => (
                  <button
                    key={dir}
                    type="button"
                    disabled={alignableSelectedCount === 0}
                    onClick={() =>
                      onChangeConfig((prev) => applySelectionAlignment(prev, dir))
                    }
                    title={alignableSelectedCount === 0 ? 'Unlock layer to align' : label}
                    aria-label={label}
                    className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-amber-500/50 text-neutral-300 hover:text-amber-300 flex items-center justify-center transition-all disabled:opacity-35 disabled:pointer-events-none"
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
                {alignableSelectedCount >= 3 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => applySelectionAlignment(prev, 'distribute-x'))
                      }
                      title="Distribute Horizontally Evenly"
                      aria-label="Distribute Horizontally"
                      className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-amber-500/50 text-neutral-300 hover:text-amber-300 flex items-center justify-center transition-all"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M4 3v18M20 3v18M9 7h6v10H9z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => applySelectionAlignment(prev, 'distribute-y'))
                      }
                      title="Distribute Vertically Evenly"
                      aria-label="Distribute Vertically"
                      className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-amber-500/50 text-neutral-300 hover:text-amber-300 flex items-center justify-center transition-all"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M3 4h18M3 20h18M7 9h10v6H7z" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* CALENDAR LAYER DETAILS */}
          {selectedLayer.type === 'calendar' && (
            <div className="space-y-3 pt-1 border-t border-neutral-800/80">
              <div className="p-2.5 bg-neutral-900/70 border border-neutral-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-neutral-200">
                      Glass / Card Background
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      Turn off for transparent background
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        zoneStyle: prev.zoneStyle === 'overlay' ? 'blur' : 'overlay',
                        textShadowEnabled:
                          prev.zoneStyle !== 'overlay' ? true : prev.textShadowEnabled,
                      }))
                    }
                    className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${
                      config.zoneStyle !== 'overlay' ? 'bg-amber-500' : 'bg-neutral-700'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                        config.zoneStyle !== 'overlay' ? 'left-4.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'blur', label: 'Frosted Glass' },
                      { id: 'solid', label: 'Solid Card' },
                      { id: 'overlay', label: 'Transparent' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          zoneStyle: mode.id,
                          textShadowEnabled:
                            mode.id === 'overlay' ? true : prev.textShadowEnabled,
                        }))
                      }
                      className={`py-1 px-1.5 text-[10px] font-semibold rounded-lg border transition-all ${
                        config.zoneStyle === mode.id
                          ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2.5 bg-neutral-900/70 border border-neutral-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-neutral-200">
                      2027 Year Badge (✦ 2027 ✦)
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      Show or hide badge above calendar
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        showYearBadge: !prev.showYearBadge,
                      }))
                    }
                    className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${
                      config.showYearBadge ? 'bg-amber-500' : 'bg-neutral-700'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                        config.showYearBadge ? 'left-4.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                {config.showYearBadge && (
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'pill', label: '✦ 2027 ✦ Pill' },
                        { id: 'clean', label: '2027 Border' },
                        { id: 'minimal', label: '2027 Plain' },
                      ] as const
                    ).map((bs) => {
                      const active = (config.yearBadgeStyle || 'pill') === bs.id;
                      return (
                        <button
                          key={bs.id}
                          onClick={() =>
                            onChangeConfig((prev) => ({ ...prev, yearBadgeStyle: bs.id }))
                          }
                          className={`py-1 px-1.5 text-[10px] font-semibold rounded-lg border transition-all ${
                            active
                              ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                              : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                          }`}
                        >
                          {bs.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="text-[11px] text-neutral-400 bg-neutral-900/50 border border-neutral-800/80 rounded-xl p-2.5 leading-relaxed">
                {selectedLayer.locked
                  ? 'Calendar & Months layer is locked. Unlock it to drag or resize the calendar frame on the canvas.'
                  : 'Drag inside the calendar frame to reposition or use resize handles. Customize months & grid in the Calendar tab.'}
              </div>
            </div>
          )}

          {/* BACKGROUND LAYER DETAILS */}
          {selectedLayer.type === 'background' && (
            <div className="space-y-2.5 pt-1 border-t border-neutral-800/80">
              <div className="flex items-center justify-between text-xs text-neutral-300">
                <span>Background Zoom</span>
                <div className="flex items-center gap-1">
                  <button
                    disabled={selectedLayer.locked}
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        imageScale: Math.max(0.3, Math.round((prev.imageScale - 0.15) * 100) / 100),
                      }))
                    }
                    className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono text-amber-300 w-11 text-center">
                    {Math.round(config.imageScale * 100)}%
                  </span>
                  <button
                    disabled={selectedLayer.locked}
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        imageScale: Math.min(4, Math.round((prev.imageScale + 0.15) * 100) / 100),
                      }))
                    }
                    className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="range"
                min="0.3"
                max="4"
                step="0.05"
                disabled={selectedLayer.locked}
                value={config.imageScale}
                onChange={(e) =>
                  onChangeConfig((prev) => ({ ...prev, imageScale: parseFloat(e.target.value) }))
                }
                className="w-full accent-amber-500 disabled:opacity-40"
              />
              {config.imageUrl && onRequestCrop && (
                <button
                  type="button"
                  disabled={selectedLayer.locked}
                  onClick={() => onRequestCrop({ kind: 'background' })}
                  className="w-full py-2 px-3 rounded-xl bg-neutral-900 hover:bg-amber-500/15 border border-neutral-700 hover:border-amber-500/60 text-neutral-100 hover:text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-40"
                >
                  <Crop className="w-3.5 h-3.5 text-amber-400" />
                  <span>Crop Base Background Photo</span>
                </button>
              )}
            </div>
          )}

          {/* COLOR LAYER INSPECTOR */}
          {selectedLayer.type === 'color' && (
            <div className="space-y-3 pt-1 border-t border-neutral-800/80">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => updateLayer(selectedLayer.id, { fullCanvas: true })}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg border ${
                    selectedLayer.fullCanvas
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                  }`}
                >
                  Full Canvas Color
                </button>
                <button
                  onClick={() => updateLayer(selectedLayer.id, { fullCanvas: false })}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg border ${
                    !selectedLayer.fullCanvas
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                  }`}
                >
                  Movable Block / Card
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => updateLayer(selectedLayer.id, { fillType: 'solid' })}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg border ${
                    selectedLayer.fillType === 'solid'
                      ? 'bg-neutral-800 border-amber-500/50 text-neutral-100'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                  }`}
                >
                  Solid Color
                </button>
                <button
                  onClick={() => updateLayer(selectedLayer.id, { fillType: 'gradient' })}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg border ${
                    selectedLayer.fillType === 'gradient'
                      ? 'bg-neutral-800 border-amber-500/50 text-neutral-100'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                  }`}
                >
                  Gradient
                </button>
              </div>

              {/* Color Pickers */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1.5">
                  <span className="text-[11px] text-neutral-300">
                    {selectedLayer.fillType === 'gradient' ? 'Start Color' : 'Fill Color'}
                  </span>
                  <ColorPickerWithEyedropper
                    value={selectedLayer.color}
                    onChange={(hex) => updateLayer(selectedLayer.id, { color: hex })}
                    showHexText
                  />
                </div>
                {selectedLayer.fillType === 'gradient' && (
                  <div className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1.5">
                    <span className="text-[11px] text-neutral-300">Gradient End</span>
                    <ColorPickerWithEyedropper
                      value={selectedLayer.gradientEnd}
                      onChange={(hex) => updateLayer(selectedLayer.id, { gradientEnd: hex })}
                      showHexText
                    />
                  </div>
                )}
              </div>

              {selectedLayer.fillType === 'gradient' && (
                <div>
                  <div className="flex justify-between text-[11px] text-neutral-400 mb-0.5">
                    <span>Gradient Angle</span>
                    <span className="font-mono">{selectedLayer.gradientAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="5"
                    value={selectedLayer.gradientAngle}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, { gradientAngle: parseInt(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
              )}

              {/* Quick Aesthetic Swatches */}
              <div>
                <span className="block text-[10px] text-neutral-400 mb-1.5">
                  Quick Color Swatches:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw.color}
                      onClick={() => updateLayer(selectedLayer.id, { color: sw.color })}
                      title={sw.label}
                      className="w-6 h-6 rounded-full border border-neutral-600 hover:scale-110 transition-transform"
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                </div>
              </div>

              {!selectedLayer.fullCanvas && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div>
                    <div className="flex justify-between text-[10px] text-neutral-400 mb-0.5">
                      <span>W</span>
                      <span className="font-mono">{selectedLayer.widthPct}%</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={selectedLayer.widthPct}
                      disabled={selectedLayer.locked}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, { widthPct: parseInt(e.target.value) })
                      }
                      className="w-full accent-amber-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-neutral-400 mb-0.5">
                      <span>H</span>
                      <span className="font-mono">{selectedLayer.heightPct}%</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={selectedLayer.heightPct}
                      disabled={selectedLayer.locked}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, { heightPct: parseInt(e.target.value) })
                      }
                      className="w-full accent-amber-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-neutral-400 mb-0.5">
                      <span>Radius</span>
                      <span className="font-mono">{selectedLayer.borderRadius}px</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="60"
                      value={selectedLayer.borderRadius}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, { borderRadius: parseInt(e.target.value) })
                      }
                      className="w-full accent-amber-500"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* IMAGE LAYER INSPECTOR */}
          {selectedLayer.type === 'image' && (
            <div className="space-y-3 pt-1 border-t border-neutral-800/80">
              <div className="flex items-center justify-between text-xs text-neutral-300">
                <span>Layer Zoom</span>
                <div className="flex items-center gap-1">
                  <button
                    disabled={selectedLayer.locked}
                    onClick={() =>
                      updateLayer(selectedLayer.id, {
                        scale: Math.max(0.25, Math.round((selectedLayer.scale - 0.15) * 100) / 100),
                      })
                    }
                    className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    disabled={selectedLayer.locked}
                    onClick={() => updateLayer(selectedLayer.id, { scale: 1 })}
                    className="px-2 py-0.5 rounded bg-neutral-800 text-[11px] font-mono text-amber-300"
                  >
                    {Math.round(selectedLayer.scale * 100)}%
                  </button>
                  <button
                    disabled={selectedLayer.locked}
                    onClick={() =>
                      updateLayer(selectedLayer.id, {
                        scale: Math.min(4, Math.round((selectedLayer.scale + 0.15) * 100) / 100),
                      })
                    }
                    className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                type="range"
                min="0.25"
                max="4"
                step="0.05"
                disabled={selectedLayer.locked}
                value={selectedLayer.scale}
                onChange={(e) =>
                  updateLayer(selectedLayer.id, { scale: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-500 disabled:opacity-40"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] text-neutral-400 mb-0.5">
                    <span>Width</span>
                    <span className="font-mono">{selectedLayer.widthPct}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    disabled={selectedLayer.locked}
                    value={selectedLayer.widthPct}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, { widthPct: parseInt(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-neutral-400 mb-0.5">
                    <span>Radius</span>
                    <span className="font-mono">{selectedLayer.borderRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    step="2"
                    value={selectedLayer.borderRadius}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, { borderRadius: parseInt(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
              </div>
              {onRequestCrop && (
                <button
                  type="button"
                  disabled={selectedLayer.locked}
                  onClick={() =>
                    onRequestCrop({
                      kind: 'image',
                      layerId: selectedLayer.id,
                      url: selectedLayer.url,
                      name: selectedLayer.name,
                    })
                  }
                  className="w-full py-2 px-3 rounded-xl bg-neutral-900 hover:bg-amber-500/15 border border-neutral-700 hover:border-amber-500/60 text-neutral-100 hover:text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-40"
                >
                  <Crop className="w-3.5 h-3.5 text-amber-400" />
                  <span>Crop Layer Image</span>
                </button>
              )}
            </div>
          )}

          {/* TEXT LAYER INSPECTOR */}
          {selectedLayer.type === 'text' && (
            <div className="space-y-3 pt-1 border-t border-neutral-800/80">
              <div>
                <label className="block text-[11px] text-neutral-400 mb-1">Text Content</label>
                <textarea
                  rows={2}
                  disabled={selectedLayer.locked}
                  value={selectedLayer.text}
                  onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value })}
                  placeholder="Enter custom text..."
                  className="w-full bg-neutral-900 border border-neutral-700 text-neutral-100 text-xs rounded-lg p-2 outline-none focus:border-amber-500 disabled:opacity-50"
                />
              </div>

              <FontPicker
                label="Font Family (Signature, Vogue, Retro & Handdrawn)"
                value={selectedLayer.fontFamily}
                disabled={selectedLayer.locked}
                onChange={(fontValue) =>
                  updateLayer(selectedLayer.id, { fontFamily: fontValue })
                }
              />

              {/* Colors & Box Fill */}
              <div className="space-y-2">
                <div className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1.5">
                  <span className="text-[11px] text-neutral-300">Text Color</span>
                  <ColorPickerWithEyedropper
                    value={selectedLayer.color}
                    disabled={selectedLayer.locked}
                    onChange={(hex) => updateLayer(selectedLayer.id, { color: hex })}
                    showHexText
                  />
                </div>
                <div className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1.5">
                  <span className="text-[11px] text-neutral-300">Backdrop</span>
                  <div className="flex items-center gap-1">
                    <ColorPickerWithEyedropper
                      value={
                        selectedLayer.bgColor === 'transparent'
                          ? '#000000'
                          : selectedLayer.bgColor
                      }
                      fallbackHex="#000000"
                      disabled={selectedLayer.locked}
                      onChange={(hex) => updateLayer(selectedLayer.id, { bgColor: hex })}
                    />
                    {selectedLayer.bgColor !== 'transparent' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateLayer(selectedLayer.id, { bgColor: 'transparent' })
                        }
                        title="Clear Backdrop"
                        className="text-[10px] text-neutral-400 hover:text-amber-300 px-1.5 py-0.5 rounded bg-neutral-800"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Formatting Toggles */}
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() =>
                    updateLayer(selectedLayer.id, {
                      fontWeight: selectedLayer.fontWeight === 'bold' ? 'normal' : 'bold',
                    })
                  }
                  className={`px-2.5 py-1 rounded-md text-xs font-bold border ${
                    selectedLayer.fontWeight === 'bold'
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                  }`}
                >
                  B
                </button>
                <button
                  onClick={() =>
                    updateLayer(selectedLayer.id, { italic: !selectedLayer.italic })
                  }
                  className={`px-2.5 py-1 rounded-md text-xs italic border ${
                    selectedLayer.italic
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                  }`}
                >
                  I
                </button>
                <button
                  onClick={() =>
                    updateLayer(selectedLayer.id, { uppercase: !selectedLayer.uppercase })
                  }
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border ${
                    selectedLayer.uppercase
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                  }`}
                >
                  AA
                </button>
                <button
                  onClick={() =>
                    updateLayer(selectedLayer.id, {
                      shadowEnabled: !selectedLayer.shadowEnabled,
                    })
                  }
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border ${
                    selectedLayer.shadowEnabled
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                  }`}
                >
                  Shadow
                </button>
                {(['left', 'center', 'right'] as const).map((al) => (
                  <button
                    key={al}
                    onClick={() => updateLayer(selectedLayer.id, { textAlign: al })}
                    className={`px-2 py-1 rounded-md text-[10px] uppercase font-semibold border ${
                      selectedLayer.textAlign === al
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                    }`}
                  >
                    {al[0]}
                  </button>
                ))}
              </div>

              {/* Size, Zoom & Rotation */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] text-neutral-400 mb-0.5">
                    <span>Font Size</span>
                    <span className="font-mono">{selectedLayer.fontSizePx}px</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="160"
                    value={selectedLayer.fontSizePx}
                    disabled={selectedLayer.locked}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, { fontSizePx: parseInt(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-neutral-400 mb-0.5">
                    <span>Rotation</span>
                    <span className="font-mono">{selectedLayer.rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min="-45"
                    max="45"
                    value={selectedLayer.rotation}
                    disabled={selectedLayer.locked}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, { rotation: parseInt(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] text-neutral-400 mb-0.5">
                    <span>Box Width</span>
                    <span className="font-mono">{selectedLayer.widthPct}%</span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="100"
                    value={selectedLayer.widthPct}
                    disabled={selectedLayer.locked}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, { widthPct: parseInt(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
                <div className="flex items-end justify-end">
                  <button
                    disabled={selectedLayer.locked}
                    onClick={() =>
                      updateLayer(selectedLayer.id, {
                        x: 50,
                        y: 28,
                        scale: 1,
                        rotation: 0,
                      })
                    }
                    className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 disabled:opacity-40"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Position</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
