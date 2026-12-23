import type { EtsySearchListing, EtsySearchShop } from '@/components/etsy/EtsyShellTypes';

export interface RawEtsyImage {
  listing_image_id?: number;
  url_fullxfull?: string;
  url_570xN?: string;
  url_170x135?: string;
  url_75x75?: string;
  rank?: number;
  full_width?: number;
  full_height?: number;
}

export interface RawEtsyVideo {
  video_id?: number;
  thumbnail_url?: string;
  video_url?: string;
  width?: number;
  height?: number;
}

export interface RawEtsyShop {
  shop_id?: number;
  shop_name?: string;
  title?: string | null;
  url?: string | null;
  icon_url_fullxfull?: string | null;
  transaction_sold_count?: number;
  listing_active_count?: number;
  review_count?: number;
  review_average?: number;
  currency_code?: string;
  num_favorers?: number;
  city?: string | null;
  country_iso?: string | null;
  create_date?: number | null;
  created_timestamp?: number | null;
  announcement?: string | null;
  is_vacation?: boolean;
  sale_message?: string | null;
}

export interface RawEtsyListing {
  listing_id?: number;
  title?: string;
  description?: string;
  state?: string;
  price?: { amount?: number; divisor?: number; currency_code?: string };
  views?: number;
  num_favorers?: number;
  quantity?: number;
  listing_type?: string;
  tags?: string[];
  materials?: string[];
  taxonomy_id?: number | null;
  who_made?: string | null;
  when_made?: string | null;
  is_customizable?: boolean;
  is_personalizable?: boolean;
  has_variations?: boolean;
  should_auto_renew?: boolean;
  is_supply?: boolean;
  processing_min?: number | null;
  processing_max?: number | null;
  featured_rank?: number | null;
  url?: string;
  shop_id?: number;
  Shop?: RawEtsyShop;
  shop?: RawEtsyShop;
  Images?: RawEtsyImage[];
  images?: RawEtsyImage[];
  Videos?: RawEtsyVideo[];
  videos?: RawEtsyVideo[];
  creation_timestamp?: number | null;
  original_creation_timestamp?: number | null;
  last_modified_timestamp?: number | null;
  ending_timestamp?: number | null;
}

export interface EtsyAnalysisSummary {
  sample_size: number;
  digital_count: number;
  physical_count: number;
  avg_price: number;
  min_price: number;
  max_price: number;
  avg_views: number;
  avg_favs: number;
  avg_fav_rate: number;
  total_views: number;
  total_favs: number;
  top_tags: Array<{ tag: string; count: number }>;
  top_shops: Array<{ shop_name: string; shop_id: number | null; count: number; avg_price: number }>;
}

export function isDigitalListingType(listingType?: string | null): boolean {
  const t = String(listingType || '').toLowerCase();
  return t === 'download' || t === 'digital' || t === 'both';
}

export function normalizeShop(raw: RawEtsyShop): EtsySearchShop {
  const shopName = String(raw.shop_name || '');
  return {
    shop_id: Number(raw.shop_id || 0),
    shop_name: shopName,
    title: raw.title || null,
    url: raw.url || (shopName ? `https://www.etsy.com/shop/${encodeURIComponent(shopName)}` : null),
    icon_url: raw.icon_url_fullxfull || null,
    transaction_sold_count: Number(raw.transaction_sold_count || 0),
    listing_active_count: Number(raw.listing_active_count || 0),
    review_count: Number(raw.review_count || 0),
    review_average: Number(raw.review_average || 0),
    currency_code: String(raw.currency_code || 'USD'),
    num_favorers: typeof raw.num_favorers === 'number' ? raw.num_favorers : undefined,
    city: raw.city || null,
    country_iso: raw.country_iso || null,
    created_timestamp: raw.created_timestamp ?? raw.create_date ?? null,
    announcement: raw.announcement || null,
    is_vacation: Boolean(raw.is_vacation),
  };
}

