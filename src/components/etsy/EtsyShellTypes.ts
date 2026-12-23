export type EtsyViewKey =
  | 'dashboard'
  | 'profile'
  | 'my-favs'
  | 'my-shop'
  | 'fulfillment'
  | 'keyword-analysis'
  | 'trend-analysis'
  | 'listing-analysis'
  | 'shop-analysis'
  | 'competitor-analysis'
  | 'market-analysis'
  | 'tools-studio'
  | 'ai-mockup'
  | 'ai-listing'
  | 'ai-idea'
  | 'ai-clone'
  | 'ai-report'
  | 'academy-assistant'
  | 'academy-courses'
  | 'academy-templates'
  | 'academy-leaderboard'
  | 'academy-community'
  | 'academy-partners';

export type AiModeKey = 'listing' | 'keyword' | 'idea' | 'clone' | 'shop' | 'report';

export interface PipelineDraft {
  niche: string;
  selectedToolSlug: string | null;
  designImageDataUrl: string | null;
  mockupImageDataUrl: string | null;
  title: string;
  tags: string[];
  description: string;
  priceUsd: number;
  quantity: number;
  listingType: 'download' | 'physical';
  publishedListingId: number | null;
  publishedUrl: string | null;
}

export interface EtsyListingImage {
  url_full: string;
  url_570: string;
  url_thumb: string;
  width?: number | null;
  height?: number | null;
}

export interface EtsyListingVideo {
  video_url: string | null;
  thumbnail_url: string | null;
}

export interface EtsySearchListing {
  listing_id: number;
  title: string;
  description: string;
  state?: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  quantity: number;
  listing_type: string;
  is_digital?: boolean;
  tags: string[];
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
  url: string;
  image_url: string | null;
  images?: EtsyListingImage[];
  videos?: EtsyListingVideo[];
  shop_id: number | null;
  shop_name: string | null;
  shop_url?: string | null;
  shop_icon_url?: string | null;
  shop_sales?: number | null;
  shop_active_listings?: number | null;
  shop_review_count?: number | null;
  shop_review_average?: number | null;
  creation_timestamp?: number | null;
  last_modified_timestamp?: number | null;
  ending_timestamp?: number | null;
  fav_rate?: number;
  listing_age_days?: number | null;
  views_per_day?: number | null;
  favs_per_day?: number | null;
  title_length?: number;
  tag_count?: number;
}

export interface EtsySearchShop {
  shop_id: number;
  shop_name: string;
  title: string | null;
  url: string | null;
  icon_url: string | null;
  transaction_sold_count: number;
  listing_active_count: number;
  review_count: number;
  review_average: number;
  currency_code: string;
  num_favorers?: number;
  city?: string | null;
  country_iso?: string | null;
  created_timestamp?: number | null;
  announcement?: string | null;
  is_vacation?: boolean;
}

export type EtsyAnalysisType =
  | 'keyword'
  | 'trend'
  | 'competitor'
  | 'market'
  | 'listing'
  | 'shop'
  | 'ai';

export interface EtsyHistoryEntry {
  id: string;
  analysis_type: EtsyAnalysisType;
  query: string;
  filters_json: Record<string, unknown>;
  total_count: number;
  results_count: number;
  summary_json: Record<string, unknown>;
  created_at: string;
}
