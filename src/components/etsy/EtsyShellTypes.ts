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
  | 'winner-radar'
  | 'chrome-extension'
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
  designId?: string | null;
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
  hex_code?: string | null;
  alt_text?: string | null;
  hue?: number | null;
  saturation?: number | null;
  brightness?: number | null;
  is_black_and_white?: boolean;
  rank?: number | null;
  listing_image_id?: number | null;
}

export interface EtsyListingVideo {
  video_id?: number | null;
  video_url: string | null;
  thumbnail_url: string | null;
  width?: number | null;
  height?: number | null;
}

export interface EtsyReviewItem {
  rating: number;
  review: string;
  language?: string | null;
  image_url_fullxfull?: string | null;
  listing_id?: number | null;
  shop_id?: number | null;
  transaction_id?: number | null;
  created_timestamp?: number | null;
}

export interface EtsyReviewsSummary {
  total: number;
  average: number;
  distribution: { '5': number; '4': number; '3': number; '2': number; '1': number };
  with_photo: number;
  languages: Array<{ language: string; count: number }>;
}

export interface EtsyListingPropertyItem {
  property_id: number;
  property_name: string;
  scale_name?: string | null;
  values: string[];
}

export interface EtsyVariationImageItem {
  property_id: number;
  value_id: number;
  value?: string | null;
  image_id: number;
}

export interface EtsyListingTranslationItem {
  language: string;
  title?: string | null;
  description?: string | null;
  tags?: string[];
}

export interface EtsyShopSectionItem {
  shop_section_id: number;
  title: string;
  rank?: number;
  active_listing_count: number;
}

export interface EtsyShippingSummary {
  shipping_profile_id?: number | null;
  title?: string | null;
  origin_country_iso?: string | null;
  origin_postal_code?: string | null;
  min_processing_days?: number | null;
  max_processing_days?: number | null;
  processing_days_display_label?: string | null;
  profile_type?: string | null;
  is_deleted?: boolean;
}

export interface EtsyShopDailySnapshotItem {
  snapshot_date: string;
  transaction_sold_count: number;
  listing_active_count: number;
  digital_listing_count: number;
  inactive_listing_count: number;
  draft_listing_count: number;
  sold_out_listing_count: number;
  expired_listing_count: number;
  num_favorers: number;
  review_count: number;
  review_average: number;
  receipts_count_window: number;
  gross_revenue_usd: number;
  shipping_revenue_usd: number;
  discount_total_usd: number;
  tax_total_usd: number;
  ledger_entry_count: number;
  ledger_net_amount: number;
  ledger_fees_amount: number;
  delta_sales: number;
  delta_reviews: number;
  delta_favorers: number;
  delta_active_listings: number;
  delta_revenue_usd: number;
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
  featured_rank?: number | null;
  shop_section_id?: number | null;
  shipping_profile_id?: number | null;
  return_policy_id?: number | null;
  language?: string | null;
  url: string;
  image_url: string | null;
  images?: EtsyListingImage[];
  videos?: EtsyListingVideo[];
  properties?: EtsyListingPropertyItem[];
  variation_images?: EtsyVariationImageItem[];
  translations?: EtsyListingTranslationItem[];
  shipping?: EtsyShippingSummary | null;
  reviews?: EtsyReviewItem[];
  reviews_summary?: EtsyReviewsSummary | null;
  shop_id: number | null;
  shop_name: string | null;
  shop_url?: string | null;
  shop_icon_url?: string | null;
  shop_sales?: number | null;
  shop_active_listings?: number | null;
  shop_review_count?: number | null;
  shop_review_average?: number | null;
  shop_created_timestamp?: number | null;
  shop_age_days?: number | null;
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
  digital_listing_count?: number;
  review_count: number;
  review_average: number;
  currency_code: string;
  num_favorers?: number;
  city?: string | null;
  country_iso?: string | null;
  languages?: string[];
  created_timestamp?: number | null;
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
  sections?: EtsyShopSectionItem[];
  featured_listings?: EtsySearchListing[];
  reviews?: EtsyReviewItem[];
  reviews_summary?: EtsyReviewsSummary | null;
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
