import React, { useRef, useState } from 'react';
import { SAMPLE_IMAGES } from '../../constants/calendarPresets';
import { CanvasLayer, ImageFilter, ImageLayer, PosterConfig } from '../../types/calendar';
import {
  Upload,
  RotateCcw,
  Trash2,
  Sliders,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Plus,
  Crop,
  Search,
  Disc3,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';

interface AlbumCoverResult {
  collectionId: string | number;
  collectionName: string;
  artistName: string;
  thumbUrl: string;
  highResUrl: string;
  fallbackUrl?: string;
  source?: string;
  releaseType?: string;
}

interface ImageSearchResult {
  id: string;
  title: string;
  subtitle: string;
  thumbUrl: string;
  highResUrl: string;
  fallbackUrl?: string;
}

interface PhotoUploadTabProps {
  config: PosterConfig;
  onChangeConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
  onRequestCrop?: () => void;
}

export const PhotoUploadTab: React.FC<PhotoUploadTabProps> = ({
  config,
  onChangeConfig,
  onRequestCrop,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const layerInputRef = useRef<HTMLInputElement>(null);

  const [imageQuery, setImageQuery] = useState('');
  const [imageResults, setImageResults] = useState<ImageSearchResult[]>([]);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [hasSearchedImages, setHasSearchedImages] = useState(false);

  const [albumQuery, setAlbumQuery] = useState('');
  const [albumResults, setAlbumResults] = useState<AlbumCoverResult[]>([]);
  const [albumLoading, setAlbumLoading] = useState(false);
  const [albumError, setAlbumError] = useState<string | null>(null);
  const [hasSearchedAlbums, setHasSearchedAlbums] = useState(false);

  const fetchJsonp = <T,>(url: string, timeoutMsg = 'Catalog request timed out'): Promise<T> =>
    new Promise((resolve, reject) => {
      const cbName = `__jsonpCb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const script = document.createElement('script');
      let settled = false;
      const win = window as unknown as Record<string, unknown>;
      const cleanup = () => {
        try {
          delete win[cbName];
        } catch {
          win[cbName] = undefined;
        }
        if (script.parentNode) script.parentNode.removeChild(script);
      };
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error(timeoutMsg));
      }, 12000);
      win[cbName] = (data: T) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        cleanup();
        resolve(data);
      };
      script.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        cleanup();
        reject(new Error('Network script load failed'));
      };
      script.referrerPolicy = 'no-referrer';
      script.src = `${url}&callback=${encodeURIComponent(cbName)}`;
      (document.head || document.body).appendChild(script);
    });

  const handleSearchImages = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = imageQuery.trim();
    if (!q) return;
    setImageLoading(true);
    setImageError(null);
    setHasSearchedImages(true);

    const fetchWikiJson = async <T,>(baseUrl: string): Promise<T> => {
      if (window.location.protocol === 'file:') {
        return fetchJsonp<T>(baseUrl, 'Image search request timed out');
      }
      try {
        const res = await fetch(`${baseUrl}&origin=*`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as T;
      } catch {
        return fetchJsonp<T>(baseUrl, 'Image search request timed out');
      }
    };

    type WikiPage = {
      pageid?: number;
      index?: number;
      title?: string;
      thumbnail?: { source?: string; width?: number; height?: number };
      original?: { source?: string; width?: number; height?: number };
      imageinfo?: Array<{
        url?: string;
        thumburl?: string;
        mime?: string;
        width?: number;
        height?: number;
        size?: number;
      }>;
    };

    const normalizeKey = (u: string) =>
      decodeURIComponent(u.split('?')[0].split('/').pop() || u).toLowerCase();

    try {
      const wpEnBase = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        q
      )}&gsrlimit=12&prop=pageimages&piprop=original|thumbnail&pithumbsize=1200&pilicense=any&format=json`;
      const wpTrBase = `https://tr.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        q
      )}&gsrlimit=8&prop=pageimages&piprop=original|thumbnail&pithumbsize=1200&pilicense=any&format=json`;
      const wmBase = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
        `filetype:bitmap ${q}`
      )}&gsrlimit=24&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1280&format=json`;
      const nasaBase = `https://images-api.nasa.gov/search?q=${encodeURIComponent(
        q
      )}&media_type=image&page_size=8`;
      const openverseBase = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
        q
      )}&source=flickr&page_size=12`;

      const [wpEnRes, wpTrRes, wmRes, nasaRes, ovRes] = await Promise.allSettled([
        fetchWikiJson<{ query?: { pages?: Record<string, WikiPage> } }>(wpEnBase),
        fetchWikiJson<{ query?: { pages?: Record<string, WikiPage> } }>(wpTrBase),
        fetchWikiJson<{ query?: { pages?: Record<string, WikiPage> } }>(wmBase),
        fetch(nasaBase).then((r) => r.json()),
        fetch(openverseBase).then((r) => r.json()),
      ]);

      const mapWikiPages = (
        res: PromiseSettledResult<{ query?: { pages?: Record<string, WikiPage> } }>,
        prefix: string,
        label: string
      ): ImageSearchResult[] => {
        if (res.status !== 'fulfilled') return [];
        const pages = Object.values(res.value?.query?.pages || {}).sort(
          (a, b) => (a.index ?? 999) - (b.index ?? 999)
        );
        return pages
          .filter((p) => {
            const src = p.original?.source || p.thumbnail?.source || '';
            const w = p.original?.width || p.thumbnail?.width || 0;
            const h = p.original?.height || p.thumbnail?.height || 0;
            return /\.(jpe?g|png|webp)(\?|$)/i.test(src) && w >= 450 && h >= 350;
          })
          .map((p) => {
            const origW = p.original?.width || p.thumbnail?.width || 0;
            const origH = p.original?.height || p.thumbnail?.height || 0;
            const thumb = p.thumbnail?.source || p.original!.source!;
            const highRes = p.original?.source || thumb;
            return {
              id: `${prefix}-${p.pageid || Math.random()}`,
              title: p.title || q,
              subtitle: origW && origH ? `${label} · ${origW}×${origH}` : `${label} HD`,
              thumbUrl: thumb,
              highResUrl: highRes,
              fallbackUrl: thumb !== highRes ? thumb : undefined,
            };
          });
      };

      const wpEnMapped = mapWikiPages(wpEnRes, 'wp-en', 'Wikipedia');
      const wpTrMapped = mapWikiPages(wpTrRes, 'wp-tr', 'Vikipedi TR');

      const wmMapped: ImageSearchResult[] =
        wmRes.status === 'fulfilled'
          ? Object.values(wmRes.value?.query?.pages || {})
              .sort((a, b) => (a.index ?? 999) - (b.index ?? 999))
              .filter((p) => {
                const info = p.imageinfo?.[0];
                const mime = info?.mime || '';
                const w = info?.width || 0;
                const h = info?.height || 0;
                return (
                  Boolean(info?.thumburl || info?.url) &&
                  (mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp') &&
                  w >= 600 &&
                  h >= 450
                );
              })
              .map((p) => {
                const info = p.imageinfo![0];
                const thumb = info.thumburl || info.url!;
                const highRes =
                  info.url && (!info.size || info.size <= 16_000_000) ? info.url : thumb;
                const cleanTitle = (p.title || q).replace(/^File:/i, '').replace(/\.[^.]+$/, '');
                const dimText = info.width && info.height ? `${info.width}×${info.height}` : 'HD';
                return {
                  id: `wm-${p.pageid || Math.random()}`,
                  title: cleanTitle,
                  subtitle: `Wikimedia Commons · ${dimText}`,
                  thumbUrl: thumb,
                  highResUrl: highRes,
                  fallbackUrl: thumb !== highRes ? thumb : undefined,
                };
              })
          : [];

      const nasaMapped: ImageSearchResult[] =
        nasaRes.status === 'fulfilled' && Array.isArray(nasaRes.value?.collection?.items)
          ? nasaRes.value.collection.items
              .filter(
                (it: { data?: Array<{ title?: string }>; links?: Array<{ href?: string }> }) =>
                  Boolean(it.links?.[0]?.href && it.data?.[0]?.title)
              )
              .map(
                (
                  it: { data?: Array<{ title?: string }>; links?: Array<{ href?: string }> },
                  idx: number
                ) => {
                  const thumb = it.links![0].href!;
                  const highRes = thumb.replace(/~thumb\.jpg$/i, '~orig.jpg');
                  return {
                    id: `nasa-${idx}`,
                    title: it.data![0].title || q,
                    subtitle: 'NASA Open Library · HD',
                    thumbUrl: thumb,
                    highResUrl: highRes,
                    fallbackUrl: thumb,
                  };
                }
              )
          : [];

      const ovMapped: ImageSearchResult[] =
        ovRes.status === 'fulfilled' && Array.isArray(ovRes.value?.results)
          ? ovRes.value.results
              .filter(
                (item: { url?: string; mature?: boolean }) =>
                  Boolean(item?.url) &&
                  !item.mature &&
                  /\.(jpe?g|png|webp)(\?|$)/i.test(item.url!)
              )
              .map((item: { id?: string; title?: string; creator?: string; url?: string }) => ({
                id: `ov-${item.id || Math.random()}`,
                title: (item.title || q).replace(/^File:/i, '').replace(/\.[^.]+$/, ''),
                subtitle: item.creator ? `Flickr · ${item.creator}` : 'Open Photography',
                thumbUrl: item.url!,
                highResUrl: item.url!,
              }))
          : [];

      const merged: ImageSearchResult[] = [];
      const seen = new Set<string>();
      const pushUnique = (item: ImageSearchResult) => {
        const key = normalizeKey(item.highResUrl);
        if (seen.has(key)) return;
        seen.add(key);
        merged.push(item);
      };

      // Interleave top encyclopedia & Turkish articles, then Commons, NASA, and Flickr
      wpEnMapped.slice(0, 5).forEach(pushUnique);
      wpTrMapped.slice(0, 5).forEach(pushUnique);
      wmMapped.slice(0, 16).forEach(pushUnique);
      nasaMapped.forEach(pushUnique);
      ovMapped.forEach(pushUnique);
      wpEnMapped.slice(5).forEach(pushUnique);
      wpTrMapped.slice(5).forEach(pushUnique);
      wmMapped.slice(16).forEach(pushUnique);

      if (merged.length === 0) {
        throw new Error('No images found across open sources');
      }

      setImageResults(merged.slice(0, 48));
    } catch {
      setImageError('Unable to reach image search right now. Please try again.');
      setImageResults([]);
    } finally {
      setImageLoading(false);
    }
  };

  const handleSearchAlbums = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = albumQuery.trim();
    if (!q) return;
    setAlbumLoading(true);
    setAlbumError(null);
    setHasSearchedAlbums(true);

    const isTributeQuery = /tribute|karaoke|cover|remake/i.test(q);
    const filterBootleg = (title: string, artist: string) => {
      if (isTributeQuery) return true;
      const txt = `${title} ${artist}`.toLowerCase();
      return !/\b(tribute to|karaoke|originally performed by|in the style of|tribute band|sound-a-like|hit crew)\b/i.test(
        txt
      );
    };

    const qClean = q.toLowerCase();

    try {
      // 1. Fetch Deezer Artist & Album in parallel with Apple Music / iTunes
      const dzArtistUrl = `https://api.deezer.com/search/artist?q=${encodeURIComponent(
        q
      )}&limit=5&output=jsonp`;
      const dzAlbumUrl = `https://api.deezer.com/search/album?q=${encodeURIComponent(
        q
      )}&limit=40&output=jsonp`;
      const itunesAlbumUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(
        q
      )}&entity=album&limit=50`;

      const fetchItunesData = async (): Promise<{ results?: unknown[] }> => {
        if (window.location.protocol === 'file:') {
          return fetchJsonp<{ results?: unknown[] }>(itunesAlbumUrl, 'Album catalog timed out');
        }
        try {
          const res = await fetch(itunesAlbumUrl);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return (await res.json()) as { results?: unknown[] };
        } catch {
          return fetchJsonp<{ results?: unknown[] }>(itunesAlbumUrl, 'Album catalog timed out');
        }
      };

      const [dzArtistRes, dzAlbumRes, itunesRes] = await Promise.allSettled([
        fetchJsonp<{
          data?: Array<{ id?: number; name?: string; nb_album?: number }>;
        }>(dzArtistUrl, 'Artist lookup timed out'),
        fetchJsonp<{
          data?: Array<{
            id?: number;
            title?: string;
            md5_image?: string;
            cover_big?: string;
            cover_xl?: string;
            record_type?: string;
            artist?: { name?: string };
          }>;
        }>(dzAlbumUrl, 'Album lookup timed out'),
        fetchItunesData(),
      ]);

      // 2. Discover artist's complete official discography from Deezer if query matches an artist
      let officialArtistAlbums: AlbumCoverResult[] = [];
      const artists = dzArtistRes.status === 'fulfilled' ? dzArtistRes.value?.data || [] : [];
      const matchedArtist =
        artists.find((a) => (a.name || '').toLowerCase() === qClean) ||
        artists
          .filter(
            (a) =>
              (a.name || '').toLowerCase().includes(qClean) ||
              qClean.includes((a.name || '').toLowerCase())
          )
          .sort((a, b) => (b.nb_album || 0) - (a.nb_album || 0))[0];

      if (matchedArtist && matchedArtist.id) {
        try {
          const artAlbumsUrl = `https://api.deezer.com/artist/${matchedArtist.id}/albums?limit=80&output=jsonp`;
          const artAlbumsData = await fetchJsonp<{
            data?: Array<{
              id?: number;
              title?: string;
              md5_image?: string;
              record_type?: string;
              release_date?: string;
              cover_xl?: string;
            }>;
          }>(artAlbumsUrl, 'Artist discography timed out');

          officialArtistAlbums = (artAlbumsData?.data || [])
            .filter((a) => Boolean(a.md5_image && a.title))
            .map((a) => {
              const hash = a.md5_image!;
              const typeStr = a.record_type ? a.record_type.toUpperCase() : 'ALBUM';
              const yr = (a.release_date || '').slice(0, 4);
              return {
                collectionId: `dz-art-${a.id || Math.random()}`,
                collectionName: a.title!,
                artistName: matchedArtist.name || 'Artist',
                thumbUrl: `https://cdn-images.dzcdn.net/images/cover/${hash}/500x500-000000-80-0-0.jpg`,
                highResUrl: `https://cdn-images.dzcdn.net/images/cover/${hash}/1400x1400-000000-80-0-0.jpg`,
                fallbackUrl: a.cover_xl,
                source: 'Deezer Official',
                releaseType: yr ? `${typeStr} · ${yr}` : typeStr,
              };
            });
        } catch {
          // Discography lookup failed; fall back to general album results
        }
      }

      // 3. Map general Deezer albums
      const dzAlbums: AlbumCoverResult[] =
        dzAlbumRes.status === 'fulfilled' && Array.isArray(dzAlbumRes.value?.data)
          ? dzAlbumRes.value.data
              .filter(
                (it) =>
                  Boolean(it.md5_image && it.title) &&
                  it.md5_image !== 'd41d8cd98f00b204e9800998ecf8427e'
              )
              .map((it) => {
                const hash = it.md5_image!;
                const typeStr = it.record_type ? it.record_type.toUpperCase() : 'ALBUM';
                return {
                  collectionId: `dz-${it.id || Math.random()}`,
                  collectionName: it.title!,
                  artistName: it.artist?.name || 'Unknown Artist',
                  thumbUrl: `https://cdn-images.dzcdn.net/images/cover/${hash}/500x500-000000-80-0-0.jpg`,
                  highResUrl: `https://cdn-images.dzcdn.net/images/cover/${hash}/1400x1400-000000-80-0-0.jpg`,
                  fallbackUrl: it.cover_xl,
                  source: 'Deezer',
                  releaseType: typeStr,
                };
              })
          : [];

      // 4. Map Apple Music / iTunes albums
      const rawItunes =
        itunesRes.status === 'fulfilled' && Array.isArray(itunesRes.value?.results)
          ? (itunesRes.value.results as Array<{
              collectionId?: number;
              collectionName?: string;
              artistName?: string;
              artworkUrl100?: string;
              releaseDate?: string;
            }>)
          : [];

      const itunesAlbums: AlbumCoverResult[] = rawItunes
        .filter((it) => Boolean(it.artworkUrl100 && it.collectionName))
        .map((it) => {
          const yr = (it.releaseDate || '').slice(0, 4);
          return {
            collectionId: `it-${it.collectionId || Math.random()}`,
            collectionName: it.collectionName!,
            artistName: it.artistName || 'Unknown Artist',
            thumbUrl: it.artworkUrl100!.replace(/\/\d+x\d+bb\./i, '/500x500bb.'),
            highResUrl: it.artworkUrl100!.replace(/\/\d+x\d+bb\./i, '/1400x1400bb.'),
            fallbackUrl: it.artworkUrl100,
            source: 'Apple Music',
            releaseType: yr ? `ALBUM · ${yr}` : 'ALBUM',
          };
        });

      // 5. Deduplicate by normalized title + artist
      const merged: AlbumCoverResult[] = [];
      const seen = new Set<string>();

      const pushUnique = (item: AlbumCoverResult) => {
        if (!filterBootleg(item.collectionName, item.artistName)) return;
        const normKey = `${item.collectionName}:::${item.artistName}`
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
        if (seen.has(normKey)) return;
        seen.add(normKey);
        merged.push(item);
      };

      // Priority 1: Official verified discography from the artist
      officialArtistAlbums.forEach(pushUnique);

      // Priority 2: Albums from Deezer & Apple Music where the artist name closely matches the query
      const isArtistMatch = (item: AlbumCoverResult) => {
        const a = item.artistName.toLowerCase();
        return a === qClean || a.includes(qClean) || qClean.includes(a);
      };
      [...dzAlbums, ...itunesAlbums].filter(isArtistMatch).forEach(pushUnique);

      // Priority 3: General album title matches from Deezer & Apple Music
      [...dzAlbums, ...itunesAlbums].forEach(pushUnique);

      if (merged.length === 0) {
        throw new Error('No album covers found');
      }

      setAlbumResults(merged.slice(0, 80));
    } catch {
      setAlbumError('Unable to reach album cover catalog right now. Please try again.');
      setAlbumResults([]);
    } finally {
      setAlbumLoading(false);
    }
  };

  const ensureBgLayer = (layers: CanvasLayer[]): CanvasLayer[] => {
    if (layers.some((l) => l.type === 'background')) {
      return layers.map((l) => (l.type === 'background' ? { ...l, visible: true } : l));
    }
    return [
      {
        id: 'layer-bg',
        type: 'background',
        name: 'Base Background Photo',
        visible: true,
        locked: false,
        opacity: 1,
      },
      ...layers,
    ];
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      onChangeConfig((prev) => ({
        ...prev,
        imageUrl: result,
        imageScale: 1,
        imageX: 0,
        imageY: 0,
        layers: ensureBgLayer(prev.layers),
        activeLayerId: 'layer-bg',
        selectedLayerIds: ['layer-bg'],
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleAddLayersUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (!result) return;
        const newLayer: ImageLayer = {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: 'image',
          name: file.name.replace(/\.[^.]+$/, '') || `Image ${idx + 1}`,
          visible: true,
          locked: false,
          opacity: 1,
          url: result,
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

    if (layerInputRef.current) {
      layerInputRef.current.value = '';
    }
  };

  const handleAddSampleAsLayer = (url: string, name: string) => {
    const newLayer: ImageLayer = {
      id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'image',
      name,
      visible: true,
      locked: false,
      opacity: 1,
      url,
      x: 50,
      y: 40,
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

  const handleResetFit = () => {
    onChangeConfig((prev) => ({
      ...prev,
      imageScale: 1,
      imageX: 0,
      imageY: 0,
    }));
  };

  const handleRemovePhoto = () => {
    onChangeConfig((prev) => ({
      ...prev,
      imageUrl: null,
      imageScale: 1,
      imageX: 0,
      imageY: 0,
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const adjustBgZoom = (delta: number) => {
    onChangeConfig((prev) => ({
      ...prev,
      imageScale: Math.round(Math.min(4, Math.max(0.3, prev.imageScale + delta)) * 100) / 100,
    }));
  };

  const bgLayer = config.layers.find((l) => l.type === 'background');
  const isBgLocked = Boolean(bgLayer?.locked);

  const filters: { id: ImageFilter; label: string }[] = [
    { id: 'none', label: 'Original (Natural)' },
    { id: 'warm', label: 'Warm Sunlight' },
    { id: 'bw', label: 'Black & White' },
    { id: 'vintage', label: 'Vintage Film' },
    { id: 'moody', label: 'Moody Contrast' },
    { id: 'soft', label: 'Soft Glow' },
    { id: 'sepia', label: 'Classic Sepia' },
  ];

  return (
    <div className="space-y-6">
      {/* SECTION 1: UPLOAD BASE BACKGROUND PHOTO */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5 mb-1.5">
          <Upload className="w-3.5 h-3.5 text-amber-400" />
          <span>Base Background Photo</span>
        </label>
        <p className="text-xs text-neutral-400 mb-3">
          JPG, PNG, or WEBP. Drag directly on canvas or adjust zoom controls below. Need only solid/gradient color instead of a photo? Add a Color Layer or hide Background in the Layers tab.
        </p>

        <div className="flex gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 py-3 px-4 rounded-xl border border-dashed border-amber-500/40 hover:border-amber-400 bg-amber-500/5 hover:bg-amber-500/10 text-amber-300 text-xs font-medium transition-all flex items-center justify-center gap-2 group"
          >
            <Upload className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
            <span>Change Base Photo</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />

          {config.imageUrl && onRequestCrop && (
            <button
              onClick={onRequestCrop}
              title="Crop Base Photo"
              className="px-3 py-3 rounded-xl border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-amber-300 hover:border-amber-500/60 transition-colors flex items-center gap-1.5 text-xs font-semibold"
            >
              <Crop className="w-4 h-4" />
              <span>Crop</span>
            </button>
          )}

          {config.imageUrl && (
            <button
              onClick={handleRemovePhoto}
              title="Remove Base Photo"
              className="p-3 rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-red-400 hover:border-red-500/40 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Multi-Image Add */}
        <div className="mt-2.5 flex items-center gap-2">
          <button
            onClick={() => layerInputRef.current?.click()}
            className="w-full py-2 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-amber-500/50 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            <span>Add Extra Image Layer(s)</span>
          </button>
          <input
            ref={layerInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleAddLayersUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* SECTION 1B: IMAGE SEARCH */}
      <div className="pt-4 border-t border-neutral-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
            <span>Image Search</span>
          </label>
          <span className="text-[10px] text-neutral-500 font-mono">HD Photos</span>
        </div>
        <p className="text-xs text-neutral-400">
          Search any photo or visual topic and click a result to set as artwork or +Layer.
        </p>

        <form onSubmit={handleSearchImages} className="flex gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={imageQuery}
              onChange={(e) => setImageQuery(e.target.value)}
              placeholder="Search photos, art, landscapes..."
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500/60 rounded-xl pl-8 pr-2.5 py-2 text-xs text-neutral-100 placeholder:text-neutral-500 outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={imageLoading || !imageQuery.trim()}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-neutral-950 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
          >
            {imageLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            <span>Search</span>
          </button>
        </form>

        {imageError && (
          <div className="p-2 rounded-lg bg-red-950/50 border border-red-800/60 text-[11px] text-red-300">
            {imageError}
          </div>
        )}

        {hasSearchedImages && !imageLoading && !imageError && imageResults.length === 0 && (
          <div className="p-3 rounded-xl bg-neutral-900/70 border border-neutral-800 text-center text-xs text-neutral-400">
            No images found for "{imageQuery}". Try another keyword.
          </div>
        )}

        {imageResults.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-neutral-400">
              <span>{imageResults.length} images found</span>
              <button
                type="button"
                onClick={() => {
                  setImageResults([]);
                  setHasSearchedImages(false);
                  setImageQuery('');
                }}
                className="text-neutral-500 hover:text-neutral-300"
              >
                Clear
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-0.5">
              {imageResults.map((img) => {
                const isCurrent = config.imageUrl === img.highResUrl;
                return (
                  <div
                    key={img.id}
                    className={`group relative rounded-lg overflow-hidden border transition-all ${
                      isCurrent
                        ? 'border-amber-500 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 hover:border-neutral-600'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          imageUrl: img.highResUrl,
                          imageScale: 1,
                          imageX: 0,
                          imageY: 0,
                          layers: ensureBgLayer(prev.layers),
                          activeLayerId: 'layer-bg',
                          selectedLayerIds: ['layer-bg'],
                        }))
                      }
                      title={`${img.title} (Set as Base Artwork)`}
                      className="w-full block text-left"
                    >
                      <img
                        src={img.thumbUrl}
                        alt={img.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          const el = e.currentTarget;
                          if (img.fallbackUrl && el.dataset.retried !== '1') {
                            el.dataset.retried = '1';
                            el.src = img.fallbackUrl;
                          } else {
                            setImageResults((prev) => prev.filter((item) => item.id !== img.id));
                          }
                        }}
                        className="w-full aspect-square object-cover bg-neutral-900 group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="bg-neutral-950/90 px-1.5 py-1">
                        <div className="text-[9px] font-semibold text-neutral-200 truncate">
                          {img.title}
                        </div>
                        <div className="text-[8px] text-neutral-400 truncate">
                          {img.subtitle}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddSampleAsLayer(img.highResUrl, img.title)}
                      title="Add as Image Layer"
                      className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-neutral-950/90 hover:bg-amber-500 text-amber-300 hover:text-neutral-950 text-[9px] font-bold border border-amber-500/40 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      +Layer
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* SECTION 1C: ALBUM COVER SEARCH */}
      <div className="pt-4 border-t border-neutral-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Disc3 className="w-3.5 h-3.5 text-amber-400" />
            <span>Album Cover Search</span>
          </label>
          <span className="text-[10px] text-neutral-500 font-mono">1400px HD</span>
        </div>
        <p className="text-xs text-neutral-400">
          Search any album or artist and click a cover to set as artwork or +Layer.
        </p>

        <form onSubmit={handleSearchAlbums} className="flex gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={albumQuery}
              onChange={(e) => setAlbumQuery(e.target.value)}
              placeholder="Album or artist name..."
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500/60 rounded-xl pl-8 pr-2.5 py-2 text-xs text-neutral-100 placeholder:text-neutral-500 outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={albumLoading || !albumQuery.trim()}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-neutral-950 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
          >
            {albumLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            <span>Search</span>
          </button>
        </form>

        {albumError && (
          <div className="p-2 rounded-lg bg-red-950/50 border border-red-800/60 text-[11px] text-red-300">
            {albumError}
          </div>
        )}

        {hasSearchedAlbums && !albumLoading && !albumError && albumResults.length === 0 && (
          <div className="p-3 rounded-xl bg-neutral-900/70 border border-neutral-800 text-center text-xs text-neutral-400">
            No album covers found for "{albumQuery}". Try another album or artist name.
          </div>
        )}

        {albumResults.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-neutral-400">
              <span>{albumResults.length} album covers found</span>
              <button
                type="button"
                onClick={() => {
                  setAlbumResults([]);
                  setHasSearchedAlbums(false);
                  setAlbumQuery('');
                }}
                className="text-neutral-500 hover:text-neutral-300"
              >
                Clear
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-0.5">
              {albumResults.map((alb) => {
                const isCurrent = config.imageUrl === alb.highResUrl;
                return (
                  <div
                    key={alb.collectionId}
                    className={`group relative rounded-lg overflow-hidden border transition-all ${
                      isCurrent
                        ? 'border-amber-500 ring-2 ring-amber-500/30'
                        : 'border-neutral-800 hover:border-neutral-600'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          imageUrl: alb.highResUrl,
                          imageScale: 1,
                          imageX: 0,
                          imageY: 0,
                          layers: ensureBgLayer(prev.layers),
                          activeLayerId: 'layer-bg',
                          selectedLayerIds: ['layer-bg'],
                        }))
                      }
                      title={`${alb.collectionName} — ${alb.artistName} (Set as Base Artwork)`}
                      className="w-full block text-left"
                    >
                      <img
                        src={alb.thumbUrl}
                        alt={`${alb.collectionName} by ${alb.artistName}`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          const el = e.currentTarget;
                          if (alb.fallbackUrl && el.dataset.retried !== '1') {
                            el.dataset.retried = '1';
                            el.src = alb.fallbackUrl;
                          } else {
                            setAlbumResults((prev) =>
                              prev.filter((item) => item.collectionId !== alb.collectionId)
                            );
                          }
                        }}
                        className="w-full aspect-square object-cover bg-neutral-900 group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="bg-neutral-950/90 px-1.5 py-1">
                        <div className="text-[9px] font-semibold text-neutral-200 truncate">
                          {alb.collectionName}
                        </div>
                        <div className="text-[8px] text-neutral-400 truncate flex items-center justify-between gap-1">
                          <span className="truncate">{alb.artistName}</span>
                          {alb.releaseType && (
                            <span className="text-[7.5px] px-1 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono shrink-0">
                              {alb.releaseType}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAddSampleAsLayer(
                          alb.highResUrl,
                          `${alb.artistName} - ${alb.collectionName}`
                        )
                      }
                      title="Add Cover as Image Layer"
                      className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-neutral-950/90 hover:bg-amber-500 text-amber-300 hover:text-neutral-950 text-[9px] font-bold border border-amber-500/40 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      +Layer
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: BACKGROUND ZOOM IN / ZOOM OUT & PAN */}
      <div className="pt-4 border-t border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            <span>Background Zoom &amp; Position</span>
          </label>
          <button
            disabled={isBgLocked}
            onClick={handleResetFit}
            className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 disabled:opacity-40"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-neutral-300 mb-1.5">
            <span>Background Zoom</span>
            <div className="flex items-center gap-1">
              <button
                disabled={isBgLocked}
                onClick={() => adjustBgZoom(-0.1)}
                className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 flex items-center gap-1 text-[11px] disabled:opacity-40"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
                <span>Out</span>
              </button>
              <button
                disabled={isBgLocked}
                onClick={() => onChangeConfig((prev) => ({ ...prev, imageScale: 1 }))}
                className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-mono text-amber-300 border border-neutral-700 disabled:opacity-40"
                title="Reset Zoom to 100%"
              >
                {Math.round(config.imageScale * 100)}%
              </button>
              <button
                disabled={isBgLocked}
                onClick={() => adjustBgZoom(0.1)}
                className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 flex items-center gap-1 text-[11px] disabled:opacity-40"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>In</span>
              </button>
            </div>
          </div>
          <input
            type="range"
            min="0.3"
            max="4"
            step="0.05"
            disabled={isBgLocked}
            value={config.imageScale}
            onChange={(e) =>
              onChangeConfig((prev) => ({ ...prev, imageScale: parseFloat(e.target.value) }))
            }
            className="w-full accent-amber-500 disabled:opacity-40"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs text-neutral-400 mb-1">
            <span>Horizontal Position (X)</span>
            <span className="font-mono text-neutral-200">{Math.round(config.imageX)}%</span>
          </div>
          <input
            type="range"
            min="-100"
            max="100"
            step="1"
            disabled={isBgLocked}
            value={config.imageX}
            onChange={(e) =>
              onChangeConfig((prev) => ({ ...prev, imageX: parseInt(e.target.value) }))
            }
            className="w-full accent-amber-500 disabled:opacity-40"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs text-neutral-400 mb-1">
            <span>Vertical Position (Y)</span>
            <span className="font-mono text-neutral-200">{Math.round(config.imageY)}%</span>
          </div>
          <input
            type="range"
            min="-100"
            max="100"
            step="1"
            disabled={isBgLocked}
            value={config.imageY}
            onChange={(e) =>
              onChangeConfig((prev) => ({ ...prev, imageY: parseInt(e.target.value) }))
            }
            className="w-full accent-amber-500 disabled:opacity-40"
          />
        </div>
      </div>

      {/* SECTION 3: CURATED SAMPLE PHOTOS */}
      <div className="pt-4 border-t border-neutral-800">
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5 mb-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Curated Aesthetic Photos</span>
        </label>
        <p className="text-xs text-neutral-400 mb-2.5">
          Click photo to set as Base Background, or click +Layer to add on top.
        </p>

        <div className="grid grid-cols-3 gap-2">
          {SAMPLE_IMAGES.map((img) => {
            const isCurrent = config.imageUrl === img.url;
            return (
              <div
                key={img.id}
                className={`group relative rounded-lg overflow-hidden border transition-all ${
                  isCurrent
                    ? 'border-amber-500 ring-2 ring-amber-500/30'
                    : 'border-neutral-800 hover:border-neutral-600'
                }`}
              >
                <button
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      imageUrl: img.url,
                      imageScale: 1,
                      imageX: 0,
                      imageY: 0,
                      layers: ensureBgLayer(prev.layers),
                      activeLayerId: 'layer-bg',
                      selectedLayerIds: ['layer-bg'],
                    }))
                  }
                  className="w-full block text-left"
                >
                  <img
                    src={img.url}
                    alt={img.name}
                    className="w-full h-16 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-neutral-950/80 p-1 text-[9px] text-neutral-300 truncate">
                    {img.name}
                  </div>
                </button>
                <button
                  onClick={() => handleAddSampleAsLayer(img.url, img.name)}
                  title="Add as Image Layer"
                  className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-neutral-950/85 hover:bg-amber-500 text-amber-300 hover:text-neutral-950 text-[9px] font-bold border border-amber-500/40 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  +Layer
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 4: IMAGE FIT & RATIO */}
      <div className="pt-4 border-t border-neutral-800 space-y-3">
        <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 block mb-1">
          Background Photo Aspect Ratio Mode
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onChangeConfig((prev) => ({ ...prev, imageFit: 'contain' }))}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              config.imageFit === 'contain'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-xs'
                : 'bg-neutral-800/60 text-neutral-300 border-neutral-700/80 hover:bg-neutral-800'
            }`}
          >
            <div className="text-xs font-bold">Fit Photo (Never Crop)</div>
            <div className="text-[10px] text-neutral-400 mt-0.5">
              100% of original photo is preserved without cropping.
            </div>
          </button>

          <button
            onClick={() => onChangeConfig((prev) => ({ ...prev, imageFit: 'cover' }))}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              config.imageFit === 'cover'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-xs'
                : 'bg-neutral-800/60 text-neutral-300 border-neutral-700/80 hover:bg-neutral-800'
            }`}
          >
            <div className="text-xs font-bold">Fill Canvas (Cover)</div>
            <div className="text-[10px] text-neutral-400 mt-0.5">
              Fills entire poster canvas, crops outer edges.
            </div>
          </button>
        </div>

        {config.imageFit === 'contain' && (
          <div className="p-2.5 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-1.5">
            <label className="block text-[11px] text-neutral-300 font-medium">
              When Photo &amp; Canvas Aspect Ratios Differ:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onChangeConfig((prev) => ({ ...prev, backdropFill: 'blur-image' }))}
                className={`py-1.5 px-2 rounded-lg text-xs font-medium border transition-all ${
                  config.backdropFill === 'blur-image'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    : 'bg-neutral-850 text-neutral-400 border-neutral-700'
                }`}
              >
                Ambient Blur Fill
              </button>
              <button
                onClick={() => onChangeConfig((prev) => ({ ...prev, backdropFill: 'solid-color' }))}
                className={`py-1.5 px-2 rounded-lg text-xs font-medium border transition-all ${
                  config.backdropFill === 'solid-color'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    : 'bg-neutral-850 text-neutral-400 border-neutral-700'
                }`}
              >
                Solid Canvas Color
              </button>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 5: ARTISTIC PHOTO FILTERS */}
      <div className="pt-4 border-t border-neutral-800">
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 block mb-2">
          Color Filter &amp; Grading
        </label>
        <div className="grid grid-cols-2 gap-2">
          {filters.map((f) => {
            const isSelected = config.imageFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => onChangeConfig((prev) => ({ ...prev, imageFilter: f.id }))}
                className={`py-2 px-3 text-xs rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                    : 'bg-neutral-800/60 text-neutral-300 border-neutral-700/80 hover:bg-neutral-800'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
