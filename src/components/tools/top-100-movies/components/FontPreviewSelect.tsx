import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { POSTER_FONTS, getFontOption } from '../data/fonts';
import { PosterFontCategory } from '../types/studio';

interface FontPreviewSelectProps {
  label: string;
  value: string;
  onChange: (fontName: string) => void;
  sampleText?: string;
}

const CATEGORIES: { id: 'all' | PosterFontCategory; label: string }[] = [
  { id: 'all', label: 'All (50)' },
  { id: 'serif', label: 'Serif' },
  { id: 'sans', label: 'Sans' },
  { id: 'display', label: 'Display' },
  { id: 'mono', label: 'Mono' },
];

export const FontPreviewSelect: React.FC<FontPreviewSelectProps> = ({
  label,
  value,
  onChange,
  sampleText = 'Cinema 1994',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | PosterFontCategory>('all');
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = getFontOption(value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POSTER_FONTS.filter((f) => {
      if (category !== 'all' && f.category !== category) return false;
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [query, category]);

  return (
    <div ref={rootRef} className="relative space-y-1">
      <span className="text-[11px] font-medium text-[#57534E] block">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-2.5 py-2 border border-[#DDD7CC] rounded-md bg-[#FAF8F4] hover:bg-[#F3EFE6] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
      >
        <div className="min-w-0 flex-1 flex items-baseline justify-between gap-2">
          <span
            className="text-sm text-[#141416] truncate font-semibold"
            style={{ fontFamily: selected.family }}
          >
            {selected.name}
          </span>
          <span className="text-[10px] uppercase tracking-wider text-[#6E6A62] shrink-0">
            {selected.category}
          </span>
        </div>
        <ChevronDown
          size={14}
          className={`text-[#57534E] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-40 mt-1 bg-white border border-[#D4CEC2] rounded-lg shadow-xl overflow-hidden">
          <div className="p-2 border-b border-[#EEEAE1] space-y-2 bg-[#FAF8F4]">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#78736A]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 50 fonts..."
                autoFocus
                className="w-full pl-7 pr-2.5 py-1.5 text-xs bg-white border border-[#DDD7CC] rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B8860B]"
              />
            </div>

            <div className="grid grid-cols-5 gap-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`py-1 text-[10px] font-medium rounded cursor-pointer whitespace-nowrap transition-colors ${
                    category === cat.id
                      ? 'bg-[#141416] text-white'
                      : 'bg-white text-[#57534E] border border-[#E6E0D4] hover:text-[#141416]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto divide-y divide-[#F3EFE6]">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#6E6A62]">No matching fonts</div>
            ) : (
              filtered.map((font) => {
                const isSelected = font.name === selected.name;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => {
                      onChange(font.name);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#FAF6EA]' : 'hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-[14px] leading-snug text-[#141416] truncate"
                        style={{ fontFamily: font.family }}
                      >
                        {font.name}
                      </div>
                      <div
                        className="text-[11px] text-[#636059] truncate"
                        style={{ fontFamily: font.family }}
                      >
                        {sampleText}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[9px] uppercase tracking-wider text-[#8C6A1B]">
                        {font.category}
                      </span>
                      {isSelected && <Check size={13} className="text-[#8C6A1B]" />}
                    </div>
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
