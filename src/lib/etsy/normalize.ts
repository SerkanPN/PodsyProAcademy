import type {
  EtsyListingImage,
  EtsyListingPropertyItem,
  EtsyListingTranslationItem,
  EtsyReviewItem,
  EtsyReviewsSummary,
  EtsySearchListing,
  EtsySearchShop,
  EtsyShippingSummary,
  EtsyShopSectionItem,
  EtsyVariationImageItem,
} from '@/components/etsy/EtsyShellTypes';

export interface RawEtsyImage {
  listing_image_id?: number;
  url_fullxfull?: string;
  url_570xN?: string;
  url_170x135?: string;
  url_75x75?: string;
  rank?: number;
  full_width?: number;
  full_height?: number;
  hex_code?: string | null;
  alt_text?: string | null;
  hue?: number | null;
  saturation?: number | null;
  brightness?: number | null;
  is_black_and_white?: boolean;
}

export interface RawEtsyVideo {
  video_id?: number;
  thumbnail_url?: string;
  video_url?: string;
  width?: number;
  height?: number;
}

export interface RawEtsyReview {
  shop_id?: number;
  listing_id?: number;
  transaction_id?: number;
  rating?: number;
  review?: string | null;
  language?: string | null;
  image_url_fullxfull?: string | null;
  create_timestamp?: number | null;
  created_timestamp?: number | null;
}

export interface RawEtsyTranslation {
  language?: string;
  title?: string | null;
  description?: string | null;
  tags?: string[] | null;
}

export interface RawEtsyShippingProfile {
  shipping_profile_id?: number;
  title?: string | null;
  origin_country_iso?: string | null;
  origin_postal_code?: string | null;
  min_processing_days?: number | null;
  max_processing_days?: number | null;
  processing_days_display_label?: string | null;
  profile_type?: string | null;
  is_deleted?: boolean;
}

