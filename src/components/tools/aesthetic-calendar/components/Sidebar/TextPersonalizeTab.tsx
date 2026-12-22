import React, { useState } from 'react';
import { PosterConfig, SpecialDate } from '../../types/calendar';
import { AlignLeft, Heart, Plus, Trash2, CalendarHeart } from 'lucide-react';
import { getMonthName } from '../../utils/calendarEngine';

interface TextPersonalizeTabProps {
  config: PosterConfig;
  onChangeConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
}

export const TextPersonalizeTab: React.FC<TextPersonalizeTabProps> = ({
  config,
  onChangeConfig,
}) => {
  const [newMonth, setNewMonth] = useState(0);
  const [newDay, setNewDay] = useState(1);
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<'heart' | 'star' | 'dot'>('heart');

  const handleAddSpecialDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;

    const newDateItem: SpecialDate = {
      id: String(Date.now()),
      month: newMonth,
      day: newDay,
      label: newLabel.trim(),
      type: newType,
    };

    onChangeConfig((prev) => ({
      ...prev,
      specialDates: [...prev.specialDates, newDateItem],
    }));

    setNewLabel('');
  };

  const handleRemoveSpecialDate = (id: string) => {
    onChangeConfig((prev) => ({
      ...prev,
      specialDates: prev.specialDates.filter((sd) => sd.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* SECTION 1: TITLES & TEXT */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5 mb-1.5">
          <AlignLeft className="w-3.5 h-3.5 text-amber-400" />
          <span>Poster Headings & Quotes</span>
        </label>
        <p className="text-xs text-neutral-400 mb-3">
          Personalize your wall art with a custom title, family name, or favorite quote.
        </p>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1">
              Main Poster Title
            </label>
            <input
              type="text"
              value={config.mainTitle}
              placeholder="e.g. OUR 2027 MEMORIES or THE SMITH FAMILY"
              onChange={(e) =>
                onChangeConfig((prev) => ({ ...prev, mainTitle: e.target.value }))
              }
              className="w-full bg-neutral-800/90 border border-neutral-700 text-neutral-200 text-xs rounded-xl p-2.5 outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1">
              Subtitle / Names / Location
            </label>
            <input
              type="text"
              value={config.subtitle}
              placeholder="e.g. Moments to cherish · Everyday magic"
              onChange={(e) =>
                onChangeConfig((prev) => ({ ...prev, subtitle: e.target.value }))
              }
              className="w-full bg-neutral-800/90 border border-neutral-700 text-neutral-200 text-xs rounded-xl p-2.5 outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1">
              Footer Note / Inspirational Quote
            </label>
            <input
              type="text"
              value={config.footerQuote}
              placeholder="e.g. Design your days with intention and joy"
              onChange={(e) =>
                onChangeConfig((prev) => ({ ...prev, footerQuote: e.target.value }))
              }
              className="w-full bg-neutral-800/90 border border-neutral-700 text-neutral-200 text-xs rounded-xl p-2.5 outline-none focus:border-amber-500"
            />
          </div>

          {/* Year Badge Toggle & Style */}
          <div className="p-2.5 bg-neutral-950/70 border border-neutral-800 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-neutral-200">2027 Year Badge</div>
                <div className="text-[10px] text-neutral-400">Display or hide ✦ 2027 ✦ emblem above title</div>
              </div>
              <button
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, showYearBadge: !prev.showYearBadge }))
                }
                className={`w-9 h-5 rounded-full transition-colors relative ${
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
              <div className="grid grid-cols-3 gap-1.5">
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
                      className={`py-1 px-2 text-[10px] font-semibold rounded-lg border transition-all ${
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

          {/* Letter Spacing */}
          <div>
            <label className="block text-xs font-medium text-neutral-400 mb-1">
              Letter Spacing (Tracking)
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'tight', label: 'Tight' },
                { id: 'normal', label: 'Normal' },
                { id: 'wide', label: 'Wide' },
                { id: 'widest', label: 'Luxury' },
              ].map((sp) => (
                <button
                  key={sp.id}
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      letterSpacing: sp.id as PosterConfig['letterSpacing'],
                    }))
                  }
                  className={`py-1.5 text-xs rounded-lg border transition-all ${
                    config.letterSpacing === sp.id
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/50'
                      : 'bg-neutral-800/60 text-neutral-400 border-neutral-700/80 hover:bg-neutral-800'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: SPECIAL DATES & ANNIVERSARIES */}
      <div className="pt-4 border-t border-neutral-800">
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5 mb-1.5">
          <CalendarHeart className="w-3.5 h-3.5 text-amber-400" />
          <span>Mark Special Dates & Anniversaries</span>
        </label>
        <p className="text-xs text-neutral-400 mb-3">
          Highlight birthdays, anniversaries, and milestones with custom hearts or stars on the calendar.
        </p>

        {/* Existing Special Dates List */}
        <div className="space-y-2 mb-3 max-h-48 overflow-y-auto">
          {config.specialDates.map((sd) => {
            const mName = getMonthName(2027, sd.month, config.locale || 'en-US', 'short');
            return (
              <div
                key={sd.id}
                className="flex items-center justify-between p-2 bg-neutral-950/70 border border-neutral-800 rounded-xl text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-500/10 text-amber-300 flex items-center justify-center font-bold text-[11px]">
                    {sd.type === 'heart' ? '♥' : sd.type === 'star' ? '★' : '•'}
                  </span>
                  <div>
                    <span className="font-semibold text-neutral-200">
                      {mName} {sd.day}:{' '}
                    </span>
                    <span className="text-neutral-400">{sd.label}</span>
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveSpecialDate(sd.id)}
                  className="text-neutral-500 hover:text-red-400 transition-colors p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Add New Special Date Form */}
        <form
          onSubmit={handleAddSpecialDate}
          className="p-3 bg-neutral-950/70 border border-neutral-800 rounded-xl space-y-2"
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-neutral-400 mb-1">Month</label>
              <select
                value={newMonth}
                onChange={(e) => setNewMonth(parseInt(e.target.value))}
                className="w-full bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs rounded-lg p-2 outline-none"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i}>
                    {getMonthName(2027, i, config.locale || 'en-US', 'long')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-neutral-400 mb-1">Day</label>
              <input
                type="number"
                min={1}
                max={31}
                value={newDay}
                onChange={(e) => setNewDay(parseInt(e.target.value) || 1)}
                className="w-full bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs rounded-lg p-2 outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-[11px] text-neutral-400 mb-1">Label</label>
              <input
                type="text"
                placeholder="e.g. Emma's Birthday"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="w-full bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-400 mb-1">Icon</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as any)}
                className="w-full bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs rounded-lg p-2 outline-none"
              >
                <option value="heart">♥ Heart</option>
                <option value="star">★ Star</option>
                <option value="dot">• Dot</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-amber-300 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 mt-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Special Date</span>
          </button>
        </form>
      </div>
    </div>
  );
};
