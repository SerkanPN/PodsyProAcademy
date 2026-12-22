import React from 'react';
import { POSTER_SIZES, THEME_PRESETS } from '../../constants/calendarPresets';
import { CalendarPosition, CalendarZoneStyle, PosterConfig, ThemePreset } from '../../types/calendar';
import { getArrangementOptions } from '../../utils/calendarEngine';
import {
  Sparkles,
  Layers,
  Sliders,
  Check,
  Maximize2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  RotateCcw,
  LayoutGrid,
  RectangleVertical,
  RectangleHorizontal,
  Square as SquareIcon,
} from 'lucide-react';

interface ThemePresetsTabProps {
  config: PosterConfig;
  onChangeConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
}

export const ThemePresetsTab: React.FC<ThemePresetsTabProps> = ({ config, onChangeConfig }) => {
  const arrangementOptions = getArrangementOptions(config.selectedMonths.length);

  const handleApplyPreset = (preset: ThemePreset) => {
    onChangeConfig((prev) => ({
      ...prev,
      fontHeading: preset.fontHeading,
      fontBody: preset.fontBody,
      bgColor: preset.bgColor,
      textColor: preset.textColor,
      accentColor: preset.accentColor,
      imageFilter: preset.filter,
      layout: preset.layout,
      zoneStyle:
        preset.id === 'editorial-vogue'
          ? 'overlay'
          : preset.id === 'terracotta-sun'
          ? 'solid'
          : 'blur',
      zoneBgColor:
        preset.textColor === '#FFFFFF' || preset.textColor === '#F5F5F5'
          ? 'rgba(0, 0, 0, 0.45)'
          : 'rgba(255, 255, 255, 0.65)',
    }));
  };

  const handlePositionPreset = (pos: CalendarPosition) => {
    onChangeConfig((prev) => {
      if (pos === 'side-right') {
        return {
          ...prev,
          calendarPosition: pos,
          calendarFreePos: false,
          calendarWidthPercent: 42,
          calendarHeightMode: 'custom',
          calendarHeightPercent: 94,
          calendarAlignX: 'right',
        };
      }
      if (pos === 'bottom-card' || pos === 'center-overlay') {
        return {
          ...prev,
          calendarPosition: pos,
          calendarFreePos: false,
          calendarWidthPercent: 86,
          calendarHeightMode: 'auto',
          calendarAlignX: 'center',
        };
      }
      return {
        ...prev,
        calendarPosition: pos,
        calendarFreePos: false,
        calendarWidthPercent: 100,
        calendarHeightMode: 'auto',
        calendarAlignX: 'center',
      };
    });
  };

  const zoneStyles: { id: CalendarZoneStyle; name: string; desc: string }[] = [
    {
      id: 'blur',
      name: '1. Frosted Glass (Backdrop Blur)',
      desc: 'The artwork softly blurs behind calendar dates. Modern, aesthetic & premium.',
    },
    {
      id: 'solid',
      name: '2. Solid Panel (Custom Color)',
      desc: 'Clean opaque or translucent panel with customizable color and opacity.',
    },
    {
      id: 'overlay',
      name: '3. Transparent / No Background (Direct Overlay)',
      desc: 'No glass or solid card behind calendar. Dates render directly over artwork with contrast shadows.',
    },
  ];

  const positions: { id: CalendarPosition; name: string }[] = [
    { id: 'bottom-band', name: 'Bottom Band' },
    { id: 'bottom-card', name: 'Floating Bottom Card' },
    { id: 'top-band', name: 'Top Band' },
    { id: 'side-right', name: 'Right Side Column' },
    { id: 'center-overlay', name: 'Center Card' },
  ];

  return (
    <div className="space-y-6">
      {/* SECTION 0: POSTER ASPECT RATIO & ORIENTATION */}
      <div className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-3">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-amber-300 block mb-1.5">
            Aspect Ratio
          </label>
          <select
            value={config.sizeId}
            onChange={(e) => onChangeConfig((prev) => ({ ...prev, sizeId: e.target.value }))}
            className="w-full bg-neutral-800/90 border border-neutral-700 text-neutral-200 text-xs rounded-xl p-2.5 outline-none focus:border-amber-500"
          >
            {POSTER_SIZES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block mb-1.5">
            Canvas Orientation
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'portrait' as const, label: 'Portrait', icon: <RectangleVertical className="w-3.5 h-3.5" /> },
              { id: 'landscape' as const, label: 'Landscape', icon: <RectangleHorizontal className="w-3.5 h-3.5" /> },
              { id: 'square' as const, label: 'Square (1:1)', icon: <SquareIcon className="w-3.5 h-3.5" /> },
            ].map((ori) => {
              const isSelected = config.orientation === ori.id;
              return (
                <button
                  key={ori.id}
                  onClick={() => onChangeConfig((prev) => ({ ...prev, orientation: ori.id }))}
                  className={`py-2 px-2 text-xs font-semibold rounded-xl border transition-all flex items-center justify-center gap-1.5 ${
                    isSelected
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                      : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  {ori.icon}
                  <span>{ori.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SECTION 1: CALENDAR FRAME SIZE & DIMENSIONS */}
      <div className="p-3.5 rounded-2xl bg-neutral-950/80 border border-amber-500/30 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Calendar Frame Size</span>
          </label>
          <button
            onClick={() =>
              onChangeConfig((prev) => ({
                ...prev,
                calendarFreePos: false,
                calendarX: 50,
                calendarY: 100,
                calendarWidthPercent: 100,
                calendarHeightMode: 'auto',
                calendarHeightPercent: 38,
                calendarAlignX: 'center',
                monthColumns: 'auto',
                monthGroupScale: 1.0,
              }))
            }
            className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>

        <p className="text-[11px] text-neutral-400 leading-relaxed">
          Drag the frame on the poster to move it, or drag any edge/corner handle to resize. Months auto-fit cleanly inside the frame.
        </p>

        {/* Frame Width Slider */}
        <div>
          <div className="flex justify-between text-xs text-neutral-300 mb-1">
            <span>Frame Width</span>
            <span className="font-mono text-amber-300 font-semibold">
              {config.calendarWidthPercent}%
            </span>
          </div>
          <input
            type="range"
            min="28"
            max="100"
            step="1"
            value={config.calendarWidthPercent}
            onChange={(e) =>
              onChangeConfig((prev) => ({
                ...prev,
                calendarWidthPercent: parseInt(e.target.value),
              }))
            }
            className="w-full accent-amber-500"
          />
          <div className="grid grid-cols-4 gap-1.5 mt-1.5">
            {[
              { label: 'Compact 40%', val: 40 },
              { label: 'Medium 65%', val: 65 },
              { label: 'Card 85%', val: 85 },
              { label: 'Full 100%', val: 100 },
            ].map((preset) => (
              <button
                key={preset.val}
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, calendarWidthPercent: preset.val }))
                }
                className={`py-1 text-[10px] rounded-lg border font-medium transition-all ${
                  config.calendarWidthPercent === preset.val
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                    : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Frame Height Mode & Slider */}
        <div className="pt-2 border-t border-neutral-800/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-300">Frame Height</span>
            <div className="flex bg-neutral-900 p-0.5 rounded-lg border border-neutral-800">
              <button
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, calendarHeightMode: 'auto' }))
                }
                className={`px-2.5 py-0.5 text-[10px] font-semibold rounded-md transition-all ${
                  config.calendarHeightMode === 'auto'
                    ? 'bg-amber-500 text-neutral-950'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Auto Fit
              </button>
              <button
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, calendarHeightMode: 'custom' }))
                }
                className={`px-2.5 py-0.5 text-[10px] font-semibold rounded-md transition-all ${
                  config.calendarHeightMode === 'custom'
                    ? 'bg-amber-500 text-neutral-950'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Custom %
              </button>
            </div>
          </div>

          {config.calendarHeightMode === 'custom' && (
            <div>
              <div className="flex justify-between text-[11px] text-neutral-400 mb-1">
                <span>Custom Height (% of Poster)</span>
                <span className="font-mono text-amber-300 font-semibold">
                  {config.calendarHeightPercent}%
                </span>
              </div>
              <input
                type="range"
                min="18"
                max="100"
                step="1"
                value={config.calendarHeightPercent}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    calendarHeightPercent: parseInt(e.target.value),
                  }))
                }
                className="w-full accent-amber-500"
              />
            </div>
          )}
        </div>

        {/* Month Arrangement (Side-by-Side / Stacked / Grid) */}
        {config.selectedMonths.length > 1 && (
          <div className="pt-2 border-t border-neutral-800/80 space-y-1.5">
            <span className="text-xs text-neutral-300 flex items-center gap-1.5">
              <LayoutGrid className="w-3 h-3 text-amber-400" />
              <span>Month Arrangement ({config.selectedMonths.length} Months)</span>
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {arrangementOptions.map((opt) => {
                const isSelected = config.monthColumns === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    onClick={() =>
                      onChangeConfig((prev) => ({ ...prev, monthColumns: opt.value }))
                    }
                    className={`py-1 px-1.5 text-[10px] font-semibold rounded-lg border transition-all text-center ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                        : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Horizontal Alignment */}
        <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between">
          <span className="text-xs text-neutral-300">Horizontal Align</span>
          <div className="flex bg-neutral-900 p-0.5 rounded-lg border border-neutral-800 gap-0.5">
            {[
              { id: 'left' as const, icon: <AlignLeft className="w-3.5 h-3.5" />, label: 'Left' },
              { id: 'center' as const, icon: <AlignCenter className="w-3.5 h-3.5" />, label: 'Center' },
              { id: 'right' as const, icon: <AlignRight className="w-3.5 h-3.5" />, label: 'Right' },
            ].map((al) => (
              <button
                key={al.id}
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, calendarAlignX: al.id }))
                }
                title={al.label}
                className={`px-2.5 py-1 rounded-md text-xs flex items-center gap-1 transition-all ${
                  config.calendarAlignX === al.id
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {al.icon}
              </button>
            ))}
          </div>
        </div>

        {/* Inner Content Scale */}
        <div className="pt-2 border-t border-neutral-800/80 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-300 flex items-center gap-1.5">
              <Sliders className="w-3 h-3 text-amber-400" />
              <span>Inner Text & Grid Scale</span>
            </span>
            <span className="text-xs font-mono text-neutral-300">
              {config.monthGroupScale.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min="0.6"
            max="1.8"
            step="0.05"
            value={config.monthGroupScale}
            onChange={(e) =>
              onChangeConfig((prev) => ({
                ...prev,
                monthGroupScale: parseFloat(e.target.value),
              }))
            }
            className="w-full accent-amber-500"
          />
        </div>
      </div>

      {/* SECTION 2: CALENDAR PLACEMENT ON POSTER */}
      <div className="pt-4 border-t border-neutral-800">
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 block mb-1.5">
          Quick Placement Anchor
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {positions.map((pos) => {
            const isSelected = config.calendarPosition === pos.id;
            return (
              <button
                key={pos.id}
                onClick={() => handlePositionPreset(pos.id)}
                className={`py-2 px-2.5 text-xs rounded-xl border text-left transition-all flex items-center justify-between ${
                  isSelected
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                    : 'bg-neutral-850 text-neutral-300 border-neutral-800 hover:border-neutral-700'
                }`}
              >
                <span className="truncate">{pos.name}</span>
                {isSelected && <span className="text-amber-400 font-bold ml-1">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 3: 3 CORE BACKGROUND MODES */}
      <div className="pt-4 border-t border-neutral-800">
        <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-1.5">
          <Layers className="w-4 h-4 text-amber-400" />
          <span>Calendar Background Style (3 Modes)</span>
        </label>
        <div className="space-y-2">
          {zoneStyles.map((zs) => {
            const isSelected = config.zoneStyle === zs.id;
            return (
              <button
                key={zs.id}
                onClick={() =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    zoneStyle: zs.id,
                    textShadowEnabled: zs.id === 'overlay' ? true : prev.textShadowEnabled,
                  }))
                }
                className={`w-full p-3 rounded-xl border text-left transition-all flex items-start justify-between ${
                  isSelected
                    ? 'border-amber-500 bg-amber-500/15 text-amber-200 shadow-sm'
                    : 'border-neutral-800 bg-neutral-900/60 text-neutral-300 hover:border-neutral-700'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-neutral-100 flex items-center gap-1.5">
                    <span>{zs.name}</span>
                    {isSelected && (
                      <span className="text-[9px] px-1.5 py-0.5 bg-amber-500 text-neutral-950 rounded-full font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                    {zs.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Zone Blur / Opacity Fine-Tuning */}
        {config.zoneStyle === 'blur' && (
          <div className="mt-3 p-3 bg-neutral-950/70 border border-neutral-800 rounded-xl space-y-2">
            <div className="flex justify-between text-xs text-neutral-400">
              <span>Glass Blur Strength</span>
              <span className="font-mono text-neutral-200">{config.blurIntensity}px</span>
            </div>
            <input
              type="range"
              min="8"
              max="40"
              step="2"
              value={config.blurIntensity}
              onChange={(e) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  blurIntensity: parseInt(e.target.value),
                }))
              }
              className="w-full accent-amber-500"
            />
          </div>
        )}

        {config.zoneStyle === 'solid' && (
          <div className="mt-3 p-3 bg-neutral-950/70 border border-neutral-800 rounded-xl space-y-2">
            <div className="flex justify-between text-xs text-neutral-400">
              <span>Panel Opacity</span>
              <span className="font-mono text-neutral-200">
                {Math.round(config.zoneOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.2"
              max="1.0"
              step="0.05"
              value={config.zoneOpacity}
              onChange={(e) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  zoneOpacity: parseFloat(e.target.value),
                }))
              }
              className="w-full accent-amber-500"
            />
          </div>
        )}
      </div>

      {/* SECTION 4: PRESETS */}
      <div className="pt-4 border-t border-neutral-800">
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Curated Theme Presets</span>
          </label>
          <span className="text-[10px] text-neutral-500">One-Click Apply</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {THEME_PRESETS.map((p) => {
            const isSelected =
              config.bgColor === p.bgColor && config.textColor === p.textColor;
            return (
              <button
                key={p.id}
                onClick={() => handleApplyPreset(p)}
                className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between relative group ${
                  isSelected
                    ? 'border-amber-500 bg-amber-500/10 shadow-sm shadow-amber-500/10'
                    : 'border-neutral-800 bg-neutral-900/60 hover:border-neutral-700 hover:bg-neutral-800/50'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <span
                    className="w-4 h-4 rounded-full border border-neutral-700/60 shadow-xs"
                    style={{ backgroundColor: p.bgColor }}
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-neutral-700/60 shadow-xs"
                    style={{ backgroundColor: p.textColor }}
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-neutral-700/60 shadow-xs"
                    style={{ backgroundColor: p.accentColor }}
                  />
                  {isSelected && (
                    <span className="ml-auto w-4 h-4 rounded-full bg-amber-500 text-neutral-950 flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>

                <div className="text-xs font-semibold text-neutral-200 group-hover:text-amber-300 transition-colors">
                  {p.name}
                </div>
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
};
