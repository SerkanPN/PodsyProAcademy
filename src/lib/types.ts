export type UserRole = 'free' | 'level_1' | 'level_2' | 'level_3' | 'tools_only' | 'admin';
export type PaymentProvider = 'manual' | '2checkout' | 'payoneer' | 'stripe' | 'paypal';
export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'refunded';
export type AppLocale = 'en' | 'tr' | 'id';
export type I18nText = { en?: string; tr?: string; id?: string; [key: string]: string | undefined };
export type I18nList = { en?: string[]; tr?: string[]; id?: string[]; [key: string]: string[] | undefined };

export type AccountStatus = 'pending_payment' | 'active' | 'suspended';
export type PayoutMethod =
  | 'usdt_trc20'
  | 'usdt_bep20'
  | 'gopay'
  | 'shopeepay'
  | 'bank'
  | 'payoneer'
  | 'other';

export type ReferralEventStatus = 'pending' | 'approved' | 'paid' | 'cancelled';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  first_name?: string | null;
  last_name?: string | null;
  phone?: string;
  country?: string | null;
  city?: string | null;
  business_name?: string | null;
  website_url?: string | null;
  timezone?: string | null;
  bio?: string | null;
  notify_email_updates?: boolean;
  notify_order_alerts?: boolean;
  role: UserRole;
  account_status?: AccountStatus;
  admin_notes?: string | null;
  preferred_locale: AppLocale;
  referral_code: string;
  referred_by: string | null;
  payout_method?: PayoutMethod | null;
  payout_address?: string | null;
  payout_account_name?: string | null;
  affiliate_rate_percent?: number | null;
  terms_accepted_at?: string | null;
  privacy_accepted_at?: string | null;
  distance_sales_accepted_at?: string | null;
  rules_accepted_at?: string | null;
  consent_version?: string | null;
  consent_ip?: string | null;
  affiliate_accepted_at?: string | null;
  affiliate_terms_version?: string | null;
  last_signup_ip?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  status: 'draft' | 'published';
  category: string;
  tags: string[];
  cover_image_url: string | null;
  author_name: string;
  reading_minutes: number;
  title_i18n: I18nText;
  excerpt_i18n: I18nText;
  content_i18n: I18nText;
  meta_title_i18n: I18nText;
  meta_desc_i18n: I18nText;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReferralEvent {
  id: string;
  referrer_id: string;
  referred_user_id: string;
  plan_id: string | null;
  payment_request_id: string | null;
  order_amount?: number;
  currency?: string;
  commission_rate?: number;
  commission_amount: number;
  status: ReferralEventStatus;
  paid_at?: string | null;
  payout_note?: string | null;
  created_at: string;
}

export interface CertificateRecord {
  id: string;
  user_id: string;
  certificate_code: string;
  recipient_name: string;
  program_title: string;
  status: 'valid' | 'revoked';
  issued_by: string | null;
  issued_at: string;
  notes?: string | null;
  created_at: string;
}

export interface AnnouncementBanner {
  enabled: boolean;
  text_tr: string;
  text_en: string;
  text_id: string;
  link_url: string;
  tone: 'orange' | 'info' | 'emerald' | 'dark';
}

export interface StructuredPaymentChannels {
  usdt_network: string;
  usdt_address: string;
  usdt_note: string;
  gopay_number: string;
  gopay_name: string;
  shopeepay_number: string;
  shopeepay_name: string;
  bank_text: string;
}

export interface Plan {
  id: string;
  slug: string;
  grants_role: UserRole;
  name_i18n: I18nText;
  description_i18n: I18nText;
  features_i18n: I18nList;
  price_usd: number;
  price_try: number;
  price_idr: number;
  normal_price_usd?: number | null;
  normal_price_idr?: number | null;
  seat_limit?: number | null;
  billing_type: 'one_time' | 'monthly' | 'yearly';
  duration_days: number | null;
  is_active: boolean;
  sort_order: number;
}

export interface PaymentRequest {
  id: string;
  user_id: string;
  plan_id: string;
  provider: PaymentProvider;
  amount: number;
  currency: 'USD' | 'TRY' | 'IDR';
  reference_note: string;
  receipt_path: string | null;
  status: PaymentStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  external_tx_id: string | null;
  created_at: string;
  plans?: Pick<Plan, 'slug' | 'grants_role' | 'name_i18n'> | null;
  profiles?: (Pick<Profile, 'email' | 'full_name' | 'role'> & Partial<Pick<Profile, 'phone' | 'country' | 'city' | 'business_name' | 'account_status' | 'preferred_locale' | 'referral_code' | 'referred_by'>>) | null;
}

export interface Course {
  id: string;
  slug: string;
  required_role: UserRole[];
  title_i18n: I18nText;
  description_i18n: I18nText;
  sort_order: number;
  is_published: boolean;
}

export interface Lesson {
  id: string;
  course_id: string;
  lesson_number: number;
  slug: string;
  title_i18n: I18nText;
  summary_i18n: I18nText;
  video_path: string;
  duration_seconds: number | null;
  resource_pdf_path: string | null;
  is_free_preview: boolean;
  is_published: boolean;
  sort_order: number;
}

