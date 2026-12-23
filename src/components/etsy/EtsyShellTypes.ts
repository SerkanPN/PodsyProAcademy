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

export interface EtsySearchListing {
  listing_id: number;
  title: string;
  description: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  quantity: number;
  listing_type: string;
  tags: string[];
  url: string;
  image_url: string | null;
  shop_id: number | null;
  shop_name: string | null;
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
}
