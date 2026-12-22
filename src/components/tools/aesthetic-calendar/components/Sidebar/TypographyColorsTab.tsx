import React from 'react';
import { PosterConfig } from '../../types/calendar';
import { Type, Palette } from 'lucide-react';
import { FontPicker } from '../common/FontPicker';
import { ColorPickerWithEyedropper } from '../common/ColorPickerWithEyedropper';

interface TypographyColorsTabProps {
  config: PosterConfig;
  onChangeConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
}

export const TypographyColorsTab: React.FC<TypographyColorsTabProps> = ({
  config,
  onChangeConfig,
}) => {
  const quickPalettes = [
    {
      name: 'Modern Crisp White',
      bg: '#18181B',
      month: '#FFFFFF',
      weekday: '#A1A1AA',
      day: '#FAFAFA',
      weekend: '#E4E4E7',
      title: '#FFFFFF',
      accent: '#D4AF37',
    },
    {
      name: 'Warm Gold & Midnight',
      bg: '#121214',
      month: '#F59E0B',
      weekday: '#D97706',
      day: '#F3F4F6',
      weekend: '#FBBF24',
      title: '#FCD34D',
      accent: '#D97706',
    },
    {
      name: 'Warm Cream & Walnut',
      bg: '#FAF7F2',
      month: '#2C2825',
      weekday: '#78716C',
      day: '#1C1917',
      weekend: '#B45309',
      title: '#2C2825',
      accent: '#C2410C',
    },
    {
      name: 'Botanical Sage',
      bg: '#EFF2EE',
      month: '#1D2A20',
      weekday: '#576F5E',
      day: '#1D2A20',
      weekend: '#2D6A4F',
      title: '#1D2A20',
      accent: '#40916C',
    },
    {
      name: 'Terracotta Earth',
      bg: '#F9F5F0',
      month: '#9A3412',
      weekday: '#78716C',
      day: '#292524',
      weekend: '#EA580C',
      title: '#7C2D12',
      accent: '#C2410C',
    },
  ];

  return (
    <div className="space-y-6">
      {/* SECTION 1: FONTS WITH LIVE PREVIEW */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5 mb-1.5">
          <Type className="w-3.5 h-3.5 text-amber-400" />
          <span>Typography &amp; Fonts (60 Curated Styles)</span>
        </label>
        <p className="text-xs text-neutral-400 mb-3">
          Every font previews live in its own typeface: Signature, Vogue Editorial, Retro Poster &amp; Handdrawn.
        </p>

        <div className="space-y-3">
          <FontPicker
            label="Heading & Month Names Font"
            value={config.fontHeading}
            onChange={(fontHeading) =>
              onChangeConfig((prev) => ({ ...prev, fontHeading }))
            }
          />

          <FontPicker
            label="Calendar Dates & Body Font"
            value={config.fontBody}
            onChange={(fontBody) =>
              onChangeConfig((prev) => ({ ...prev, fontBody }))
            }
          />
        </div>
      </div>

      {/* SECTION 2: GRANULAR COLOR CONTROLS WITH EYEDROPPER */}
      <div className="pt-4 border-t border-neutral-800">
        <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-1.5">
          <Palette className="w-3.5 h-3.5 text-amber-400" />
          <span>Custom Element Colors &amp; Eyedropper</span>
        </label>
        <p className="text-xs text-neutral-400 mb-3">
          Pick custom colors or use the eyedropper pipette to sample colors anywhere on the canvas or screen.
        </p>

        {/* Quick Palettes */}
        <div className="mb-4">
          <label className="block text-[11px] text-neutral-400 mb-1.5">Quick Palette Starters:</label>
          <div className="grid grid-cols-2 gap-1.5">
            {quickPalettes.map((p) => (
              <button
                key={p.name}
                onClick={() =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    bgColor: p.bg,
                    monthTitleColor: p.month,
                    weekdayHeaderColor: p.weekday,
                    dayNumberColor: p.day,
                    weekendColor: p.weekend,
                    titleColor: p.title,
                    accentColor: p.accent,
                  }))
                }
                className="p-2 rounded-xl border border-neutral-800 bg-neutral-900/60 hover:border-neutral-700 text-left flex items-center gap-2 transition-all"
              >
                <div className="flex -space-x-1.5 shrink-0">
                  <span className="w-3.5 h-3.5 rounded-full border border-neutral-700" style={{ backgroundColor: p.bg }} />
                  <span className="w-3.5 h-3.5 rounded-full border border-neutral-700" style={{ backgroundColor: p.month }} />
                  <span className="w-3.5 h-3.5 rounded-full border border-neutral-700" style={{ backgroundColor: p.weekend }} />
                </div>
                <span className="text-[11px] text-neutral-300 font-medium truncate">{p.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Individual Element Color Pickers + Eyedropper */}
        <div className="space-y-2.5 p-3 bg-neutral-950/70 border border-neutral-800 rounded-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-neutral-300 truncate">Month Names</span>
            <ColorPickerWithEyedropper
              value={config.monthTitleColor}
              fallbackHex="#FFFFFF"
              showHexText
              onChange={(hex) =>
                onChangeConfig((prev) => ({ ...prev, monthTitleColor: hex }))
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-neutral-300 truncate">Weekday Headers</span>
            <ColorPickerWithEyedropper
              value={config.weekdayHeaderColor}
              fallbackHex="#E4E4E7"
              showHexText
              onChange={(hex) =>
                onChangeConfig((prev) => ({ ...prev, weekdayHeaderColor: hex }))
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-neutral-300 truncate">Weekday Day Numbers</span>
            <ColorPickerWithEyedropper
              value={config.dayNumberColor}
              fallbackHex="#FFFFFF"
              showHexText
              onChange={(hex) =>
                onChangeConfig((prev) => ({ ...prev, dayNumberColor: hex }))
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-neutral-300 truncate">Weekend Day Numbers</span>
            <ColorPickerWithEyedropper
              value={config.weekendColor}
              fallbackHex="#FBBF24"
              showHexText
              onChange={(hex) =>
                onChangeConfig((prev) => ({ ...prev, weekendColor: hex }))
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-neutral-300 truncate">Main Title &amp; Year Badge</span>
            <ColorPickerWithEyedropper
              value={config.titleColor}
              fallbackHex="#F5F5F5"
              showHexText
              onChange={(hex) =>
                onChangeConfig((prev) => ({ ...prev, titleColor: hex }))
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-neutral-300 truncate">Special Dates &amp; Accent</span>
            <ColorPickerWithEyedropper
              value={config.accentColor}
              fallbackHex="#D4AF37"
              showHexText
              onChange={(hex) =>
                onChangeConfig((prev) => ({ ...prev, accentColor: hex }))
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-800">
            <span className="text-xs text-neutral-300 truncate">Canvas Background</span>
            <ColorPickerWithEyedropper
              value={config.bgColor}
              fallbackHex="#18181B"
              showHexText
              onChange={(hex) =>
                onChangeConfig((prev) => ({ ...prev, bgColor: hex }))
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
};
