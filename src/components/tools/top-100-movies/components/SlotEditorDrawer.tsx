import React, { useRef, useState } from 'react';
import { ImagePlus, Search, Trash2, X } from 'lucide-react';
import { getPresetPosterForMovie } from '../data/imdbPresetPosters';
import {
  ImdbSearchResult,
  MovieItem,
  MovieNightPass,
  ProductTemplate,
  UserSlotCustomization,
} from '../types/studio';
import { StarRatingRow } from './StarRatingRow';

interface SlotEditorDrawerProps {
  template: ProductTemplate;
  selectedMovie: MovieItem | null;
  selectedPass: MovieNightPass | null;
  customization: UserSlotCustomization | undefined;
  embedded?: boolean;
  onUpdateSlot: (movieId: string, patch: Partial<UserSlotCustomization>) => void;
  onUpdatePass: (passId: string, patch: Partial<MovieNightPass>) => void;
  onClose: () => void;
}

export const SlotEditorDrawer: React.FC<SlotEditorDrawerProps> = ({
  template,
  selectedMovie,
  selectedPass,
  customization,
  embedded = false,
  onUpdateSlot,
  onUpdatePass,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imdbQuery, setImdbQuery] = useState('');
  const [imdbResults, setImdbResults] = useState<ImdbSearchResult[]>([]);
  const [isSearchingImdb, setIsSearchingImdb] = useState(false);

  if (!selectedMovie && !selectedPass) {
    return (
      <div className={embedded ? 'text-xs text-[#636059]' : 'p-4 border border-[#E2DDD3] bg-[#FAF8F4] rounded-lg'}>
        <h3 className="text-xs font-semibold text-[#141416]">Selected Film</h3>
        <p className="text-xs text-[#636059] mt-1 leading-relaxed">
          Click any poster or star row on the canvas to swap its IMDb art, upload an image, edit text, or rate 1–5 stars.
        </p>
      </div>
    );
  }

  if (selectedPass) {
    return (
      <div className={embedded ? 'space-y-3' : 'p-4 border border-[#E2DDD3] bg-[#FFFFFF] rounded-lg space-y-3'}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#141416] truncate">{selectedPass.passType}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#636059] hover:text-[#141416] rounded cursor-pointer"
            aria-label="Close slot inspector"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-2.5 text-xs">
          <label className="block">
            <span className="text-[#636059] font-medium">Film Title</span>
            <input
              type="text"
              value={selectedPass.film}
              onChange={(e) => onUpdatePass(selectedPass.id, { film: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416]"
            />
          </label>
          <label className="block">
            <span className="text-[#636059] font-medium">Screening Date & Time</span>
            <input
              type="text"
              value={selectedPass.date}
              onChange={(e) => onUpdatePass(selectedPass.id, { date: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416]"
            />
          </label>
          <label className="block">
            <span className="text-[#636059] font-medium">Snacks & Drinks</span>
            <input
              type="text"
              value={selectedPass.snacks}
              onChange={(e) => onUpdatePass(selectedPass.id, { snacks: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416]"
            />
          </label>
          <label className="block">
            <span className="text-[#636059] font-medium">Pass Notes</span>
            <input
              type="text"
              value={selectedPass.notes}
              onChange={(e) => onUpdatePass(selectedPass.id, { notes: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416]"
            />
          </label>
          <div className="pt-1">
            <span className="text-[#636059] font-medium block mb-1.5">Pass Star Rating</span>
            <StarRatingRow
              rating={selectedPass.rating}
              onRate={(r) => onUpdatePass(selectedPass.id, { rating: r })}
              strokeColor="#B8860B"
              fillColor="#B8860B"
              size={18}
            />
          </div>
        </div>
      </div>
    );
  }

  if (!selectedMovie) return null;

  const title = customization?.title ?? selectedMovie.title;
  const year = customization?.year ?? selectedMovie.year;
  const director = customization?.director ?? selectedMovie.director;
  const runtimeMin = customization?.runtimeMin ?? selectedMovie.runtimeMin;
  const quote = customization?.quote ?? selectedMovie.quote;
  const palette = customization?.palette ?? selectedMovie.palette;
  const rating = customization?.rating ?? 0;
  const presetPoster = getPresetPosterForMovie(title, year);
  const previewPosterUrl = customization?.imageDataUrl || presetPoster?.posterUrl || '';

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 450;
        canvas.height = 600;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Sample edge color so full image fits cleanly inside 3:4 without cropping
        let edgeFill = '#121319';
        try {
          const sc = document.createElement('canvas');
          sc.width = 16;
          sc.height = 16;
          const sctx = sc.getContext('2d');
          if (sctx) {
            sctx.drawImage(img, 0, 0, 16, 16);
            const data = sctx.getImageData(0, 0, 16, 16).data;
            let r = 0, g = 0, b = 0, c = 0;
            for (let y = 1; y < 15; y++) {
              for (const x of [0, 15]) {
                const i = (y * 16 + x) * 4;
                if (data[i + 3] > 20) {
                  r += data[i];
                  g += data[i + 1];
                  b += data[i + 2];
                  c++;
                }
              }
            }
            if (c > 0) {
              edgeFill = `rgb(${Math.round(r / c)}, ${Math.round(g / c)}, ${Math.round(b / c)})`;
            }
          }
        } catch {
          // Keep default dark backdrop
        }

        ctx.fillStyle = edgeFill;
        ctx.fillRect(0, 0, 450, 600);
        const scale = Math.min(450 / Math.max(1, img.width), 600 / Math.max(1, img.height));
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (450 - dw) / 2, (600 - dh) / 2, dw, dh);

        const compressedUrl = canvas.toDataURL('image/jpeg', 0.9);
        onUpdateSlot(selectedMovie.id, {
          imageDataUrl: compressedUrl,
          posterSource: 'upload',
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSearchImdb = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = imdbQuery.trim() || title;
    if (!q) return;
    setIsSearchingImdb(true);
    try {
      const apiBase =
        typeof window !== 'undefined' && window.location.protocol === 'file:'
          ? 'https://ais-pre-njtwl5d532bicuh3ksubbd-410756176573.asia-southeast1.run.app'
          : '';
      const res = await fetch(`${apiBase}/api/tools/imdb/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = (await res.json()) as { results?: ImdbSearchResult[] };
        setImdbResults(
          (data.results || []).slice(0, 5).map((hit) => ({
            ...hit,
            proxiedPosterUrl: hit.proxiedPosterUrl.startsWith('/')
              ? `${apiBase}${hit.proxiedPosterUrl}`
              : hit.proxiedPosterUrl,
          }))
        );
      }
    } catch {
      // Ignore offline lookup failure gracefully
    } finally {
      setIsSearchingImdb(false);
    }
  };

  const handleApplyImdbHit = (hit: ImdbSearchResult) => {
    const isFile = typeof window !== 'undefined' && window.location.protocol === 'file:';
    onUpdateSlot(selectedMovie.id, {
      title: hit.title,
      year: hit.year || year,
      imdbId: hit.imdbId,
      imageDataUrl: isFile ? hit.posterUrl : hit.proxiedPosterUrl,
      posterSource: 'imdb',
    });
    setImdbResults([]);
  };

  return (
    <div className={embedded ? 'space-y-3' : 'p-4 border border-[#E2DDD3] bg-[#FFFFFF] rounded-lg space-y-3'}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-mono-tabular text-[11px] text-[#636059]">
            Slot #{String(selectedMovie.index).padStart(2, '0')} · Strict 3:4
            {customization?.imdbId ? ` · ${customization.imdbId}` : ''}
          </div>
          <h3 className="text-sm font-semibold text-[#141416] truncate">{title}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-[#636059] hover:text-[#141416] rounded cursor-pointer"
          aria-label="Close slot inspector"
        >
          <X size={15} />
        </button>
      </div>

      {/* Live IMDb Lookup for Slot */}
      {template.id !== 'review-log-a4' && (
        <div className="pt-1 border-t border-[#EEEAE1] space-y-2">
          <span className="text-xs font-medium text-[#636059] block">Search & Place from IMDb</span>
          <form onSubmit={handleSearchImdb} className="flex gap-1.5">
            <input
              type="text"
              value={imdbQuery}
              onChange={(e) => setImdbQuery(e.target.value)}
              placeholder={`Search IMDb (e.g. ${title})`}
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416]"
            />
            <button
              type="submit"
              disabled={isSearchingImdb}
              className="px-2.5 py-1.5 text-xs font-medium bg-[#141416] text-white rounded hover:bg-[#2C2C30] cursor-pointer shrink-0 disabled:opacity-60"
              aria-label="Search IMDb"
            >
              <Search size={13} />
            </button>
          </form>

          {imdbResults.length > 0 && (
            <div className="border border-[#E2DDD3] rounded-md divide-y divide-[#EEEAE1] max-h-44 overflow-y-auto bg-[#FAF8F4]">
              {imdbResults.map((hit) => (
                <button
                  key={hit.imdbId}
                  type="button"
                  onClick={() => handleApplyImdbHit(hit)}
                  className="w-full text-left p-2 flex items-center gap-2.5 hover:bg-white transition-colors cursor-pointer"
                >
                  <img
                    src={hit.proxiedPosterUrl}
                    alt={hit.title}
                    className="w-7 aspect-[3/4] object-cover border border-[#DDD7CC] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#141416] truncate">{hit.title}</div>
                    <div className="font-mono-tabular text-[10px] text-[#636059]">
                      {hit.year || '—'} · {hit.imdbId}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3:4 Artwork Upload */}
      {template.id !== 'review-log-a4' && (
        <div className="flex items-center gap-3 pt-2 border-t border-[#EEEAE1]">
          <div className="w-16 aspect-[3/4] border border-[#DDD7CC] bg-[#FAF8F4] overflow-hidden flex items-center justify-center shrink-0">
            {previewPosterUrl ? (
              <img
                src={previewPosterUrl}
                alt={title}
                crossOrigin={previewPosterUrl.startsWith('http') ? 'anonymous' : undefined}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="font-mono-tabular text-[10px] text-[#8E897F]">3:4</span>
            )}
          </div>
          <div className="flex flex-col gap-1.5 flex-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#141416] text-white rounded hover:bg-[#2C2C30] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ImagePlus size={13} />
              Upload 3:4 Poster
            </button>
            {customization?.imageDataUrl && (
              <button
                type="button"
                onClick={() =>
                  onUpdateSlot(selectedMovie.id, { imageDataUrl: undefined, posterSource: undefined })
                }
                className="inline-flex items-center justify-center gap-1 px-3 py-1 text-xs font-medium text-[#991B1B] border border-[#E2DDD3] rounded hover:bg-[#FAF8F4] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 size={12} />
                Clear Image
              </button>
            )}
          </div>
        </div>
      )}

      {/* Star Rating */}
      <div className="pt-1 border-t border-[#EEEAE1]">
        <span className="text-xs font-medium text-[#636059] block mb-1.5">
          Interactive 5-Star Rating ({rating}/5)
        </span>
        <StarRatingRow
          rating={rating}
          onRate={(r) => onUpdateSlot(selectedMovie.id, { rating: r })}
          strokeColor="#B8860B"
          fillColor="#B8860B"
          size={19}
        />
      </div>

      {/* Metadata Fields */}
      <div className="space-y-2 text-xs pt-1 border-t border-[#EEEAE1]">
        <label className="block">
          <span className="text-[#636059] font-medium">Film Title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => onUpdateSlot(selectedMovie.id, { title: e.target.value })}
            className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416]"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[#636059] font-medium">Year</span>
            <input
              type="text"
              value={year}
              onChange={(e) => onUpdateSlot(selectedMovie.id, { year: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416] font-mono-tabular"
            />
          </label>
          <label className="block">
            <span className="text-[#636059] font-medium">Runtime (min)</span>
            <input
              type="number"
              value={runtimeMin}
              onChange={(e) =>
                onUpdateSlot(selectedMovie.id, { runtimeMin: Number(e.target.value) || 0 })
              }
              className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416] font-mono-tabular"
            />
          </label>
        </div>
        <label className="block">
          <span className="text-[#636059] font-medium">Director</span>
          <input
            type="text"
            value={director}
            onChange={(e) => onUpdateSlot(selectedMovie.id, { director: e.target.value })}
            className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416]"
          />
        </label>
        <label className="block">
          <span className="text-[#636059] font-medium">Quote / Screening Note</span>
          <input
            type="text"
            value={quote}
            onChange={(e) => onUpdateSlot(selectedMovie.id, { quote: e.target.value })}
            className="mt-1 w-full px-2.5 py-1.5 border border-[#DDD7CC] rounded bg-[#FAF8F4] text-[#141416]"
          />
        </label>

        {template.id === 'top4-pantone' && (
          <div className="pt-1">
            <span className="text-[#636059] font-medium block mb-1">Signature HEX Palette</span>
            <div className="grid grid-cols-3 gap-2">
              {palette.map((hex, i) => (
                <div
                  key={i}
                  className="flex items-center gap-1 border border-[#DDD7CC] rounded px-1.5 py-1 bg-[#FAF8F4]"
                >
                  <input
                    type="color"
                    value={hex}
                    onChange={(e) => {
                      const next: [string, string, string] = [...palette] as [
                        string,
                        string,
                        string,
                      ];
                      next[i] = e.target.value;
                      onUpdateSlot(selectedMovie.id, { palette: next });
                    }}
                    className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                  />
                  <span className="font-mono-tabular text-[10px] text-[#141416] uppercase">
                    {hex.slice(1)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