export interface RawEtsyShop {
  shop_id?: number;
  shop_name?: string;
  title?: string | null;
  url?: string | null;
  icon_url_fullxfull?: string | null;
  transaction_sold_count?: number;
  listing_active_count?: number;
  digital_listing_count?: number;
  review_count?: number;
  review_average?: number;
  currency_code?: string;
  num_favorers?: number;
  city?: string | null;
  country_iso?: string | null;
  languages?: string[];
  create_date?: number | null;
  created_timestamp?: number | null;
  update_date?: number | null;
  updated_timestamp?: number | null;
  announcement?: string | null;
  sale_message?: string | null;
  digital_sale_message?: string | null;
  policy_welcome?: string | null;
  policy_payment?: string | null;
  policy_shipping?: string | null;
  policy_refunds?: string | null;
  policy_additional?: string | null;
  policy_privacy?: string | null;
  is_vacation?: boolean;
  vacation_message?: string | null;
  accepts_custom_requests?: boolean;
  is_shop_us_based?: boolean;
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
  shop_section_id?: number | null;
  shipping_profile_id?: number | null;
  return_policy_id?: number | null;
  language?: string | null;
  url?: string;
  shop_id?: number;
  Shop?: RawEtsyShop;
  shop?: RawEtsyShop;
  Images?: RawEtsyImage[];
  images?: RawEtsyImage[];
  Videos?: RawEtsyVideo[];
  videos?: RawEtsyVideo[];
  Translations?: RawEtsyTranslation[] | { results?: RawEtsyTranslation[] };
  translations?: RawEtsyTranslation[];
  Shipping?: RawEtsyShippingProfile;
  shipping_profile?: RawEtsyShippingProfile;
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

export function normalizeImages(rawImgs: RawEtsyImage[]): EtsyListingImage[] {
  const sortedImgs = [...rawImgs].sort((a, b) => Number(a.rank || 99) - Number(b.rank || 99));
  return sortedImgs
    .map((img) => ({
      listing_image_id: typeof img.listing_image_id === 'number' ? img.listing_image_id : null,
      url_full: img.url_fullxfull || img.url_570xN || img.url_170x135 || '',
      url_570: img.url_570xN || img.url_fullxfull || img.url_170x135 || '',
      url_thumb: img.url_170x135 || img.url_75x75 || img.url_570xN || '',
      width: img.full_width ?? null,
      height: img.full_height ?? null,
      hex_code: img.hex_code ? (img.hex_code.startsWith('#') ? img.hex_code : `#${img.hex_code}`) : null,
      alt_text: img.alt_text || null,
      hue: typeof img.hue === 'number' ? img.hue : null,
      saturation: typeof img.saturation === 'number' ? img.saturation : null,
      brightness: typeof img.brightness === 'number' ? img.brightness : null,
      is_black_and_white: Boolean(img.is_black_and_white),
      rank: typeof img.rank === 'number' ? img.rank : null,
    }))
    .filter((img) => Boolean(img.url_570 || img.url_full));
}

export function normalizeReviews(rawReviews: RawEtsyReview[]): {
  reviews: EtsyReviewItem[];
  summary: EtsyReviewsSummary;
} {
  const reviews: EtsyReviewItem[] = rawReviews
    .filter((r) => typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 5)
    .map((r) => ({
      rating: Math.max(1, Math.min(5, Math.round(Number(r.rating || 5)))),
      review: String(r.review || '').trim(),
      language: r.language || null,
      image_url_fullxfull: r.image_url_fullxfull || null,
      listing_id: typeof r.listing_id === 'number' ? r.listing_id : null,
      shop_id: typeof r.shop_id === 'number' ? r.shop_id : null,
      transaction_id: typeof r.transaction_id === 'number' ? r.transaction_id : null,
      created_timestamp: r.created_timestamp ?? r.create_timestamp ?? null,
    }));

  const dist = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
  const langMap = new Map<string, number>();
  let sum = 0;
  let withPhoto = 0;

  for (const r of reviews) {
    sum += r.rating;
    const key = String(r.rating) as '1' | '2' | '3' | '4' | '5';
    dist[key] += 1;
    if (r.image_url_fullxfull) withPhoto += 1;
    if (r.language) {
      const code = r.language.toLowerCase();
      langMap.set(code, (langMap.get(code) || 0) + 1);
    }
  }

  return {
    reviews,
    summary: {
      total: reviews.length,
      average: reviews.length > 0 ? Math.round((sum / reviews.length) * 100) / 100 : 0,
      distribution: dist,
      with_photo: withPhoto,
      languages: Array.from(langMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([language, count]) => ({ language, count })),
    },
  };
}

export function normalizeListingProperties(rawProps: unknown): EtsyListingPropertyItem[] {
  const arr = Array.isArray(rawProps) ? rawProps : [];
  const out: EtsyListingPropertyItem[] = [];
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const propId = Number(rec.property_id || 0);
    const propName = String(rec.property_name || '').trim();
    const rawVals = Array.isArray(rec.values) ? rec.values.map(String).filter(Boolean) : [];
    if (!propName || rawVals.length === 0) continue;
    out.push({
      property_id: propId,
      property_name: propName,
      scale_name: rec.scale_name ? String(rec.scale_name) : null,
      values: rawVals,
    });
  }
  return out;
}

export function normalizeVariationImages(rawVars: unknown): EtsyVariationImageItem[] {
  const arr = Array.isArray(rawVars) ? rawVars : [];
  const out: EtsyVariationImageItem[] = [];
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const imageId = Number(rec.image_id || 0);
    if (!imageId) continue;
    out.push({
      property_id: Number(rec.property_id || 0),
      value_id: Number(rec.value_id || 0),
      value: rec.value ? String(rec.value) : null,
      image_id: imageId,
    });
  }
  return out;
}

export function normalizeShopSections(rawSections: unknown): EtsyShopSectionItem[] {
  const arr = Array.isArray(rawSections) ? rawSections : [];
  return arr
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .map((s) => ({
      shop_section_id: Number(s.shop_section_id || 0),
      title: String(s.title || '').trim(),
      rank: typeof s.rank === 'number' ? s.rank : undefined,
      active_listing_count: Number(s.active_listing_count || 0),
    }))
    .filter((s) => s.shop_section_id > 0 && s.title);
}