export function normalizeListing(
  raw: RawEtsyListing,
  fallbackShop?: Partial<EtsySearchShop>
): EtsySearchListing {
  const divisor = raw.price?.divisor || 100;
  const priceVal = raw.price?.amount ? Math.round((raw.price.amount / divisor) * 100) / 100 : 0;

  const rawImgs = Array.isArray(raw.Images)
    ? raw.Images
    : Array.isArray(raw.images)
      ? raw.images
      : [];
  const sortedImgs = [...rawImgs].sort((a, b) => Number(a.rank || 99) - Number(b.rank || 99));
  const images = sortedImgs
    .map((img) => ({
      url_full: img.url_fullxfull || img.url_570xN || img.url_170x135 || '',
      url_570: img.url_570xN || img.url_fullxfull || img.url_170x135 || '',
      url_thumb: img.url_170x135 || img.url_75x75 || img.url_570xN || '',
      width: img.full_width ?? null,
      height: img.full_height ?? null,
    }))
    .filter((img) => Boolean(img.url_570 || img.url_full));

  const rawVideos = Array.isArray(raw.Videos)
    ? raw.Videos
    : Array.isArray(raw.videos)
      ? raw.videos
      : [];
  const videos = rawVideos
    .filter((v) => Boolean(v.video_url || v.thumbnail_url))
    .map((v) => ({
      video_url: v.video_url || null,
      thumbnail_url: v.thumbnail_url || null,
    }));

  const shopRaw = raw.Shop || raw.shop;
  const listingType = String(raw.listing_type || 'physical').toLowerCase();
  const isDigital = isDigitalListingType(listingType);
  const views = Number(raw.views || 0);
  const favs = Number(raw.num_favorers || 0);
  const creationTs = raw.original_creation_timestamp ?? raw.creation_timestamp ?? null;
  const nowSec = Math.floor(Date.now() / 1000);
  const ageDays =
    creationTs && creationTs > 0 ? Math.max(1, Math.floor((nowSec - creationTs) / 86400)) : null;

  const favRate = views > 0 ? Math.round((favs / views) * 10000) / 100 : 0;
  const viewsPerDay = ageDays ? Math.round((views / ageDays) * 10) / 10 : null;
  const favsPerDay = ageDays ? Math.round((favs / ageDays) * 100) / 100 : null;

  const tags = Array.isArray(raw.tags) ? raw.tags.map(String).filter(Boolean) : [];
  const materials = Array.isArray(raw.materials) ? raw.materials.map(String).filter(Boolean) : [];
  const listingId = Number(raw.listing_id || 0);
  const title = String(raw.title || '');

  return {
    listing_id: listingId,
    title,
    description: String(raw.description || ''),
    state: raw.state ? String(raw.state) : undefined,
    price: priceVal,
    currency_code: String(raw.price?.currency_code || 'USD'),
    views,
    num_favorers: favs,
    quantity: Number(raw.quantity || 0),
    listing_type: listingType,
    is_digital: isDigital,
    tags,
    materials,
    taxonomy_id: typeof raw.taxonomy_id === 'number' ? raw.taxonomy_id : null,
    who_made: raw.who_made || null,
    when_made: raw.when_made || null,
    is_customizable: Boolean(raw.is_customizable),
    is_personalizable: Boolean(raw.is_personalizable),
    has_variations: Boolean(raw.has_variations),
    should_auto_renew: Boolean(raw.should_auto_renew),
    is_supply: Boolean(raw.is_supply),
    processing_min: typeof raw.processing_min === 'number' ? raw.processing_min : null,
    processing_max: typeof raw.processing_max === 'number' ? raw.processing_max : null,
    url: String(raw.url || (listingId ? `https://www.etsy.com/listing/${listingId}` : 'https://www.etsy.com')),
    image_url: images[0]?.url_570 || images[0]?.url_full || null,
    images,
    videos,
    shop_id: shopRaw?.shop_id ?? raw.shop_id ?? fallbackShop?.shop_id ?? null,
    shop_name: shopRaw?.shop_name ?? fallbackShop?.shop_name ?? null,
    shop_url:
      shopRaw?.url ??
      fallbackShop?.url ??
      (shopRaw?.shop_name ? `https://www.etsy.com/shop/${encodeURIComponent(shopRaw.shop_name)}` : null),
    shop_icon_url: shopRaw?.icon_url_fullxfull ?? fallbackShop?.icon_url ?? null,
    shop_sales:
      typeof shopRaw?.transaction_sold_count === 'number'
        ? shopRaw.transaction_sold_count
        : fallbackShop?.transaction_sold_count ?? null,
    shop_active_listings:
      typeof shopRaw?.listing_active_count === 'number'
        ? shopRaw.listing_active_count
        : fallbackShop?.listing_active_count ?? null,
    shop_review_count:
      typeof shopRaw?.review_count === 'number'
        ? shopRaw.review_count
        : fallbackShop?.review_count ?? null,
    shop_review_average:
      typeof shopRaw?.review_average === 'number'
        ? shopRaw.review_average
        : fallbackShop?.review_average ?? null,
    creation_timestamp: creationTs,
    last_modified_timestamp: raw.last_modified_timestamp ?? null,
    ending_timestamp: raw.ending_timestamp ?? null,
    fav_rate: favRate,
    listing_age_days: ageDays,
    views_per_day: viewsPerDay,
    favs_per_day: favsPerDay,
    title_length: title.length,
    tag_count: tags.length,
  };
}