export type ToolCategory =
  | 'music'
  | 'movies'
  | 'travel'
  | 'gifts'
  | 'art'
  | 'planners'
  | 'other';

export interface ToolItem {
  id: string;
  slug: string;
  name_i18n: I18nText;
  description_i18n: I18nText;
  url: string;
  github_repo: string | null;
  required_role: UserRole[];
  embed_mode: 'external_sso' | 'iframe';
  icon: string;
  category?: ToolCategory;
  is_active: boolean;
  sort_order: number;
}

export interface TemplateItem {
  id: string;
  slug: string;
  title_i18n: I18nText;
  description_i18n: I18nText;
  preview_image_path: string | null;
  storage_file_path: string;
  required_role: UserRole[];
  category: string;
  is_published: boolean;
  sort_order: number;
}

export interface AffiliateLink {
  id: string;
  slug: string;
  title: string;
  description_i18n: I18nText;
  target_url: string;
  category: string;
  sort_order: number;
  is_active: boolean;
}

export type StorePlatform = 'etsy' | 'shopify' | 'amazon' | 'shopee' | 'tiktok_shop' | 'other';
export type StoreStatus = 'pending_setup' | 'active' | 'paused' | 'disconnected';

export interface UserStore {
  id: string;
  user_id: string;
  platform: StorePlatform;
  store_name: string;
  store_url: string | null;
  store_handle: string | null;
  niche: string | null;
  monthly_target_idr: number | null;
  total_sales?: number | null;
  total_revenue_usd?: number | null;
  active_listings?: number | null;
  show_on_leaderboard?: boolean | null;
  status: StoreStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  isCurrentUser: boolean;
  maskedMemberName: string;
  maskedStoreName: string;
  platform: StorePlatform;
  niche: string | null;
  totalSales: number;
  totalRevenueUsd: number;
  activeListings: number;
  assistantDaysCompleted: number;
  storeStatus: StoreStatus;
  memberRole: UserRole;
}

export interface EtsyConnectionSummary {
  id: string;
  etsy_user_id: string;
  etsy_shop_id: number;
  shop_name: string;
  shop_url: string | null;
  icon_url: string | null;
  currency_code: string;
  transaction_sold_count: number;
  review_count: number;
  review_average: number;
  listing_active_count: number;
  total_synced_revenue_usd: number;
  etsy_connection_status: 'CONNECTED' | 'NEEDS_REAUTH' | 'DISCONNECTED';
  last_synced_at: string | null;
}

export interface EtsyReceiptItem {
  id: string;
  etsy_receipt_id: number;
  status: string;
  grandtotal_amount: number;
  subtotal_amount?: number | null;
  total_shipping_cost?: number | null;
  total_tax_cost?: number | null;
  discount_amount?: number | null;
  currency: string;
  is_paid: boolean;
  is_shipped: boolean;
  buyer_country_iso: string | null;
  buyer_name?: string | null;
  city?: string | null;
  state?: string | null;
  message_from_buyer?: string | null;
  is_gift?: boolean | null;
  gift_message?: string | null;
  items_count: number;
  items_json: Array<{
    transaction_id?: number | null;
    title?: string;
    quantity?: number;
    price?: number;
    sku?: string | null;
    listing_id?: number | null;
    image_url?: string | null;
    is_digital?: boolean;
    variations?: Array<{
      formatted_name?: string;
      formatted_value?: string;
      name?: string;
      value?: string;
    }>;
  }>;
  receipt_created_at: string;
}

export interface EtsyShopListingItem {
  listing_id: number;
  shop_id: number | null;
  title: string;
  state: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  quantity: number;
  is_digital: boolean;
  tags: string[];
  url: string | null;
  image_url: string | null;
  last_seen_at?: string | null;
}

export interface EtsyShopReviewItem {
  id: string;
  review_key: string;
  listing_id: number | null;
  rating: number;
  review_text: string | null;
  language: string | null;
  image_url_fullxfull: string | null;
  review_created_at: string | null;
}

export interface EtsyFavoriteItem {
  id: string;
  item_type: 'keyword' | 'listing' | 'shop';
  item_key: string;
  title: string;
  metadata_json: Record<string, unknown>;
  created_at: string;
}

export interface EtsyPodProviderItem {
  id: string;
  provider: 'printify' | 'printful' | 'gelato' | 'custom';
  api_key_masked: string;
  shop_label: string | null;
  is_active: boolean;
  connected_at: string;
}

export interface EtsyAiHistoryItem {
  id: string;
  studio_type: 'keyword' | 'listing' | 'shop' | 'idea' | 'clone' | 'report';
  prompt: string;
  result_json: Record<string, unknown>;
  created_at: string;
}

export function pickI18n(obj: I18nText | null | undefined, locale: string, fallback = ''): string {
  if (!obj) return fallback;
  return obj[locale] || obj.en || obj.tr || obj.id || fallback;
}

export function pickI18nList(obj: I18nList | null | undefined, locale: string): string[] {
  if (!obj) return [];
  return obj[locale] || obj.en || obj.tr || obj.id || [];
}
