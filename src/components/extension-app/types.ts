export type ExtensionLocale = 'tr' | 'en' | 'id';

export type EtsyPageKind =
  | 'messages'
  | 'listing_editor'
  | 'listing'
  | 'shop'
  | 'search'
  | 'seller_orders'
  | 'seller_ads'
  | 'seller_dashboard'
  | 'idle';

export interface MessageThreadItem {
  sender: 'buyer' | 'seller' | 'unknown';
  text: string;
}

export interface EtsyPageContext {
  pageKind: EtsyPageKind;
  url: string;
  pageTitle?: string;
  sellerShopId?: number | null;
  sellerShopName?: string | null;
  // Listing page
  listingId?: number | null;
  title?: string;
  price?: number;
  currency?: string;
  shopName?: string;
  shopId?: number | null;
  views?: number;
  numFavorers?: number;
  tags?: string[];
  description?: string;
  imageUrl?: string | null;
  isDigital?: boolean;
  totalReviews?: number | null;
  itemAverage?: number | null;
  // Shop page
  totalSales?: number;
  activeListings?: number;
  reviewCount?: number | null;
  reviewAverage?: number | null;
  isSalesPublic?: boolean;
  salesUrl?: string | null;
  iconUrl?: string | null;
  // Search page
  keyword?: string;
  searchListings?: Array<{
    listingId: number;
    title: string;
    price: number;
    currency: string;
    shopName?: string;
    imageUrl?: string | null;
    url?: string;
    isDigital?: boolean;
  }>;
  // Messages page
  conversationId?: string;
  buyerName?: string;
  buyerMessage?: string;
  recentThread?: MessageThreadItem[];
  linkedOrderId?: string | null;
  linkedListingId?: number | null;
  linkedListingTitle?: string;
  hasReplyBox?: boolean;
  // Listing Editor page
  editorDetectedFields?: {
    title?: boolean;
    description?: boolean;
    tags?: boolean;
    price?: boolean;
    quantity?: boolean;
    fileInput?: boolean;
  };
  // Ads page
  adsMetrics?: {
    spend?: number;
    clicks?: number;
    views?: number;
    ordersFromAds?: number;
    revenueFromAds?: number;
    roas?: number;
    currency?: string;
  };
}

export interface SyncProgressState {
  status: 'idle' | 'running' | 'done' | 'cooldown' | 'error';
  step?: number;
  totalSteps?: number;
  stepLabel?: string;
  message?: string;
  cooldownUntil?: number | null;
  totals?: {
    orders?: number;
    listings?: number;
    stats?: number;
    finances?: number;
    reviews?: number;
    messages?: number;
    ads?: number;
  };
}

export interface PassiveSessionStats {
  enabled: boolean;
  totalCaptures: number;
  byCategory: Record<string, number>;
  lastCapturedAt?: string | null;
}

export interface ListingDraftForFill {
  id?: string;
  title: string;
  description: string;
  tags: string[];
  priceUsd: number;
  quantity: number;
  imageUrls: string[];
  altTexts?: string[];
}

export interface FillFormFieldStatus {
  field: 'title' | 'description' | 'tags' | 'price' | 'quantity' | 'images';
  ok: boolean;
  detail?: string;
}

export interface FillFormReport {
  ok: boolean;
  results: FillFormFieldStatus[];
  error?: string;
}

export interface SeoValidationSummary {
  titleChars: number;
  titleWords: number;
  titleRepeatedWords: string[];
  titleOk: boolean;
  tagCount: number;
  overlongTags: string[];
  tagsOk: boolean;
  descChars: number;
  descOk: boolean;
  hasImages: boolean;
  allReady: boolean;
}

export function validateEtsySeoDraft(draft: {
  title: string;
  description: string;
  tags: string[];
  imageUrls?: string[];
}): SeoValidationSummary {
  const cleanTitle = (draft.title || '').replace(/\s+/g, ' ').trim();
  const words = cleanTitle ? cleanTitle.split(' ') : [];
  const wordCounts = new Map<string, number>();
  for (const rawWord of words) {
    const w = rawWord.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (w.length >= 3) {
      wordCounts.set(w, (wordCounts.get(w) || 0) + 1);
    }
  }
  const titleRepeatedWords = Array.from(wordCounts.entries())
    .filter(([, count]) => count >= 3)
    .map(([word]) => word);

  const titleOk = cleanTitle.length >= 15 && cleanTitle.length <= 100 && words.length <= 14;
  const cleanTags = (draft.tags || []).map((t) => t.trim()).filter(Boolean);
  const overlongTags = cleanTags.filter((t) => t.length > 20);
  const tagsOk = cleanTags.length >= 1 && cleanTags.length <= 13 && overlongTags.length === 0;
  const descChars = (draft.description || '').trim().length;
  const descOk = descChars >= 120;
  const hasImages = Array.isArray(draft.imageUrls) && draft.imageUrls.length > 0;

  return {
    titleChars: cleanTitle.length,
    titleWords: words.length,
    titleRepeatedWords,
    titleOk,
    tagCount: cleanTags.length,
    overlongTags,
    tagsOk,
    descChars,
    descOk,
    hasImages,
    allReady: titleOk && tagsOk && descOk,
  };
}

export function normalizeListingDraftForFill(draft: ListingDraftForFill): ListingDraftForFill {
  const words = (draft.title || '').replace(/\s+/g, ' ').trim().split(' ').slice(0, 14);
  let title = '';
  for (const w of words) {
    const next = title ? `${title} ${w}` : w;
    if (next.length <= 100) title = next;
    else break;
  }
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const rawTag of draft.tags || []) {
    const t = String(rawTag || '')
      .replace(/[,;|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 20)
      .trim();
    const k = t.toLowerCase();
    if (!t || seen.has(k)) continue;
    seen.add(k);
    tags.push(t);
    if (tags.length >= 13) break;
  }

  return {
    ...draft,
    title: title || (draft.title || '').slice(0, 100).trim(),
    description: (draft.description || '').trim(),
    tags,
    priceUsd: Number.isFinite(draft.priceUsd) && draft.priceUsd >= 0 ? draft.priceUsd : 0,
    quantity: Number.isFinite(draft.quantity) && draft.quantity >= 1 ? Math.trunc(draft.quantity) : 1,
    imageUrls: (draft.imageUrls || []).filter(Boolean).slice(0, 10),
  };
}

export async function authedFetch(
  url: string,
  token: string | null,
  init?: RequestInit
): Promise<Response> {
  const headers = new Headers(init?.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init?.body && !headers.has('Content-Type') && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(url, {
    ...init,
    headers,
    cache: 'no-store',
  });
}