export function normalizeShippingSummary(
  raw?: RawEtsyShippingProfile | null
): EtsyShippingSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  return {
    shipping_profile_id: typeof raw.shipping_profile_id === 'number' ? raw.shipping_profile_id : null,
    title: raw.title || null,
    origin_country_iso: raw.origin_country_iso || null,
    origin_postal_code: raw.origin_postal_code || null,
    min_processing_days: typeof raw.min_processing_days === 'number' ? raw.min_processing_days : null,
    max_processing_days: typeof raw.max_processing_days === 'number' ? raw.max_processing_days : null,
    processing_days_display_label: raw.processing_days_display_label || null,
    profile_type: raw.profile_type || null,
    is_deleted: Boolean(raw.is_deleted),
  };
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
    digital_listing_count:
      typeof raw.digital_listing_count === 'number' ? raw.digital_listing_count : undefined,
    review_count: Number(raw.review_count || 0),
    review_average: Number(raw.review_average || 0),
    currency_code: String(raw.currency_code || 'USD'),
    num_favorers: typeof raw.num_favorers === 'number' ? raw.num_favorers : undefined,
    city: raw.city || null,
    country_iso: raw.country_iso || null,
    languages: Array.isArray(raw.languages) ? raw.languages.map(String).filter(Boolean) : undefined,
    created_timestamp: raw.created_timestamp ?? raw.create_date ?? null,
    updated_timestamp: raw.updated_timestamp ?? raw.update_date ?? null,
    announcement: raw.announcement || null,
    sale_message: raw.sale_message || null,
    digital_sale_message: raw.digital_sale_message || null,
    policy_welcome: raw.policy_welcome || null,
    policy_payment: raw.policy_payment || null,
    policy_shipping: raw.policy_shipping || null,
    policy_refunds: raw.policy_refunds || null,
    policy_additional: raw.policy_additional || null,
    policy_privacy: raw.policy_privacy || null,
    is_vacation: Boolean(raw.is_vacation),
    vacation_message: raw.vacation_message || null,
    accepts_custom_requests: Boolean(raw.accepts_custom_requests),
    is_shop_us_based: Boolean(raw.is_shop_us_based),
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
  const images = normalizeImages(rawImgs);

  const rawVideos = Array.isArray(raw.Videos)
    ? raw.Videos
    : Array.isArray(raw.videos)
      ? raw.videos
      : [];
  const videos = rawVideos
    .filter((v) => Boolean(v.video_url || v.thumbnail_url))
    .map((v) => ({
      video_id: typeof v.video_id === 'number' ? v.video_id : null,
      video_url: v.video_url || null,
      thumbnail_url: v.thumbnail_url || null,
      width: typeof v.width === 'number' ? v.width : null,
      height: typeof v.height === 'number' ? v.height : null,
    }));

  const rawTranslations = Array.isArray(raw.Translations)
    ? raw.Translations
    : Array.isArray(raw.translations)
      ? raw.translations
      : raw.Translations && typeof raw.Translations === 'object' && Array.isArray(raw.Translations.results)
        ? raw.Translations.results
        : [];
  const translations: EtsyListingTranslationItem[] = rawTranslations
    .filter((tr) => Boolean(tr && tr.language))
    .map((tr) => ({
      language: String(tr.language),
      title: tr.title || null,
      description: tr.description ? tr.description.slice(0, 800) : null,
      tags: Array.isArray(tr.tags) ? tr.tags.map(String).filter(Boolean) : undefined,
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
  const shopCreatedTs =
    shopRaw?.created_timestamp ?? shopRaw?.create_date ?? fallbackShop?.created_timestamp ?? null;
  const shopAgeDays =
    shopCreatedTs && shopCreatedTs > 0
      ? Math.max(1, Math.floor((nowSec - shopCreatedTs) / 86400))
      : null;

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
    featured_rank: typeof raw.featured_rank === 'number' ? raw.featured_rank : null,
    shop_section_id: typeof raw.shop_section_id === 'number' ? raw.shop_section_id : null,
    shipping_profile_id: typeof raw.shipping_profile_id === 'number' ? raw.shipping_profile_id : null,
    return_policy_id: typeof raw.return_policy_id === 'number' ? raw.return_policy_id : null,
    language: raw.language || null,
    url: String(raw.url || (listingId ? `https://www.etsy.com/listing/${listingId}` : 'https://www.etsy.com')),
    image_url: images[0]?.url_570 || images[0]?.url_full || null,
    images,
    videos,
    translations: translations.length > 0 ? translations : undefined,
    shipping: normalizeShippingSummary(raw.Shipping || raw.shipping_profile),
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
    shop_created_timestamp: shopCreatedTs,
    shop_age_days: shopAgeDays,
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
