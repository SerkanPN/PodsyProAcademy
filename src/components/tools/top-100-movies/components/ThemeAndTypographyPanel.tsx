import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Pipette,
  RotateCcw,
} from 'lucide-react';
import { PALETTE_SWATCHES, POSTER_THEME_PRESETS } from '../data/themes';
import {
  CustomHeaderSettings,
  EditableColorKey,
  EditablePosterTheme,
  EyedropperTarget,
  PosterThemePreset,
  TextAlignOption,
} from '../types/studio';
import { FontPreviewSelect } from './FontPreviewSelect';

export type TypographyPanelSection = 'all' | 'theme' | 'title' | 'brand';

interface ThemeAndTypographyPanelProps {
  headerSettings: CustomHeaderSettings;
  defaultTemplateTitle: string;
  effectiveTheme: EditablePosterTheme;
  activePresetId: string | null;
  activeEyedropperKey: EyedropperTarget | null;
  titleInputRef?: React.RefObject<HTMLInputElement | null>;
  section?: TypographyPanelSection;
  onChangeHeader: (patch: Partial<CustomHeaderSettings>) => void;
  onSelectThemePreset: (preset: PosterThemePreset) => void;
  onChangeColor: (key: EditableColorKey, hex: string) => void;
  onToggleEyedropper: (key: EyedropperTarget) => void;
  onResetThemeColors: () => void;
}

const COLOR_FIELDS: { key: EditableColorKey; label: string }[] = [
  { key: 'titleColor', label: 'Title Font Color' },
  { key: 'textPrimary', label: 'Movie Font Color' },
  { key: 'textMuted', label: 'Year & Subtext Color' },
  { key: 'starStroke', label: 'Star Border Color' },
  { key: 'starFill', label: 'Star Fill Color' },
  { key: 'border', label: 'Frame Border Color' },
  { key: 'surface', label: 'Card / Strip Surface' },
  { key: 'slotBg', label: 'Poster Box Fill' },
  { key: 'slotBorder', label: 'Poster Box Border' },
  { key: 'accent', label: 'Counter & Accent' },
];

function normalizeHexInput(raw: string): string | null {
  const cleaned = raw.trim().startsWith('#') ? raw.trim() : `#${raw.trim()}`;
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) {
    return cleaned.toUpperCase();
  }
  return null;
}

