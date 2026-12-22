export interface ImdbMovieResult {
  imdbId: string;
  title: string;
  year: string;
  stars: string;
  rank: number | null;
  posterUrl: string;
  proxiedPosterUrl: string;
}

interface ImdbSuggestionItem {
  id?: string;
  l?: string;
  y?: number;
  q?: string;
  qid?: string;
  s?: string;
  rank?: number;
  i?: {
    imageUrl?: string;
    width?: number;
    height?: number;
  };
}

export const ALLOWED_POSTER_HOSTS = new Set([
  'm.media-amazon.com',
  'images-na.ssl-images-amazon.com',
  'ia.media-imdb.com',
]);

const lookupCache = new Map<string, ImdbMovieResult | null>();

export function normalizePosterUrl(rawUrl: string): string {
  if (rawUrl.includes('._V1_.')) {
    return rawUrl.replace('._V1_.', '._V1_SX450_.');
  }
  return rawUrl;
}

export function toProxiedPoster(posterUrl: string): string {
  return `/api/tools/imdb/poster?url=${encodeURIComponent(posterUrl)}`;
}

function mapSuggestionToMovie(item: ImdbSuggestionItem): ImdbMovieResult | null {
  if (!item.id || !item.id.startsWith('tt') || !item.l) return null;
  const rawImg = item.i?.imageUrl || '';
  if (!rawImg) return null;
  const posterUrl = normalizePosterUrl(rawImg);
  return {
    imdbId: item.id,
    title: item.l,
    year: item.y ? String(item.y) : '',
    stars: item.s || '',
    rank: typeof item.rank === 'number' ? item.rank : null,
    posterUrl,
    proxiedPosterUrl: toProxiedPoster(posterUrl),
  };
}

export async function queryImdbSuggestion(query: string): Promise<ImdbMovieResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const isTtId = /^tt\d{5,10}$/i.test(trimmed);
  const slug = isTtId
    ? trimmed.toLowerCase()
    : trimmed
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
  if (!slug) return [];
  const prefix = isTtId ? 't' : slug[0] && /[a-z0-9]/.test(slug[0]) ? slug[0] : 'x';
  const endpoint = `https://v3.sg.media-imdb.com/suggestion/${prefix}/${encodeURIComponent(slug)}.json`;

  const response = await fetch(endpoint, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; PodsyProTopMoviesPoster/1.0)',
      Accept: 'application/json',
    },
  });
  if (!response.ok) return [];
  const data = (await response.json()) as { d?: ImdbSuggestionItem[] };
  const items = data.d || [];
  return items
    .filter((item) => {
      if (!item.id?.startsWith('tt')) return false;
      if (isTtId) return true;
      return item.qid === 'movie' || item.qid === 'tvMovie' || item.q === 'feature';
    })
    .map(mapSuggestionToMovie)
    .filter((item): item is ImdbMovieResult => item !== null);
}

export async function lookupMovieOnImdb(
  title: string,
  year?: string
): Promise<ImdbMovieResult | null> {
  const cacheKey = `${title.toLowerCase()}::${year || ''}`;
  if (lookupCache.has(cacheKey)) {
    return lookupCache.get(cacheKey) || null;
  }
  try {
    if (/^tt\d{5,10}$/i.test(title.trim())) {
      const hits = await queryImdbSuggestion(title.trim());
      const first = hits[0] || null;
      lookupCache.set(cacheKey, first);
      return first;
    }
    const withYearQuery = year ? `${title} ${year}` : title;
    let candidates = await queryImdbSuggestion(withYearQuery);
    if (candidates.length === 0 && year) {
      candidates = await queryImdbSuggestion(title);
    }
    let best: ImdbMovieResult | null = null;
    if (candidates.length > 0) {
      if (year) {
        best =
          candidates.find((c) => c.year === year) ||
          candidates.find((c) => Math.abs(Number(c.year) - Number(year)) <= 1) ||
          candidates[0];
      } else {
        best = candidates[0];
      }
    }
    lookupCache.set(cacheKey, best);
    return best;
  } catch {
    return null;
  }
}

export async function runInBatches<T, R>(
  items: T[],
  batchSize: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const slice = items.slice(i, i + batchSize);
    const batchOut = await Promise.all(slice.map(worker));
    results.push(...batchOut);
  }
  return results;
}
