import React from 'react';
import { SUPPORTED_LOCALES } from '../../constants/calendarPresets';
import { PosterConfig } from '../../types/calendar';
import { Calendar as CalendarIcon, Globe, CalendarDays, CheckSquare, Square } from 'lucide-react';
import { LayoutGrid } from 'lucide-react';
import { getArrangementOptions, getMonthName } from '../../utils/calendarEngine';

interface CalendarEngineTabProps {
  config: PosterConfig;
  onChangeConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
}

export const CalendarEngineTab: React.FC<CalendarEngineTabProps> = ({ config, onChangeConfig }) => {
  const allMonthsIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const arrangementOptions = getArrangementOptions(config.selectedMonths.length);

  const handleSetMonthCount = (count: 1 | 2 | 3 | 4 | 6 | 12) => {
    let months: number[] = [];
    if (count === 1) months = [config.activeSingleMonth || 0];
    else if (count === 2) months = [0, 1];
    else if (count === 3) months = [0, 1, 2];
    else if (count === 4) months = [0, 1, 2, 3];
    else if (count === 6) months = [0, 1, 2, 3, 4, 5];
    else months = allMonthsIndices;

    onChangeConfig((prev) => ({
      ...prev,
      monthCountPreset: count,
      selectedMonths: months,
      monthColumns: 'auto',
    }));
  };

  const handleSelectSingleMonth = (mIdx: number) => {
    onChangeConfig((prev) => ({
      ...prev,
      activeSingleMonth: mIdx,
      selectedMonths: [mIdx],
    }));
  };

  const handleToggleMonth = (mIdx: number) => {
    onChangeConfig((prev) => {
      const exists = prev.selectedMonths.includes(mIdx);
      let updated: number[];
      if (exists) {
        if (prev.selectedMonths.length === 1) return prev; // At least one month must remain
        updated = prev.selectedMonths.filter((m) => m !== mIdx);
      } else {
        updated = [...prev.selectedMonths, mIdx].sort((a, b) => a - b);
      }
      return {
        ...prev,
        monthCountPreset: 'custom',
        selectedMonths: updated,
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* SECTION 1: DYNAMIC MONTH COUNT PRESETS */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-1.5">
          <CalendarDays className="w-3.5 h-3.5 text-amber-400" />
          <span>Displayed Months (Adaptive Layout)</span>
        </label>
        <p className="text-xs text-neutral-400 mb-2.5">
          The calendar layout and typography scale automatically based on your selection.
        </p>

        {/* Quick Month Count Selectors */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          {[
            { count: 1 as const, label: '1 Month (Hero)' },
            { count: 2 as const, label: '2 Months' },
            { count: 3 as const, label: '3 Months' },
            { count: 4 as const, label: '4 Months' },
            { count: 6 as const, label: '6 Months' },
            { count: 12 as const, label: '12 Months (Full)' },
          ].map((item) => {
            const isSelected = config.selectedMonths.length === item.count;
            return (
              <button
                key={item.count}
                onClick={() => handleSetMonthCount(item.count)}
                className={`py-2 px-2 text-xs font-semibold rounded-xl border transition-all text-center ${
                  isSelected
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-sm'
                    : 'bg-neutral-800/70 text-neutral-300 border-neutral-700/80 hover:bg-neutral-750'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* If 1 month selected: Choose which month */}
        {config.selectedMonths.length === 1 && (
          <div className="p-3 bg-neutral-950/70 border border-neutral-800 rounded-xl space-y-1.5">
            <label className="block text-xs font-medium text-amber-300">
              Select Displayed Month:
            </label>
            <select
              value={config.selectedMonths[0]}
              onChange={(e) => handleSelectSingleMonth(parseInt(e.target.value))}
              className="w-full bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs rounded-lg p-2 outline-none focus:border-amber-500"
            >
              {allMonthsIndices.map((i) => (
                <option key={i} value={i}>
                  {getMonthName(2027, i, 'en-US', 'long')}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* MONTH ARRANGEMENT (Side-by-Side / Stacked / Grid) */}
        {config.selectedMonths.length > 1 && (
          <div className="p-3 bg-neutral-950/70 border border-amber-500/25 rounded-xl space-y-2 mt-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <LayoutGrid className="w-3.5 h-3.5 text-amber-400" />
              <span>Month Arrangement (Grid Layout)</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {arrangementOptions.map((opt) => {
                const isSelected = config.monthColumns === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    onClick={() =>
                      onChangeConfig((prev) => ({ ...prev, monthColumns: opt.value }))
                    }
                    className={`py-1.5 px-2 text-[11px] font-semibold rounded-lg border transition-all text-center ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                        : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: CALENDAR LANGUAGE, YEAR & FIRST DAY OF WEEK */}
      <div className="pt-4 border-t border-neutral-800 space-y-3">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-1.5">
            <Globe className="w-3.5 h-3.5 text-amber-400" />
            <span>Calendar Language (Months & Days)</span>
          </label>
          <select
            value={config.locale || 'en-US'}
            onChange={(e) => {
              const nextLocale = e.target.value;
              onChangeConfig((prev) => ({
                ...prev,
                locale: nextLocale,
              }));
            }}
            className="w-full bg-neutral-800/90 border border-neutral-700 text-neutral-200 text-xs rounded-xl p-2.5 outline-none focus:border-amber-500 transition-colors"
          >
            {SUPPORTED_LOCALES.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.name}
              </option>
            ))}
          </select>
          <p className="text-[10px] text-neutral-400 mt-1">
            Interface stays in English; calendar month & weekday names use the selected language&apos;s native script.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5 mb-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-amber-400" />
              <span>Calendar Year</span>
            </label>
            <div className="w-full bg-neutral-800/90 border border-neutral-700 text-amber-300 text-xs rounded-xl p-2.5 font-mono font-bold flex items-center justify-between">
              <span>2027</span>
              <span className="text-[10px] uppercase font-sans text-neutral-400">Locked</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5 mb-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-amber-400" />
              <span>Week Starts On</span>
            </label>
            <select
              value={config.weekStart}
              onChange={(e) => {
                const ws = parseInt(e.target.value) as 0 | 1;
                onChangeConfig((prev) => ({
                  ...prev,
                  weekStart: ws,
                }));
              }}
              className="w-full bg-neutral-800/90 border border-neutral-700 text-neutral-200 text-xs rounded-xl p-2.5 outline-none focus:border-amber-500 transition-colors"
            >
              <option value={0}>Sunday (US Standard)</option>
              <option value={1}>Monday (ISO / European)</option>
            </select>
          </div>
        </div>
      </div>

      {/* SECTION 3: CALENDAR DISPLAY TOGGLES */}
      <div className="pt-4 border-t border-neutral-800 space-y-3">
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 block mb-1">
          Calendar Display Options
        </label>

        {/* Calendar Glass / Transparent Background Toggle */}
        <div className="p-2.5 bg-neutral-950/70 border border-neutral-800 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-neutral-200">
                Calendar Glass / Panel Background
              </div>
              <div className="text-[10px] text-neutral-400">
                {config.zoneStyle === 'overlay'
                  ? 'Off — Transparent (no background behind calendar)'
                  : config.zoneStyle === 'solid'
                  ? 'On — Solid panel background'
                  : 'On — Frosted glass blur background'}
              </div>
            </div>
            <button
              onClick={() =>
                onChangeConfig((prev) => ({
                  ...prev,
                  zoneStyle: prev.zoneStyle === 'overlay' ? 'blur' : 'overlay',
                  textShadowEnabled: prev.zoneStyle !== 'overlay' ? true : prev.textShadowEnabled,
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
                { id: 'blur', label: 'Glass Blur' },
                { id: 'solid', label: 'Solid Panel' },
                { id: 'overlay', label: 'Transparent (Off)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    zoneStyle: opt.id,
                    textShadowEnabled: opt.id === 'overlay' ? true : prev.textShadowEnabled,
                  }))
                }
                className={`py-1 px-1.5 text-[10px] font-semibold rounded-lg border transition-all ${
                  config.zoneStyle === opt.id
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                    : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Show/Hide 2027 Year Badge */}
        <div className="p-2.5 bg-neutral-950/70 border border-neutral-800 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-neutral-200">2027 Year Badge (✦ 2027 ✦)</div>
              <div className="text-[10px] text-neutral-400">
                Show or hide automatic 2027 emblem above header
              </div>
            </div>
            <button
              onClick={() =>
                onChangeConfig((prev) => ({ ...prev, showYearBadge: !prev.showYearBadge }))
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
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                        : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    {bs.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Show/Hide Weekdays */}
        <div className="flex items-center justify-between p-2.5 bg-neutral-950/70 border border-neutral-800 rounded-xl">
          <div>
            <div className="text-xs font-medium text-neutral-200">Weekday Names (S, M, T...)</div>
            <div className="text-[10px] text-neutral-400">Display header row above calendar numbers</div>
          </div>
          <button
            onClick={() => onChangeConfig((prev) => ({ ...prev, showWeekdays: !prev.showWeekdays }))}
            className={`w-9 h-5 rounded-full transition-colors relative ${
              config.showWeekdays ? 'bg-amber-500' : 'bg-neutral-700'
            }`}
          >
            <span
              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                config.showWeekdays ? 'left-4.5' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        {/* Text Shadow for Readability */}
        <div className="flex items-center justify-between p-2.5 bg-neutral-950/70 border border-neutral-800 rounded-xl">
          <div>
            <div className="text-xs font-medium text-neutral-200">High-Contrast Text Shadow</div>
            <div className="text-[10px] text-neutral-400">Ensures dates are legible over bright photo areas</div>
          </div>
          <button
            onClick={() =>
              onChangeConfig((prev) => ({ ...prev, textShadowEnabled: !prev.textShadowEnabled }))
            }
            className={`w-9 h-5 rounded-full transition-colors relative ${
              config.textShadowEnabled ? 'bg-amber-500' : 'bg-neutral-700'
            }`}
          >
            <span
              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                config.textShadowEnabled ? 'left-4.5' : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      {/* SECTION 4: SELECT SPECIFIC MONTHS (FOR CUSTOM COMBINATIONS) */}
      <div className="pt-4 border-t border-neutral-800">
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
            Customize Visible Months
          </label>
          <div className="flex gap-2">
            <button
              onClick={() =>
                onChangeConfig((prev) => ({
                  ...prev,
                  monthCountPreset: 12,
                  selectedMonths: allMonthsIndices,
                }))
              }
              className="text-[11px] text-amber-400 hover:text-amber-300"
            >
              Select All
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {allMonthsIndices.map((i) => {
            const isSelected = config.selectedMonths.includes(i);
            const mName = getMonthName(2027, i, 'en-US', 'short');
            return (
              <button
                key={i}
                onClick={() => handleToggleMonth(i)}
                className={`py-1.5 px-1 text-xs rounded-lg border text-center transition-all ${
                  isSelected
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                    : 'bg-neutral-850 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                }`}
              >
                {mName}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