export const ThemeAndTypographyPanel: React.FC<ThemeAndTypographyPanelProps> = ({
  headerSettings,
  defaultTemplateTitle,
  effectiveTheme,
  activePresetId,
  activeEyedropperKey,
  titleInputRef,
  section = 'all',
  onChangeHeader,
  onSelectThemePreset,
  onChangeColor,
  onToggleEyedropper,
  onResetThemeColors,
}) => {
  const [showAllColors, setShowAllColors] = useState(false);
  const resolvedBrandHex = (
    normalizeHexInput(headerSettings.brandFooterColor) || effectiveTheme.textMuted
  ).toUpperCase();

  const embedded = section !== 'all';
  const showTitle = section === 'all' || section === 'title';
  const showBrand = section === 'all' || section === 'brand';
  const showTheme = section === 'all' || section === 'theme';

  return (
    <div className={embedded ? 'space-y-4 text-xs' : 'space-y-4'}>
      {/* TITLE SECTION */}
      {showTitle && (
        <div
          className={
            embedded
              ? 'space-y-3 text-xs'
              : 'p-4 border border-[#E2DDD3] bg-white rounded-lg space-y-3 text-xs'
          }
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#141416]">
              Poster Title &amp; Alignment
            </h3>
            <button
              type="button"
              onClick={() =>
                onChangeHeader({
                  customTitle: defaultTemplateTitle,
                  titleFontSizePt: 26,
                  titleAlign: 'center',
                  titlePlacement: 'top',
                  titleOffsetX: 0,
                  titleOffsetY: 0,
                  titleLetterSpacingEm: 0,
                })
              }
              className="text-[11px] text-[#636059] hover:text-[#141416] inline-flex items-center gap-1 cursor-pointer"
              title="Reset title text, alignment & position"
            >
              <RotateCcw size={11} />
              Reset
            </button>
          </div>

          <label className="block">
            <span className="text-[11px] font-medium text-[#57534E]">
              Title Text (Drag directly on canvas to reposition)
            </span>
            <input
              ref={titleInputRef}
              type="text"
              value={headerSettings.customTitle}
              onChange={(e) => onChangeHeader({ customTitle: e.target.value })}
              placeholder="Write your poster title..."
              className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded-md bg-[#FAF8F4] text-[#141416] text-xs font-medium"
            />
          </label>

          {/* Horizontal Align & Vertical Placement */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[11px] font-medium text-[#57534E] block mb-1">
                Horizontal Align
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#EAE5DB] rounded-md">
                {(
                  [
                    { id: 'left', icon: AlignLeft, label: 'Align left' },
                    { id: 'center', icon: AlignCenter, label: 'Align center' },
                    { id: 'right', icon: AlignRight, label: 'Align right' },
                  ] as const
                ).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    title={label}
                    onClick={() => onChangeHeader({ titleAlign: id as TextAlignOption })}
                    className={`py-1 flex items-center justify-center rounded transition-colors cursor-pointer ${
                      headerSettings.titleAlign === id
                        ? 'bg-white text-[#141416] shadow-xs'
                        : 'text-[#57534E] hover:text-[#141416]'
                    }`}
                  >
                    <Icon size={13} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[11px] font-medium text-[#57534E] block mb-1">
                Vertical Placement
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAE5DB] rounded-md">
                <button
                  type="button"
                  onClick={() => onChangeHeader({ titlePlacement: 'top', titleOffsetY: 0 })}
                  className={`py-1 flex items-center justify-center gap-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    headerSettings.titlePlacement === 'top'
                      ? 'bg-white text-[#141416] shadow-xs'
                      : 'text-[#57534E] hover:text-[#141416]'
                  }`}
                >
                  <ArrowUpToLine size={12} />
                  Top
                </button>
                <button
                  type="button"
                  onClick={() => onChangeHeader({ titlePlacement: 'bottom', titleOffsetY: 0 })}
                  className={`py-1 flex items-center justify-center gap-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    headerSettings.titlePlacement === 'bottom'
                      ? 'bg-white text-[#141416] shadow-xs'
                      : 'text-[#57534E] hover:text-[#141416]'
                  }`}
                >
                  <ArrowDownToLine size={12} />
                  Bottom
                </button>
              </div>
            </div>
          </div>

          {/* Fine Offset Sliders */}
          <div className="pt-2 border-t border-[#EEEAE1] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#57534E]">
                Fine Offset (X / Y)
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangeHeader({ titleAlign: 'center', titleOffsetX: 0, titleOffsetY: 0 })
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8C6A1B] hover:underline cursor-pointer"
              >
                <Crosshair size={11} />
                Snap Center
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="flex justify-between text-[10px] text-[#57534E]">
                  <span>X Position</span>
                  <span className="font-mono-tabular font-semibold text-[#141416]">
                    {headerSettings.titleOffsetX > 0
                      ? `+${headerSettings.titleOffsetX}`
                      : headerSettings.titleOffsetX}
                    %
                  </span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={1}
                  value={headerSettings.titleOffsetX}
                  onChange={(e) => onChangeHeader({ titleOffsetX: Number(e.target.value) })}
                  className="w-full accent-[#141416] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-[#57534E]">
                  <span>Y Offset</span>
                  <span className="font-mono-tabular font-semibold text-[#141416]">
                    {headerSettings.titleOffsetY > 0
                      ? `+${headerSettings.titleOffsetY}`
                      : headerSettings.titleOffsetY}{' '}
                    mm
                  </span>
                </div>
                <input
                  type="range"
                  min={-25}
                  max={25}
                  step={0.5}
                  value={headerSettings.titleOffsetY}
                  onChange={(e) => onChangeHeader({ titleOffsetY: Number(e.target.value) })}
                  className="w-full accent-[#141416] cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#EEEAE1]">
            <div>
              <div className="flex items-center justify-between text-[11px] font-medium text-[#57534E]">
                <span>Size</span>
                <span className="font-mono-tabular text-[#141416] font-semibold">
                  {headerSettings.titleFontSizePt} pt
                </span>
              </div>
              <input
                type="range"
                min={14}
                max={44}
                step={1}
                value={headerSettings.titleFontSizePt}
                onChange={(e) => onChangeHeader({ titleFontSizePt: Number(e.target.value) })}
                className="mt-1 w-full accent-[#141416] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-medium text-[#57534E]">
                <span>Tracking</span>
                <span className="font-mono-tabular text-[#141416] font-semibold">
                  {headerSettings.titleLetterSpacingEm.toFixed(2)}em
                </span>
              </div>
              <input
                type="range"
                min={-0.04}
                max={0.35}
                step={0.01}
                value={headerSettings.titleLetterSpacingEm}
                onChange={(e) =>
                  onChangeHeader({ titleLetterSpacingEm: Number(e.target.value) })
                }
                className="mt-1 w-full accent-[#141416] cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#EEEAE1]">
            <FontPreviewSelect
              label="Title Font (50 Fonts)"
              value={headerSettings.titleFont}
              onChange={(fontName) => onChangeHeader({ titleFont: fontName })}
              sampleText={headerSettings.customTitle || 'TOP 100 MOVIES WATCHLIST'}
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#57534E]">Title Font Color</span>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  aria-label="Title Font Color"
                  value={effectiveTheme.titleColor.toUpperCase()}
                  onChange={(e) => onChangeColor('titleColor', e.target.value.toUpperCase())}
                  className="w-6 h-5 p-0 border border-[#D4CEC2] rounded cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  aria-label="Title Font Color hex"
                  value={effectiveTheme.titleColor.toUpperCase()}
                  onChange={(e) => {
                    const hex = normalizeHexInput(e.target.value);
                    if (hex) onChangeColor('titleColor', hex);
                  }}
                  className="w-[66px] px-1.5 py-0.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] font-mono-tabular text-[10px] text-[#141416]"
                />
                <button
                  type="button"
                  onClick={() => onToggleEyedropper('titleColor')}
                  title="Eyedropper for Title Color"
                  aria-label="Title Color eyedropper"
                  className={`p-1 rounded border cursor-pointer transition-colors ${
                    activeEyedropperKey === 'titleColor'
                      ? 'bg-[#141416] text-white border-[#141416]'
                      : 'bg-[#FAF8F4] text-[#57534E] border-[#DDD7CC] hover:text-[#141416]'
                  }`}
                >
                  <Pipette size={11} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BRAND & FOOTER SECTION */}
      {showBrand && (
        <div
          className={
            embedded
              ? 'space-y-3 text-xs'
              : 'p-4 border border-[#E2DDD3] bg-white rounded-lg space-y-3 text-xs'
          }
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#141416]">
              Bottom Brand (musicposter.shop)
            </h3>
            <button
              type="button"
              onClick={() =>
                onChangeHeader({
                  brandFooterVisible: true,
                  brandFooterText: 'musicposter.shop',
                  brandFooterFont: 'Plus Jakarta Sans',
                  brandFooterSizePt: 9,
                  brandFooterWeight: '600',
                  brandFooterItalic: false,
                  brandFooterUppercase: false,
                  brandFooterTrackingEm: 0.14,
                  brandFooterColor: '',
                  brandFooterOpacity: 0.85,
                  brandFooterAlign: 'center',
                  brandFooterOffsetX: 0,
                  brandFooterOffsetY: 0,
                })
              }
              className="text-[11px] text-[#636059] hover:text-[#141416] inline-flex items-center gap-1 cursor-pointer"
              title="Reset bottom brand settings"
            >
              <RotateCcw size={11} />
              Reset
            </button>
          </div>

          <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
            <span className="text-[11px] font-medium text-[#141416]">
              Show at Bottom Center Always
            </span>
            <input
              type="checkbox"
              checked={headerSettings.brandFooterVisible !== false}
              onChange={(e) => onChangeHeader({ brandFooterVisible: e.target.checked })}
              className="w-4 h-4 accent-[#141416] cursor-pointer rounded"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-medium text-[#57534E]">Brand Text</span>
            <input
              type="text"
              value={headerSettings.brandFooterText}
              onChange={(e) => onChangeHeader({ brandFooterText: e.target.value })}
              placeholder="musicposter.shop"
              className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded-md bg-[#FAF8F4] text-[#141416] text-xs font-medium"
            />
          </label>

          <FontPreviewSelect
            label="Brand Font (50 Fonts)"
            value={headerSettings.brandFooterFont}
            onChange={(fontName) => onChangeHeader({ brandFooterFont: fontName })}
            sampleText={headerSettings.brandFooterText || 'musicposter.shop'}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex justify-between text-[10px] text-[#57534E]">
                <span>Size</span>
                <span className="font-mono-tabular font-semibold text-[#141416]">
                  {headerSettings.brandFooterSizePt} pt
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={24}
                step={0.5}
                value={headerSettings.brandFooterSizePt}
                onChange={(e) => onChangeHeader({ brandFooterSizePt: Number(e.target.value) })}
                className="w-full accent-[#141416] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] text-[#57534E]">
                <span>Letter Spacing</span>
                <span className="font-mono-tabular font-semibold text-[#141416]">
                  {headerSettings.brandFooterTrackingEm.toFixed(2)}em
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.5}
                step={0.02}
                value={headerSettings.brandFooterTrackingEm}
                onChange={(e) =>
                  onChangeHeader({ brandFooterTrackingEm: Number(e.target.value) })
                }
                className="w-full accent-[#141416] cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex justify-between text-[10px] text-[#57534E]">
                <span>Opacity</span>
                <span className="font-mono-tabular font-semibold text-[#141416]">
                  {Math.round(headerSettings.brandFooterOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={headerSettings.brandFooterOpacity}
                onChange={(e) => onChangeHeader({ brandFooterOpacity: Number(e.target.value) })}
                className="w-full accent-[#141416] cursor-pointer"
              />
            </div>

            <div>
              <span className="text-[10px] text-[#57534E] block mb-1">Alignment</span>
              <div className="grid grid-cols-3 gap-1 p-0.5 bg-[#EAE5DB] rounded">
                {(
                  [
                    { id: 'left', icon: AlignLeft, label: 'Brand align left' },
                    { id: 'center', icon: AlignCenter, label: 'Brand align center' },
                    { id: 'right', icon: AlignRight, label: 'Brand align right' },
                  ] as const
                ).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    onClick={() => onChangeHeader({ brandFooterAlign: id })}
                    className={`py-1 flex items-center justify-center rounded cursor-pointer ${
                      headerSettings.brandFooterAlign === id
                        ? 'bg-white text-[#141416] shadow-xs'
                        : 'text-[#57534E]'
                    }`}
                  >
                    <Icon size={12} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1">
            {(
              [
                { id: '400', label: 'Reg' },
                { id: '600', label: 'Semi' },
                { id: '700', label: 'Bold' },
              ] as const
            ).map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => onChangeHeader({ brandFooterWeight: w.id })}
                className={`py-1 rounded border text-[10px] font-medium cursor-pointer ${
                  headerSettings.brandFooterWeight === w.id
                    ? 'bg-[#141416] text-white border-[#141416]'
                    : 'bg-[#FAF8F4] text-[#57534E] border-[#DDD7CC]'
                }`}
              >
                {w.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                onChangeHeader({ brandFooterItalic: !headerSettings.brandFooterItalic })
              }
              className={`py-1 rounded border text-[10px] italic font-medium cursor-pointer ${
                headerSettings.brandFooterItalic
                  ? 'bg-[#141416] text-white border-[#141416]'
                  : 'bg-[#FAF8F4] text-[#57534E] border-[#DDD7CC]'
              }`}
            >
              Italic
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeHeader({ brandFooterUppercase: !headerSettings.brandFooterUppercase })
              }
              className={`py-1 rounded border text-[10px] font-medium cursor-pointer ${
                headerSettings.brandFooterUppercase
                  ? 'bg-[#141416] text-white border-[#141416]'
                  : 'bg-[#FAF8F4] text-[#57534E] border-[#DDD7CC]'
              }`}
            >
              ABC
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EEEAE1]">
            <span className="text-[11px] text-[#57534E]">Brand Color</span>
            <div className="flex items-center gap-1">
              <input
                type="color"
                aria-label="Bottom brand color"
                value={resolvedBrandHex}
                onChange={(e) =>
                  onChangeHeader({ brandFooterColor: e.target.value.toUpperCase() })
                }
                className="w-6 h-5 p-0 border border-[#D4CEC2] rounded cursor-pointer bg-transparent"
              />
              <input
                type="text"
                aria-label="Bottom brand hex"
                value={resolvedBrandHex}
                onChange={(e) => {
                  const hex = normalizeHexInput(e.target.value);
                  if (hex) onChangeHeader({ brandFooterColor: hex });
                }}
                className="w-[64px] px-1.5 py-0.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] font-mono-tabular text-[10px] text-[#141416]"
              />
              <button
                type="button"
                onClick={() => onToggleEyedropper('brandFooterColor')}
                title="Eyedropper for musicposter.shop"
                aria-label="Bottom brand eyedropper"
                className={`p-1 rounded border cursor-pointer transition-colors ${
                  activeEyedropperKey === 'brandFooterColor'
                    ? 'bg-[#141416] text-white border-[#141416]'
                    : 'bg-[#FAF8F4] text-[#57534E] border-[#DDD7CC] hover:text-[#141416]'
                }`}
              >
                <Pipette size={11} />
              </button>
              {headerSettings.brandFooterColor && (
                <button
                  type="button"
                  onClick={() => onChangeHeader({ brandFooterColor: '' })}
                  className="px-1.5 py-0.5 text-[10px] border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#57534E] hover:text-[#141416] cursor-pointer"
                  title="Match active theme automatically"
                >
                  Auto
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex justify-between text-[10px] text-[#57534E]">
                <span>Brand X</span>
                <span className="font-mono-tabular font-semibold text-[#141416]">
                  {headerSettings.brandFooterOffsetX}%
                </span>
              </div>
              <input
                type="range"
                min={-40}
                max={40}
                step={1}
                value={headerSettings.brandFooterOffsetX}
                onChange={(e) => onChangeHeader({ brandFooterOffsetX: Number(e.target.value) })}
                className="w-full accent-[#141416] cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-[#57534E]">
                <span>Brand Y</span>
                <span className="font-mono-tabular font-semibold text-[#141416]">
                  {headerSettings.brandFooterOffsetY} mm
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={15}
                step={0.5}
                value={headerSettings.brandFooterOffsetY}
                onChange={(e) => onChangeHeader({ brandFooterOffsetY: Number(e.target.value) })}
                className="w-full accent-[#141416] cursor-pointer"
              />
            </div>
          </div>

          <label className="pt-2.5 border-t border-[#EEEAE1] flex items-center justify-between gap-2 cursor-pointer select-none">
            <span className="text-[11px] font-medium text-[#141416]">
              Show Optional &ldquo;Watched&rdquo; Counter
            </span>
            <input
              type="checkbox"
              checked={headerSettings.showWatchedFooter === true}
              onChange={(e) => onChangeHeader({ showWatchedFooter: e.target.checked })}
              className="w-4 h-4 accent-[#141416] cursor-pointer rounded"
            />
          </label>
        </div>
      )}

      {/* THEME & COLORS SECTION */}
      {showTheme && (
        <div
          className={
            embedded
              ? 'space-y-4 text-xs'
              : 'space-y-4'
          }
        >
          <div
            className={
              embedded
                ? 'space-y-2.5'
                : 'p-4 border border-[#E2DDD3] bg-white rounded-lg space-y-3 text-xs'
            }
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#141416]">10 Ready Themes</h3>
              <button
                type="button"
                onClick={onResetThemeColors}
                className="text-[11px] text-[#636059] hover:text-[#141416] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={11} />
                Default
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {POSTER_THEME_PRESETS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectThemePreset(preset)}
                    className={`px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#141416] bg-[#FAF6EA] ring-1 ring-[#141416]'
                        : 'border-[#E6E0D4] bg-[#FAF8F4] hover:border-[#C99A2E]'
                    }`}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      {[
                        preset.theme.bg,
                        preset.theme.border,
                        preset.theme.textPrimary,
                        preset.theme.starFill,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          className="w-3 h-3 rounded-[2px] border border-black/15 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="text-[11px] font-medium text-[#141416] truncate">
                      {preset.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={
              embedded
                ? 'pt-3 border-t border-[#EEEAE1] space-y-2.5'
                : 'p-4 border border-[#E2DDD3] bg-white rounded-lg space-y-3 text-xs'
            }
          >
            <FontPreviewSelect
              label="Movie Labels Font (50 Fonts)"
              value={headerSettings.bodyFont}
              onChange={(fontName) => onChangeHeader({ bodyFont: fontName })}
              sampleText="The Shawshank Redemption (1994)"
            />
          </div>

          <div
            className={
              embedded
                ? 'pt-3 border-t border-[#EEEAE1] space-y-2.5'
                : 'p-4 border border-[#E2DDD3] bg-white rounded-lg space-y-3 text-xs'
            }
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#141416]">
                Background Color &amp; Eyedropper
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  aria-label="Background color picker"
                  value={effectiveTheme.bg}
                  onChange={(e) => onChangeColor('bg', e.target.value.toUpperCase())}
                  className="w-6 h-5 p-0 border border-[#D4CEC2] rounded cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  aria-label="Background hex color"
                  value={effectiveTheme.bg.toUpperCase()}
                  onChange={(e) => {
                    const hex = normalizeHexInput(e.target.value);
                    if (hex) onChangeColor('bg', hex);
                  }}
                  className="w-[66px] px-1.5 py-0.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] font-mono-tabular text-[10px] text-[#141416]"
                />
                <button
                  type="button"
                  onClick={() => onToggleEyedropper('bg')}
                  title="Eyedropper: Pick background color from poster artwork"
                  aria-label="Background eyedropper"
                  className={`p-1 rounded border cursor-pointer transition-colors ${
                    activeEyedropperKey === 'bg'
                      ? 'bg-[#141416] text-white border-[#141416]'
                      : 'bg-[#FAF8F4] text-[#141416] border-[#DDD7CC] hover:bg-[#EFE9DB]'
                  }`}
                >
                  <Pipette size={12} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-9 gap-1">
              {PALETTE_SWATCHES.map((hex) => {
                const selected = effectiveTheme.bg.toUpperCase() === hex.toUpperCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onChangeColor('bg', hex)}
                    title={hex}
                    aria-label={`Set background ${hex}`}
                    className={`h-5 rounded-[3px] border cursor-pointer transition-transform hover:scale-110 ${
                      selected ? 'ring-2 ring-[#B8860B] border-white' : 'border-black/15'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAllColors((s) => !s)}
              className="w-full py-1.5 px-2.5 rounded-md border border-[#DDD7CC] bg-[#FAF8F4] text-[11px] font-medium text-[#141416] hover:bg-[#F1ECE2] flex items-center justify-between cursor-pointer"
            >
              <span>All Element Colors (Text, Stars, Borders)</span>
              {showAllColors ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            {showAllColors && (
              <div className="space-y-2 pt-1">
                {COLOR_FIELDS.map(({ key, label }) => {
                  const val = effectiveTheme[key].toUpperCase();
                  const isDropperActive = activeEyedropperKey === key;
                  return (
                    <div key={key} className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#57534E] truncate">{label}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <input
                          type="color"
                          aria-label={label}
                          value={val}
                          onChange={(e) => onChangeColor(key, e.target.value.toUpperCase())}
                          className="w-6 h-5 p-0 border border-[#D4CEC2] rounded cursor-pointer bg-transparent"
                        />
                        <input
                          type="text"
                          aria-label={`${label} hex`}
                          value={val}
                          onChange={(e) => {
                            const hex = normalizeHexInput(e.target.value);
                            if (hex) onChangeColor(key, hex);
                          }}
                          className="w-[64px] px-1.5 py-0.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] font-mono-tabular text-[10px] text-[#141416]"
                        />
                        <button
                          type="button"
                          onClick={() => onToggleEyedropper(key)}
                          title={`Eyedropper for ${label}`}
                          aria-label={`${label} eyedropper`}
                          className={`p-1 rounded border cursor-pointer transition-colors ${
                            isDropperActive
                              ? 'bg-[#141416] text-white border-[#141416]'
                              : 'bg-[#FAF8F4] text-[#57534E] border-[#DDD7CC] hover:text-[#141416]'
                          }`}
                        >
                          <Pipette size={11} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
