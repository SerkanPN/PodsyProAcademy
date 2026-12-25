'use client';

import React, { useRef, useState } from 'react';
import { Loader2, Plus, Search, Shuffle, Trash2, Upload, X } from 'lucide-react';
import { FILM_BARCODE_PRESETS } from '@/components/tools/movie-barcode/palettes';
import type { StudioContentState, StudioDocument } from './studio-types';
import {
  decodeAudioWaveform,
  extractDominantColorsFromImage,
  loadImageElement,
  sampleLocalVideoFrames,
  uid,
} from './studio-utils';

interface StudioContentModulesProps {
  doc: StudioDocument;
  onPatchContent: (patch: Partial<StudioContentState>) => void;
  onPatchColors: (patch: Partial<StudioDocument['colors']>) => void;
  onSetDominantColors: (colors: string[]) => void;
}

const inputCls =
  'w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#F1641E] focus:outline-none';
const labelCls = 'mb-1 block text-[10px] font-semibold text-zinc-400';
const btnCls =
  'inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-[#F1641E] hover:text-white disabled:opacity-50';

export function StudioContentModules({
  doc,
  onPatchContent,
  onPatchColors,
  onSetDominantColors,
}: StudioContentModulesProps) {
  const s = doc.toolSlug.toLowerCase();
  const c = doc.content;

  const [imdbQuery, setImdbQuery] = useState('');
  const [imdbResults, setImdbResults] = useState<{ id: string; title: string; year: string; image: string }[]>([]);
  const [imdbLoading, setImdbLoading] = useState(false);

  const [metQuery, setMetQuery] = useState('');
  const [metResults, setMetResults] = useState<Record<string, string>[]>([]);
  const [metLoading, setMetLoading] = useState(false);

  const [itunesQuery, setItunesQuery] = useState('');
  const [itunesResults, setItunesResults] = useState<{ trackName: string; artistName: string; artworkUrl100: string; releaseDate?: string }[]>([]);
  const [itunesLoading, setItunesLoading] = useState(false);

  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const videoAbortRef = useRef<AbortController | null>(null);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleImdbSearch = async () => {
    if (!imdbQuery.trim()) return;
    setImdbLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/tools/imdb/search?q=${encodeURIComponent(imdbQuery.trim())}`);
      if (!res.ok) throw new Error('IMDb search failed');
      const data = await res.json();
      setImdbResults(Array.isArray(data.results) ? data.results.slice(0, 8) : []);
    } catch {
      setStatusMsg('Could not reach IMDb search service.');
    } finally {
      setImdbLoading(false);
    }
  };

  const handleMetSearch = async () => {
    setMetLoading(true);
    setStatusMsg(null);
    try {
      const filters = JSON.stringify({ Title: metQuery.trim() || 'Van Gogh' });
      const res = await fetch(`/api/tools/met?action=search&filters=${encodeURIComponent(filters)}&limit=8`);
      if (!res.ok) throw new Error('MET search failed');
      const data = await res.json();
      setMetResults(Array.isArray(data.results) ? data.results : []);
    } catch {
      setStatusMsg('Could not reach Met Museum archive.');
    } finally {
      setMetLoading(false);
    }
  };

  const handleItunesSearch = async () => {
    if (!itunesQuery.trim()) return;
    setItunesLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(itunesQuery.trim())}&media=music&limit=6`
      );
      if (!res.ok) throw new Error('iTunes lookup failed');
      const data = await res.json();
      setItunesResults(Array.isArray(data.results) ? data.results : []);
    } catch {
      setStatusMsg('Could not reach iTunes lookup.');
    } finally {
      setItunesLoading(false);
    }
  };

  const handleSpotifyUriSync = async () => {
    const raw = c.spotifyUri.trim();
    const match = raw.match(/(track|album|playlist|artist|episode)[:/]([A-Za-z0-9]{10,40})/);
    const uri = match ? `spotify:${match[1]}:${match[2]}` : raw;
    if (!uri.startsWith('spotify:')) {
      setStatusMsg('Enter a valid Spotify link or URI.');
      return;
    }
    const url = `/api/tools/spotify-code?uri=${encodeURIComponent(uri)}`;
    onPatchContent({ spotifyUri: uri, spotifyCodeSvgUrl: url });
    setStatusMsg('Spotify scannable code synced.');
  };

  const handleVideoUpload = async (file: File, mode: 'colors' | 'frames') => {
    videoAbortRef.current?.abort();
    const ac = new AbortController();
    videoAbortRef.current = ac;
    setVideoProgress(0);
    setStatusMsg(null);
    try {
      const res = await sampleLocalVideoFrames(
        file,
        mode === 'colors' ? Math.min(180, c.stripeCount || 120) : 28,
        mode,
        ac.signal,
        (pct) => setVideoProgress(pct)
      );
      if (!ac.signal.aborted) {
        if (mode === 'colors' && res.colors.length) {
          onPatchContent({ stripeColors: res.colors });
        } else if (mode === 'frames' && res.frames.length) {
          onPatchContent({ mosaicFrames: res.frames });
        }
      }
    } catch {
      setStatusMsg('Video could not be sampled in this browser.');
    } finally {
      setVideoProgress(null);
    }
  };

  const handleAudioUpload = async (file: File) => {
    try {
      const samples = await decodeAudioWaveform(file, 96);
      onPatchContent({ waveSamples: samples });
      setStatusMsg('Audio waveform decoded.');
    } catch {
      setStatusMsg('Could not decode audio file.');
    }
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(typeof r.result === 'string' ? r.result : '');
      r.readAsDataURL(file);
    });

  return (
    <div className="space-y-3">
      {/* Core Universal Title / Subtitle / Footer */}
      <div className="grid grid-cols-1 gap-2">
        <div>
          <label className={labelCls}>Title / Headline</label>
          <input className={inputCls} value={c.title} onChange={(e) => onPatchContent({ title: e.target.value })} />
        </div>
        <div>
          <label className={labelCls}>Subtitle</label>
          <input className={inputCls} value={c.subtitle} onChange={(e) => onPatchContent({ subtitle: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Year / Date</label>
            <input className={inputCls} value={c.year} onChange={(e) => onPatchContent({ year: e.target.value, dateStr: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Footer Stamp</label>
            <input className={inputCls} value={c.footerStamp} onChange={(e) => onPatchContent({ footerStamp: e.target.value })} />
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] text-amber-300">
          {statusMsg}
        </div>
      )}

      {/* POLAROID */}
      {s === 'polaroid-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Polaroid Photos & Captions</div>
          {c.polaroidPhotos.map((p, idx) => (
            <div key={idx} className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-2">
              <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded bg-zinc-800 text-[10px] text-zinc-300 hover:bg-zinc-700">
                {p.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await readFileAsDataUrl(f);
                    const next = [...c.polaroidPhotos];
                    next[idx] = { ...next[idx], url };
                    onPatchContent({ polaroidPhotos: next });
                  }}
                />
              </label>
              <input
                className={inputCls}
                value={p.caption}
                placeholder={`Caption ${idx + 1}`}
                onChange={(e) => {
                  const next = [...c.polaroidPhotos];
                  next[idx] = { ...next[idx], caption: e.target.value };
                  onPatchContent({ polaroidPhotos: next });
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* AIRBNB */}
      {s === 'airbnb-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>WiFi Network</label><input className={inputCls} value={c.wifiName} onChange={(e) => onPatchContent({ wifiName: e.target.value })} /></div>
            <div><label className={labelCls}>WiFi Password</label><input className={inputCls} value={c.wifiPassword} onChange={(e) => onPatchContent({ wifiPassword: e.target.value })} /></div>
            <div><label className={labelCls}>Host Name</label><input className={inputCls} value={c.hostName} onChange={(e) => onPatchContent({ hostName: e.target.value })} /></div>
            <div><label className={labelCls}>Phone</label><input className={inputCls} value={c.contactPhone} onChange={(e) => onPatchContent({ contactPhone: e.target.value })} /></div>
            <div><label className={labelCls}>Check-Out</label><input className={inputCls} value={c.checkoutTime} onChange={(e) => onPatchContent({ checkoutTime: e.target.value })} /></div>
            <div><label className={labelCls}>QR Link</label><input className={inputCls} value={c.qrUrl} onChange={(e) => onPatchContent({ qrUrl: e.target.value })} /></div>
          </div>
          <div><label className={labelCls}>Address / Location</label><input className={inputCls} value={c.location} onChange={(e) => onPatchContent({ location: e.target.value })} /></div>
          <div><label className={labelCls}>House Rules (one per line)</label><textarea rows={4} className={inputCls} value={c.houseRules} onChange={(e) => onPatchContent({ houseRules: e.target.value })} /></div>
        </div>
      )}

      {/* RECEIPT */}
      {s === 'receipt-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Store Title</label><input className={inputCls} value={c.storeName} onChange={(e) => onPatchContent({ storeName: e.target.value })} /></div>
            <div><label className={labelCls}>Receipt Label</label><input className={inputCls} value={c.receiptLabel} onChange={(e) => onPatchContent({ receiptLabel: e.target.value })} /></div>
            <div><label className={labelCls}>Order No</label><input className={inputCls} value={c.orderNo} onChange={(e) => onPatchContent({ orderNo: e.target.value })} /></div>
            <div><label className={labelCls}>Cashier</label><input className={inputCls} value={c.cashier} onChange={(e) => onPatchContent({ cashier: e.target.value })} /></div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className={labelCls}>Line Items</span>
              <button
                type="button"
                className={btnCls}
                onClick={() => onPatchContent({ receiptItems: [...c.receiptItems, { name: 'New Item', value: '$1.00' }] })}
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>
            {c.receiptItems.map((it, i) => (
              <div key={i} className="flex gap-1.5">
                <input
                  className={inputCls}
                  value={it.name}
                  onChange={(e) => {
                    const next = [...c.receiptItems];
                    next[i] = { ...next[i], name: e.target.value };
                    onPatchContent({ receiptItems: next });
                  }}
                />
                <input
                  className={`${inputCls} max-w-[90px]`}
                  value={it.value}
                  onChange={(e) => {
                    const next = [...c.receiptItems];
                    next[i] = { ...next[i], value: e.target.value };
                    onPatchContent({ receiptItems: next });
                  }}
                />
                <button
                  type="button"
                  onClick={() => onPatchContent({ receiptItems: c.receiptItems.filter((_, idx) => idx !== i) })}
                  className="rounded-lg border border-zinc-800 px-2 text-zinc-400 hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-zinc-300">
            <input type="checkbox" checked={c.showBarcode} onChange={(e) => onPatchContent({ showBarcode: e.target.checked })} className="accent-[#F1641E]" />
            Show Barcode
          </label>
        </div>
      )}

      {/* TYPOGRAPHY / DICTIONARY */}
      {s === 'typography-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Phonetics</label><input className={inputCls} value={c.phonetics} onChange={(e) => onPatchContent({ phonetics: e.target.value })} /></div>
            <div><label className={labelCls}>Part of Speech</label><input className={inputCls} value={c.partOfSpeech} onChange={(e) => onPatchContent({ partOfSpeech: e.target.value })} /></div>
          </div>
          <div><label className={labelCls}>Definition 1 / Quote</label><textarea rows={2} className={inputCls} value={c.definition1} onChange={(e) => onPatchContent({ definition1: e.target.value })} /></div>
          <div><label className={labelCls}>Definition 2</label><input className={inputCls} value={c.definition2} onChange={(e) => onPatchContent({ definition2: e.target.value })} /></div>
          <div><label className={labelCls}>Definition 3</label><input className={inputCls} value={c.definition3} onChange={(e) => onPatchContent({ definition3: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Synonyms</label><input className={inputCls} value={c.synonyms} onChange={(e) => onPatchContent({ synonyms: e.target.value })} /></div>
            <div><label className={labelCls}>Author</label><input className={inputCls} value={c.quoteAuthor} onChange={(e) => onPatchContent({ quoteAuthor: e.target.value })} /></div>
          </div>
        </div>
      )}

      {/* COORDINATES / STARMAP */}
      {(s === 'coordinates-poster' || s === 'starmap-poster') && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div><label className={labelCls}>Location</label><input className={inputCls} value={c.location} onChange={(e) => onPatchContent({ location: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Latitude</label><input className={inputCls} value={c.latitude} onChange={(e) => onPatchContent({ latitude: e.target.value })} /></div>
            <div><label className={labelCls}>Longitude</label><input className={inputCls} value={c.longitude} onChange={(e) => onPatchContent({ longitude: e.target.value })} /></div>
          </div>
          {s === 'starmap-poster' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div><label className={labelCls}>Date</label><input className={inputCls} value={c.dateStr} onChange={(e) => onPatchContent({ dateStr: e.target.value })} /></div>
                <div><label className={labelCls}>Time</label><input className={inputCls} value={c.timeStr} onChange={(e) => onPatchContent({ timeStr: e.target.value })} /></div>
              </div>
              <label className="block text-[11px] text-zinc-400">
                Star Density ({c.starDensity})
                <input type="range" min={80} max={600} value={c.starDensity} onChange={(e) => onPatchContent({ starDensity: Number(e.target.value) })} className="mt-1 w-full accent-[#F1641E]" />
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input type="checkbox" checked={c.showConstellations} onChange={(e) => onPatchContent({ showConstellations: e.target.checked })} className="accent-[#F1641E]" />
                Constellation Lines
              </label>
            </>
          )}
        </div>
      )}

      {/* CASSETTE */}
      {s === 'cassette-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div><label className={labelCls}>Side Label</label><input className={inputCls} value={c.sideLabel} onChange={(e) => onPatchContent({ sideLabel: e.target.value })} /></div>
          <div><label className={labelCls}>Tape Year</label><input className={inputCls} value={c.year} onChange={(e) => onPatchContent({ year: e.target.value })} /></div>
        </div>
      )}

      {/* TYPEWRITER */}
      {s === 'typewriter-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div><label className={labelCls}>Salutation</label><input className={inputCls} value={c.salutation} onChange={(e) => onPatchContent({ salutation: e.target.value })} /></div>
          <div><label className={labelCls}>Letter / Poem Body</label><textarea rows={5} className={inputCls} value={c.bodyText} onChange={(e) => onPatchContent({ bodyText: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Sign-off</label><input className={inputCls} value={c.signoff} onChange={(e) => onPatchContent({ signoff: e.target.value })} /></div>
            <div><label className={labelCls}>Signature</label><input className={inputCls} value={c.signatureName} onChange={(e) => onPatchContent({ signatureName: e.target.value })} /></div>
          </div>
        </div>
      )}

      {/* PATENT */}
      {s === 'patent-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div>
            <label className={labelCls}>Schematic Blueprint Object</label>
            <select
              className={inputCls}
              value={c.patentSchematic}
              onChange={(e) => onPatchContent({ patentSchematic: e.target.value as StudioContentState['patentSchematic'] })}
            >
              {['camera', 'vinyl', 'guitar', 'airplane', 'rocket', 'bicycle', 'compass'].map((opt) => (
                <option key={opt} value={opt}>{opt.toUpperCase()}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Patent No.</label><input className={inputCls} value={c.patentNumber} onChange={(e) => onPatchContent({ patentNumber: e.target.value })} /></div>
            <div><label className={labelCls}>Issue Date</label><input className={inputCls} value={c.issueDate} onChange={(e) => onPatchContent({ issueDate: e.target.value })} /></div>
            <div><label className={labelCls}>Inventor</label><input className={inputCls} value={c.inventor} onChange={(e) => onPatchContent({ inventor: e.target.value })} /></div>
            <div><label className={labelCls}>Figure Label</label><input className={inputCls} value={c.figureLabel} onChange={(e) => onPatchContent({ figureLabel: e.target.value })} /></div>
          </div>
        </div>
      )}

      {/* PANTONE */}
      {s === 'pantone-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <label className={`${btnCls} w-full cursor-pointer`}>
            <Upload className="h-3.5 w-3.5" />
            <span>Scan Image Palette</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const url = await readFileAsDataUrl(f);
                const img = await loadImageElement(url);
                if (img) {
                  const dom = extractDominantColorsFromImage(img, 6);
                  onSetDominantColors(dom);
                  onPatchContent({
                    pantoneBlocks: dom.slice(0, 6).map((hex, i) => ({
                      name: `Tone ${i + 1}`,
                      code: hex,
                      hex,
                    })),
                  });
                }
              }}
            />
          </label>
          {c.pantoneBlocks.map((b, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <input
                type="color"
                value={b.hex}
                onChange={(e) => {
                  const next = [...c.pantoneBlocks];
                  next[i] = { ...next[i], hex: e.target.value };
                  onPatchContent({ pantoneBlocks: next });
                }}
                className="h-7 w-7 shrink-0 rounded border border-zinc-700 bg-transparent"
              />
              <input
                className={inputCls}
                value={b.name}
                onChange={(e) => {
                  const next = [...c.pantoneBlocks];
                  next[i] = { ...next[i], name: e.target.value };
                  onPatchContent({ pantoneBlocks: next });
                }}
              />
              <input
                className={`${inputCls} max-w-[90px]`}
                value={b.code}
                onChange={(e) => {
                  const next = [...c.pantoneBlocks];
                  next[i] = { ...next[i], code: e.target.value };
                  onPatchContent({ pantoneBlocks: next });
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* NEWSPAPER */}
      {s === 'newspaper-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Masthead</label><input className={inputCls} value={c.newspaperTitle} onChange={(e) => onPatchContent({ newspaperTitle: e.target.value })} /></div>
            <div><label className={labelCls}>Price Badge</label><input className={inputCls} value={c.priceBadge} onChange={(e) => onPatchContent({ priceBadge: e.target.value })} /></div>
          </div>
          <div><label className={labelCls}>Column 1</label><textarea rows={3} className={inputCls} value={c.col1} onChange={(e) => onPatchContent({ col1: e.target.value })} /></div>
          <div><label className={labelCls}>Column 2</label><textarea rows={3} className={inputCls} value={c.col2} onChange={(e) => onPatchContent({ col2: e.target.value })} /></div>
        </div>
      )}

      {/* TODDLER */}
      {s === 'toddler-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Child Name</label><input className={inputCls} value={c.childName} onChange={(e) => onPatchContent({ childName: e.target.value })} /></div>
            <div><label className={labelCls}>Birth Date</label><input className={inputCls} value={c.birthDate} onChange={(e) => onPatchContent({ birthDate: e.target.value })} /></div>
          </div>
          <div><label className={labelCls}>Stats Banner</label><input className={inputCls} value={c.statsText} onChange={(e) => onPatchContent({ statsText: e.target.value })} /></div>
          <div><label className={labelCls}>Things I Love (one per line)</label><textarea rows={3} className={inputCls} value={c.lovesText} onChange={(e) => onPatchContent({ lovesText: e.target.value })} /></div>
          <div><label className={labelCls}>I Can Do (one per line)</label><textarea rows={3} className={inputCls} value={c.skillsText} onChange={(e) => onPatchContent({ skillsText: e.target.value })} /></div>
        </div>
      )}

      {/* HEART */}
      {s === 'heart-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div><label className={labelCls}>Heart Words / Vows / Lyrics</label><textarea rows={4} className={inputCls} value={c.lyrics} onChange={(e) => onPatchContent({ lyrics: e.target.value })} /></div>
        </div>
      )}

      {/* MUSIC TOOLS: Spotify / iTunes / Vinyl / Album / Soundwave */}
      {(s === 'album-poster' || s === 'spotify-poster' || s === 'vinyl-poster' || s === 'soundwave-poster') && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="flex gap-1.5">
            <input
              className={inputCls}
              placeholder="Search iTunes song/album..."
              value={itunesQuery}
              onChange={(e) => setItunesQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleItunesSearch()}
            />
            <button type="button" onClick={handleItunesSearch} disabled={itunesLoading} className={btnCls}>
              {itunesLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            </button>
          </div>
          {itunesResults.length > 0 && (
            <div className="max-h-36 space-y-1 overflow-y-auto">
              {itunesResults.map((tr, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    onPatchContent({
                      songTitle: tr.trackName,
                      artist: tr.artistName,
                      albumTitle: tr.trackName,
                      title: tr.trackName,
                      photoUrl: tr.artworkUrl100.replace('100x100', '600x600'),
                      year: tr.releaseDate ? tr.releaseDate.slice(0, 4) : c.year,
                    });
                    setItunesResults([]);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-left text-[11px] hover:border-[#F1641E]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={tr.artworkUrl100} alt="" className="h-7 w-7 rounded object-cover" />
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-white">{tr.trackName}</div>
                    <div className="truncate text-[10px] text-zinc-400">{tr.artistName}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {s === 'spotify-poster' && (
            <div className="flex gap-1.5">
              <input
                className={inputCls}
                placeholder="Spotify link or URI..."
                value={c.spotifyUri}
                onChange={(e) => onPatchContent({ spotifyUri: e.target.value })}
              />
              <button type="button" onClick={handleSpotifyUriSync} className={btnCls}>
                Sync Code
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Artist</label><input className={inputCls} value={c.artist} onChange={(e) => onPatchContent({ artist: e.target.value })} /></div>
            <div><label className={labelCls}>Song Title</label><input className={inputCls} value={c.songTitle} onChange={(e) => onPatchContent({ songTitle: e.target.value })} /></div>
          </div>

          {s === 'vinyl-poster' && (
            <>
              <div><label className={labelCls}>Spiral Lyrics</label><textarea rows={3} className={inputCls} value={c.lyrics} onChange={(e) => onPatchContent({ lyrics: e.target.value })} /></div>
              <label className="block text-[11px] text-zinc-400">
                Vinyl Size ({c.vinylSizePct}%)
                <input type="range" min={45} max={90} value={c.vinylSizePct} onChange={(e) => onPatchContent({ vinylSizePct: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
              </label>
              <label className="block text-[11px] text-zinc-400">
                Center Label ({c.vinylLabelSizePct}%)
                <input type="range" min={20} max={50} value={c.vinylLabelSizePct} onChange={(e) => onPatchContent({ vinylLabelSizePct: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
              </label>
            </>
          )}

          {s === 'soundwave-poster' && (
            <label className={`${btnCls} w-full cursor-pointer`}>
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Audio (MP3/WAV)</span>
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleAudioUpload(e.target.files[0])}
              />
            </label>
          )}
        </div>
      )}

      {/* MET MUSEUM */}
      {s === 'met-poster' && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="flex gap-1.5">
            <input
              className={inputCls}
              placeholder="Search MET archive (e.g. Monet)..."
              value={metQuery}
              onChange={(e) => setMetQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleMetSearch()}
            />
            <button type="button" onClick={handleMetSearch} disabled={metLoading} className={btnCls}>
              {metLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            </button>
          </div>
          {metResults.length > 0 && (
            <div className="max-h-40 space-y-1 overflow-y-auto">
              {metResults.map((art, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    onPatchContent({
                      metArtwork: art,
                      title: art.Title || c.title,
                      subtitle: art['Artist Display Name'] || '',
                      photoUrl: art['Image URL'] || null,
                    });
                    setMetResults([]);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-left text-[11px] hover:border-[#F1641E]"
                >
                  {art['Image URL'] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={art['Image URL']} alt="" className="h-8 w-8 rounded object-cover" />
                  ) : null}
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-white">{art.Title}</div>
                    <div className="truncate text-[10px] text-zinc-400">{art['Artist Display Name']}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
          <label className="block text-[11px] text-zinc-400">
            Artwork Height ({c.metImageHeightPct}%)
            <input type="range" min={45} max={82} value={c.metImageHeightPct} onChange={(e) => onPatchContent({ metImageHeightPct: Number(e.target.value) })} className="w-full accent-[#F1641E]" />
          </label>
        </div>
      )}

      {/* MOVIES: Barcode / Mosaic / Top 100 */}
      {(s === 'movie-barcode' || s === 'movie-mosaic' || s === 'top-100-movies') && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="flex gap-1.5">
            <input
              className={inputCls}
              placeholder="Search IMDb film..."
              value={imdbQuery}
              onChange={(e) => setImdbQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleImdbSearch()}
            />
            <button type="button" onClick={handleImdbSearch} disabled={imdbLoading} className={btnCls}>
              {imdbLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            </button>
          </div>
          {imdbResults.length > 0 && (
            <div className="max-h-36 space-y-1 overflow-y-auto">
              {imdbResults.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (s === 'top-100-movies') {
                      const next = [...c.topMovies];
                      const emptyIdx = next.findIndex((x) => !x.posterUrl);
                      const target = emptyIdx >= 0 ? emptyIdx : 0;
                      next[target] = { title: m.title, year: m.year, posterUrl: m.image, rating: 5 };
                      onPatchContent({ topMovies: next });
                    } else {
                      onPatchContent({ title: m.title.toUpperCase(), year: m.year, imdbId: m.id });
                    }
                    setImdbResults([]);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-left text-[11px] hover:border-[#F1641E]"
                >
                  {m.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image} alt="" className="h-8 w-6 rounded object-cover" />
                  ) : null}
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-white">{m.title}</div>
                    <div className="text-[10px] text-zinc-400">{m.year}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {s === 'movie-barcode' && (
            <div className="space-y-1.5">
              <label className={labelCls}>Curated Cinema Palettes</label>
              <select
                className={inputCls}
                value=""
                onChange={(e) => {
                  const p = FILM_BARCODE_PRESETS.find((x) => x.id === e.target.value);
                  if (!p) return;
                  onPatchContent({
                    title: p.title,
                    year: p.year,
                    director: p.directedBy,
                    writers: p.writtenBy,
                    starring: p.starring,
                    musicBy: p.musicBy,
                    stripeColors: p.stops,
                  });
                }}
              >
                <option value="">Choose film palette...</option>
                {FILM_BARCODE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.title} ({p.year})</option>
                ))}
              </select>
            </div>
          )}

          {(s === 'movie-barcode' || s === 'movie-mosaic') && (
            <>
              <div className="flex gap-1.5">
                <label className={`${btnCls} flex-1 cursor-pointer`}>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Sample Video (MP4/WebM)</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleVideoUpload(f, s === 'movie-barcode' ? 'colors' : 'frames');
                    }}
                  />
                </label>
                {videoProgress !== null && (
                  <button type="button" onClick={() => videoAbortRef.current?.abort()} className={btnCls}>
                    <X className="h-3.5 w-3.5" /> {videoProgress}%
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => onPatchContent({ shuffleSeed: (c.shuffleSeed || 1) + 1 })}
                className={`${btnCls} w-full`}
              >
                <Shuffle className="h-3.5 w-3.5" /> Shuffle Scene Rhythm
              </button>
              <div className="grid grid-cols-2 gap-2">
                <div><label className={labelCls}>Director</label><input className={inputCls} value={c.director} onChange={(e) => onPatchContent({ director: e.target.value })} /></div>
                <div><label className={labelCls}>Music By / Duration</label><input className={inputCls} value={s === 'movie-mosaic' ? c.duration : c.musicBy} onChange={(e) => onPatchContent(s === 'movie-mosaic' ? { duration: e.target.value } : { musicBy: e.target.value })} /></div>
              </div>
              <div><label className={labelCls}>Starring</label><textarea rows={2} className={inputCls} value={c.starring} onChange={(e) => onPatchContent({ starring: e.target.value })} /></div>
              <div><label className={labelCls}>Written By</label><input className={inputCls} value={c.writers} onChange={(e) => onPatchContent({ writers: e.target.value })} /></div>
            </>
          )}
        </div>
      )}

      {/* CALENDARS */}
      {(s === 'minimalist-calendar' || s === 'calendar-creator' || s === 'aesthetic-calendar') && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Format</label>
              <select className={inputCls} value={c.calendarMode} onChange={(e) => onPatchContent({ calendarMode: e.target.value as 'yearly' | 'monthly' })}>
                <option value="yearly">12-Month Yearly</option>
                <option value="monthly">Monthly Planner</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Language</label>
              <select className={inputCls} value={c.calendarLang} onChange={(e) => onPatchContent({ calendarLang: e.target.value as 'en' | 'tr' | 'id' })}>
                <option value="en">English</option>
                <option value="tr">Türkçe</option>
                <option value="id">Bahasa</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Active Month</label>
              <select className={inputCls} value={c.calendarMonth} onChange={(e) => onPatchContent({ calendarMonth: Number(e.target.value) })}>
                {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((mn, i) => (
                  <option key={mn} value={i}>{mn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Year</label>
              <input type="number" className={inputCls} value={c.calendarYear} onChange={(e) => onPatchContent({ calendarYear: Number(e.target.value) || 2027 })} />
            </div>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={c.calendarGlass} onChange={(e) => onPatchContent({ calendarGlass: e.target.checked })} className="accent-[#F1641E]" /> Glass Card</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={c.showYearBadge} onChange={(e) => onPatchContent({ showYearBadge: e.target.checked })} className="accent-[#F1641E]" /> Year Badge</label>
          </div>
          <button
            type="button"
            className={`${btnCls} w-full`}
            onClick={() =>
              onPatchContent({
                specialDays: [
                  ...c.specialDays,
                  { id: uid('sd'), month: c.calendarMonth, day: 15, label: 'Special Day', emoji: '⭐', color: doc.colors.accent },
                ],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add Special Day
          </button>
          <div className="space-y-1">
            {c.specialDays.slice(0, 6).map((sd) => (
              <div key={sd.id} className="flex items-center gap-1.5 text-[11px]">
                <span>{sd.emoji}</span>
                <input
                  type="number"
                  min={1}
                  max={31}
                  className={`${inputCls} max-w-[54px]`}
                  value={sd.day}
                  onChange={(e) =>
                    onPatchContent({
                      specialDays: c.specialDays.map((x) => (x.id === sd.id ? { ...x, day: Number(e.target.value) || 1 } : x)),
                    })
                  }
                />
                <input
                  className={inputCls}
                  value={sd.label}
                  onChange={(e) =>
                    onPatchContent({
                      specialDays: c.specialDays.map((x) => (x.id === sd.id ? { ...x, label: e.target.value } : x)),
                    })
                  }
                />
                <button
                  type="button"
                  onClick={() => onPatchContent({ specialDays: c.specialDays.filter((x) => x.id !== sd.id) })}
                  className="text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TICKETS (All 5 groups) */}
      {(s === 'movie-ticket' || s === 'concert-ticket' || s === 'flight-ticket' || s === 'travel-tag' || s === 'special-ticket') && (
        <div className="space-y-2 border-t border-zinc-800 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Top Ribbon Word</label><input className={inputCls} value={c.ticketTopWord} onChange={(e) => onPatchContent({ ticketTopWord: e.target.value })} /></div>
            <div><label className={labelCls}>Stamp Text</label><input className={inputCls} value={c.ticketStamp} onChange={(e) => onPatchContent({ ticketStamp: e.target.value })} /></div>
            <div><label className={labelCls}>Day of Week</label><input className={inputCls} value={c.ticketDayOfWeek} onChange={(e) => onPatchContent({ ticketDayOfWeek: e.target.value })} /></div>
            <div><label className={labelCls}>Day / Month</label><input className={inputCls} value={`${c.ticketDay} ${c.ticketMonth}`} onChange={(e) => { const [d, ...m] = e.target.value.split(' '); onPatchContent({ ticketDay: d || '', ticketMonth: m.join(' ') }); }} /></div>
            <div><label className={labelCls}>Time</label><input className={inputCls} value={c.timeStr} onChange={(e) => onPatchContent({ timeStr: e.target.value })} /></div>
            <div><label className={labelCls}>Serial No.</label><input className={inputCls} value={c.ticketSerial} onChange={(e) => onPatchContent({ ticketSerial: e.target.value })} /></div>
          </div>
          <div><label className={labelCls}>Gate / Row / Seat</label><input className={inputCls} value={c.ticketGate} onChange={(e) => onPatchContent({ ticketGate: e.target.value })} /></div>
          <button
            type="button"
            onClick={() => onPatchColors({ accent: doc.colors.accent === '#F1641E' ? '#B91C1C' : '#F1641E' })}
            className={`${btnCls} w-full`}
          >
            Toggle Accent Ink
          </button>
        </div>
      )}
    </div>
  );
}
