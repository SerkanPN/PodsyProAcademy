import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AVAILABLE_FONTS, FontOption } from '../../constants/calendarPresets';
import { ChevronDown, Search, Check } from 'lucide-react';

interface FontPickerProps {
  value: string;
  onChange: (fontValue: string) => void;
  disabled?: boolean;
  label?: string;
}

const CATEGORIES: Array<{ id: 'All' | FontOption['category']; label: string }> = [
  { id: 'All', label: 'All (60)' },
  { id: 'Signature', label: 'Signature' },
  { id: 'Vogue', label: 'Vogue' },
  { id: 'Retro', label: 'Retro' },
  { id: 'Handdrawn', label: 'Handdrawn' },
  { id: 'Sans-Serif', label: 'Modern' },
];

export const FontPicker: React.FC<FontPickerProps> = ({
  value,
  onChange,
  disabled = false,
  label,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | FontOption['category']>('All');
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedFont = useMemo(
    () => AVAILABLE_FONTS.find((f) => f.value === value) || AVAILABLE_FONTS[0],
    [value]
  );

  const filteredFonts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AVAILABLE_FONTS.filter((f) => {
      if (category !== 'All' && f.category !== category) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.tag.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      {label && (
        <label className="block text-[11px] font-medium text-neutral-400 mb-1">
          {label}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 bg-neutral-900 hover:bg-neutral-850 border border-neutral-700 hover:border-amber-500/50 text-neutral-100 rounded-xl px-3 py-2 text-left transition-all disabled:opacity-50"
      >
        <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
          <span
            className="text-[15px] leading-tight truncate text-neutral-100"
            style={{ fontFamily: selectedFont.value }}
          >
            {selectedFont.name}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-amber-300 shrink-0">
            {selectedFont.category}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${
            open ? 'rotate-180 text-amber-300' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-neutral-950 border border-neutral-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-80">
          {/* Search & Category Tabs */}
          <div className="p-2 border-b border-neutral-800 space-y-2 bg-neutral-900/90 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search signature, Vogue, retro, handdrawn..."
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-neutral-100 outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors ${
                    category === c.id
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font Options Rendered in Their Actual Typeface */}
          <div className="overflow-y-auto p-1.5 space-y-1">
            {filteredFonts.length === 0 ? (
              <div className="py-6 text-center text-xs text-neutral-500">
                No matching fonts found.
              </div>
            ) : (
              filteredFonts.map((f) => {
                const isSelected = f.value === value;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onChange(f.value);
                      setOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors border ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500/60'
                        : 'bg-transparent border-transparent hover:bg-neutral-900 hover:border-neutral-800'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-[17px] leading-snug text-neutral-100 truncate"
                        style={{ fontFamily: f.value }}
                      >
                        {f.name}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 mt-0.5">
                        <span className="text-amber-400/80">{f.category}</span>
                        <span>·</span>
                        <span>{f.tag}</span>
                        <span>·</span>
                        <span
                          className="text-neutral-300 text-xs"
                          style={{ fontFamily: f.value }}
                        >
                          2027 Aa Bb
                        </span>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