export function computeAnalysisSummary(listings: EtsySearchListing[]): EtsyAnalysisSummary {
  const n = listings.length;
  if (n === 0) {
    return {
      sample_size: 0,
      digital_count: 0,
      physical_count: 0,
      avg_price: 0,
      min_price: 0,
      max_price: 0,
      avg_views: 0,
      avg_favs: 0,
      avg_fav_rate: 0,
      total_views: 0,
      total_favs: 0,
      top_tags: [],
      top_shops: [],
    };
  }

  let digitalCount = 0;
  let physicalCount = 0;
  let priceSum = 0;
  let minPrice = Infinity;
  let maxPrice = 0;
  let totalViews = 0;
  let totalFavs = 0;
  let favRateSum = 0;
  const tagMap = new Map<string, number>();
  const shopMap = new Map<string, { shop_id: number | null; count: number; priceSum: number }>();

  for (const item of listings) {
    if (item.is_digital || isDigitalListingType(item.listing_type)) {
      digitalCount += 1;
    } else {
      physicalCount += 1;
    }
    priceSum += item.price;
    if (item.price > 0 && item.price < minPrice) minPrice = item.price;
    if (item.price > maxPrice) maxPrice = item.price;
    totalViews += item.views;
    totalFavs += item.num_favorers;
    const rate = item.views > 0 ? (item.num_favorers / item.views) * 100 : 0;
    favRateSum += rate;

    for (const tag of item.tags) {
      const clean = tag.trim().toLowerCase();
      if (clean) tagMap.set(clean, (tagMap.get(clean) || 0) + 1);
    }

    if (item.shop_name) {
      const prev = shopMap.get(item.shop_name) || {
        shop_id: item.shop_id,
        count: 0,
        priceSum: 0,
      };
      prev.count += 1;
      prev.priceSum += item.price;
      if (!prev.shop_id && item.shop_id) prev.shop_id = item.shop_id;
      shopMap.set(item.shop_name, prev);
    }
  }

  const topTags = Array.from(tagMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([tag, count]) => ({ tag, count }));

  const topShops = Array.from(shopMap.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 10)
    .map(([shop_name, v]) => ({
      shop_name,
      shop_id: v.shop_id,
      count: v.count,
      avg_price: v.count > 0 ? Math.round((v.priceSum / v.count) * 100) / 100 : 0,
    }));

  return {
    sample_size: n,
    digital_count: digitalCount,
    physical_count: physicalCount,
    avg_price: Math.round((priceSum / n) * 100) / 100,
    min_price: minPrice === Infinity ? 0 : Math.round(minPrice * 100) / 100,
    max_price: Math.round(maxPrice * 100) / 100,
    avg_views: Math.round(totalViews / n),
    avg_favs: Math.round(totalFavs / n),
    avg_fav_rate: Math.round((favRateSum / n) * 100) / 100,
    total_views: totalViews,
    total_favs: totalFavs,
    top_tags: topTags,
    top_shops: topShops,
  };
}
