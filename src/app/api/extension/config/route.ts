import { NextRequest, NextResponse } from 'next/server';
import {
  buildExtensionCorsHeaders,
  resolveWorkspaceUser,
} from '@/lib/etsy/extension-auth.server';
import { checkRateLimit } from '@/lib/security/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export type ExtensionSyncCategoryKey =
  | 'shop_overview'
  | 'orders'
  | 'listings'
  | 'stats'
  | 'finances'
  | 'reviews'
  | 'ads'
  | 'messages'
  | 'marketing';

export interface ExtensionRemoteConfig {
  version: string;
  updated_at: string;
  passive_rules: Array<{
    key: ExtensionSyncCategoryKey;
    url_patterns: string[];
    methods: string[];
    throttle_ms: number;
  }>;
  blocked_url_patterns: string[];
  sync_policy: {
    minDelayMs: number;
    maxDelayMs: number;
    maxPagesPerSync: number;
    circuitBreakerCooldownMs: number;
    syncEndpoints: Array<{
      key: ExtensionSyncCategoryKey;
      label?: string;
      path_template: string;
      fallback_paths?: string[];
      extra_paths?: string[];
      chain_shipments?: boolean;
      chain_analytics?: boolean;
      chain_ads_dates?: boolean;
      paginate?: {
        mode?: 'offset' | 'page';
        startPage?: number;
        pageSize: number;
        maxPages: number;
      };
    }>;
  };
  dom_selectors: {
    messages: {
      thread_container: string[];
      buyer_name: string[];
      message_bubbles: string[];
      reply_input: string[];
      order_id_links: string[];
      listing_links: string[];
    };
    listing_editor: {
      title_input: string[];
      description_input: string[];
      tag_input: string[];
      tag_add_button: string[];
      price_input: string[];
      quantity_input: string[];
      file_input: string[];
      save_or_publish_forbidden: string[];
    };
    seller_header: {
      shop_link: string[];
      shop_id_attrs: string[];
    };
  };
}

const REMOTE_CONFIG: ExtensionRemoteConfig = {
  version: '3.2.0',
  updated_at: '2027-01-02T00:00:00Z',
  passive_rules: [
    {
      key: 'shop_overview',
      url_patterns: [
        '/mission-control/shop-data',
        '/star-seller-data',
        '/search-dashboard-data',
        '/content-compliance-violations-data',
        '/dashboard/activity',
        '/activity/list',
        '/manager/nav-badge-counts',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1500,
    },
    {
      key: 'orders',
      url_patterns: [
        '/mission-control/orders/data',
        '/mission-control/orders/get-overdue-orders-count',
        '/shipments/by-order',
        '/shipping-labels/by-order',
        '/api/v3/ajax/bespoke/member/neu/specs/order',
        '/receipts',
        '/orders/search',
        '/orders/',
        '/your/orders/sold',
        '/fulfillment',
        '/shipments',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 800,
    },
    {
      key: 'listings',
      url_patterns: [
        '/listings/v3/search',
        '/listings/elasticsearch/facets',
        '/listing-manager-data',
        '/listings/manager',
        '/listings/search',
        '/listings/active',
        '/listings/draft',
        '/listings/expired',
        '/listings/inactive',
        '/listings/sold',
        '/your/shops/me/tools/listings',
        '/inventory',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1000,
    },
    {
      key: 'messages',
      url_patterns: [
        '/conversations/message-list-data',
        '/conversations/unread-tag-counts',
        '/api/v3/ajax/member/conversations',
        '/api/v3/ajax/bespoke/member/conversations',
        '/conversations',
        '/messages/',
        '/convo',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1000,
    },
    {
      key: 'stats',
      url_patterns: [
        '/shop-analytics-stats',
        '/stats/traffic-detail/',
        '/customer-insights/stats-summary',
        '/stats/inventory',
        '/marketplace-insights/',
        '/stats/',
        '/shop-stats',
        '/dashboard/stats',
        '/traffic',
        '/analytics',
        '/search-terms',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1200,
    },
    {
      key: 'finances',
      url_patterns: [
        '/payments/payment-account',
        '/payments/activity-summary',
        '/payments/monthly-statement',
        '/payments/ledger-entry-groups',
        '/finances/ledger',
        '/payment-account',
        '/ledger-entries',
        '/monthly-statement',
        '/finances/',
        '/statements',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1200,
    },
    {
      key: 'reviews',
      url_patterns: ['/reviews', '/feedback'],
      methods: ['GET', 'POST'],
      throttle_ms: 1500,
    },
    {
      key: 'ads',
      url_patterns: [
        '/etsyads',
        '/prolist/',
        '/offsite-ads-data',
        '/advertising/',
        '/promoted-listings',
        '/etsy-ads',
        '/campaigns',
        '/offsite-ads',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1200,
    },
    {
      key: 'marketing',
      url_patterns: [
        '/sales-coupons/page-data',
        '/share-and-save-data',
        '/promotions',
        '/coupons',
        '/shipping-profiles',
        '/return-policies',
        '/production-partners',
        '/sections',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1500,
    },
  ],
  blocked_url_patterns: [
    '/bank',
    '/payout',
    '/credit-card',
    '/billing-card',
    '/payment-method',
    '/password',
    '/security',
    '/two-factor',
    '/2fa',
    '/taxpayer',
    '/tax-id',
    '/ssn',
    '/identity',
    '/kyc',
    '/verify-id',
    '/signin',
    '/login',
  ],
  sync_policy: {
    minDelayMs: 700,
    maxDelayMs: 1400,
    maxPagesPerSync: 5,
    circuitBreakerCooldownMs: 900_000,
    syncEndpoints: [
      {
        key: 'shop_overview',
        label: 'Mağaza Sağlığı, Star Seller & İhlaller',
        path_template: '/api/v3/ajax/shop/{shopId}/mission-control/shop-data',
        fallback_paths: ['/your/shops/me/dashboard'],
        extra_paths: [
          '/api/v3/ajax/bespoke/shop/{shopId}/star-seller-data',
          '/api/v3/ajax/bespoke/shop/{shopId}/search-dashboard-data',
          '/api/v3/ajax/bespoke/shop/{shopId}/content-compliance-violations-data',
          '/api/v3/ajax/bespoke/shop/{shopId}/dashboard/activity',
          '/api/v3/ajax/shop/{shopId}/manager/nav-badge-counts',
        ],
      },
      {
        key: 'orders',
        label: 'Siparişler & Kargo Takibi',
        path_template:
          '/api/v3/ajax/bespoke/shop/{shopId}/mission-control/orders/data?filters%5Bbuyer_id%5D=all&filters%5Bchannel%5D=all&filters%5Bcompleted_status%5D=all&filters%5Bcompleted_date%5D=all&filters%5Bdestination%5D=all&filters%5Bship_date%5D=all&filters%5Bshipping_label_eligibility%5D=false&filters%5Bshipping_label_status%5D=all&filters%5Bhas_buyer_notes%5D=false&filters%5Bis_marked_as_gift%5D=false&filters%5Bis_personalized%5D=false&filters%5Bhas_shipping_upgrade%5D=false&filters%5Bmessage_status%5D=all&filters%5Border_state_id%5D=all&limit=20&offset={offset}&search_terms=&sort_by=order_date&sort_order=desc&objects_enabled_for_normalization%5Border_state%5D=true',
        paginate: { mode: 'offset', pageSize: 20, maxPages: 5 },
        chain_shipments: true,
        fallback_paths: [
          '/api/v3/ajax/shop/{shopId}/receipts?limit=50&offset=0&include_transactions=true',
          '/your/orders/sold?ref=seller-platform-mcnav',
        ],
        extra_paths: [
          '/api/v3/ajax/shop/{shopId}/mission-control/orders/get-overdue-orders-count',
        ],
      },
      {
        key: 'listings',
        label: 'Tüm İlanlar & Etiket Dağılımı',
        path_template:
          '/api/v3/ajax/shop/{shopId}/listings/v3/search?query=&state=active&is_retail=true&limit=40&offset={offset}&sort_field=ending_date&sort_order=descending&should_override_and_force_orm=false',
        paginate: { mode: 'offset', pageSize: 40, maxPages: 5 },
        fallback_paths: [
          '/api/v3/ajax/shop/{shopId}/listings?state=active&limit=100&offset=0',
          '/your/shops/me/tools/listings',
        ],
        extra_paths: [
          '/api/v3/ajax/bespoke/shop/{shopId}/listing-manager-data',
          '/api/v3/ajax/shop/{shopId}/listings/elasticsearch/facets?query=&state=active&is_retail=true&limit=40&offset=0&sort_field=ending_date&sort_order=descending',
          '/api/v3/ajax/shop/{shopId}/listings/v3/search?query=&state=draft&is_retail=true&limit=40&offset=0&sort_field=ending_date&sort_order=descending&should_override_and_force_orm=false',
          '/api/v3/ajax/shop/{shopId}/listings/v3/search?query=&state=inactive&is_retail=true&limit=40&offset=0&sort_field=ending_date&sort_order=descending&should_override_and_force_orm=false',
          '/api/v3/ajax/shop/{shopId}/listings/v3/search?query=&state=expired&is_retail=true&limit=40&offset=0&sort_field=ending_date&sort_order=descending&should_override_and_force_orm=false',
          '/api/v3/ajax/shop/{shopId}/listings/v3/search?query=&state=sold_out&is_retail=true&limit=40&offset=0&sort_field=ending_date&sort_order=descending&should_override_and_force_orm=false',
        ],
      },
      {
        key: 'stats',
        label: 'İstatistikler, Trafik & Arama Terimleri',
        path_template:
          '/api/v3/ajax/bespoke/shop/{shopId}/shop-analytics-stats?date_range=all_time&channel=etsy-retail&deferred_sections%5B%5D=listings&deferred_sections%5B%5D=customer_insights&deferred_sections%5B%5D=supporting',
        chain_analytics: true,
        fallback_paths: ['/your/shops/me/stats'],
        extra_paths: [
          '/api/v3/ajax/bespoke/shop/{shopId}/shop-analytics-stats?date_range=this_month&channel=etsy-retail&deferred_sections%5B%5D=listings&deferred_sections%5B%5D=customer_insights&deferred_sections%5B%5D=supporting',
          '/api/v3/ajax/bespoke/shop/{shopId}/shop-analytics-stats/listings?date_range=all_time&channel=etsy-retail&limit=20&offset=0&sort_direction=DESC&sort_by=visits&selected_listings_filter=all&currency_filter=USD&include_header=false',
          '/api/v3/ajax/bespoke/shop/{shopId}/shop-analytics-stats/listings?date_range=all_time&channel=etsy-retail&limit=20&offset=20&sort_direction=DESC&sort_by=visits&selected_listings_filter=all&currency_filter=USD&include_header=false',
          '/api/v3/ajax/shop/{shopId}/marketplace-insights/saved-search-terms',
        ],
      },
      {
        key: 'finances',
        label: 'Finans, Ödeme Hesabı & Defter',
        path_template:
          '/api/v3/ajax/shop/{shopId}/payments/ledger-entry-groups?ledger_tab=total&page_number={page}',
        paginate: { mode: 'page', startPage: 1, pageSize: 20, maxPages: 4 },
        fallback_paths: [
          '/api/v3/ajax/shop/{shopId}/payment-account/ledger-entries?limit=50&offset=0',
          '/your/shops/me/finances',
        ],
        extra_paths: [
          '/api/v3/ajax/bespoke/shop/{shopId}/payments/payment-account',
          '/api/v3/ajax/shop/{shopId}/payments/activity-summary',
          '/api/v3/ajax/shop/{shopId}/payments/monthly-statement',
          '/api/v3/ajax/shop/{shopId}/payments/monthly-statement/summary',
          '/api/v3/ajax/shop/{shopId}/payments/ledger-entry-groups?ledger_tab=pending&page_number=1',
        ],
      },
      {
        key: 'ads',
        label: 'Etsy Ads & Offsite Ads',
        path_template: '/api/v3/ajax/bespoke/shop/{shopId}/etsyads',
        chain_ads_dates: true,
        fallback_paths: [
          '/api/v3/ajax/shop/{shopId}/advertising/summary',
          '/your/shops/me/advertising',
        ],
        extra_paths: [
          '/api/v3/ajax/shop/{shopId}/prolist/stats/listings?sort_type=impression_count&sort_order=desc&limit=50&is_promoted=true',
          '/api/v3/ajax/shop/{shopId}/prolist/listing-groups',
          '/api/v3/ajax/bespoke/shop/{shopId}/offsite-ads-data',
        ],
      },
      {
        key: 'messages',
        label: 'Müşteri Mesajları',
        path_template:
          '/api/v3/ajax/bespoke/member/conversations/message-list-data?tag=system_tag.all&is_search=false&search_query=&page={page}&from_seller_email=false&load_shop_convos=true',
        paginate: { mode: 'page', startPage: 1, pageSize: 20, maxPages: 3 },
        fallback_paths: [
          '/api/v3/ajax/member/conversations?limit=50&offset=0',
          '/your/shops/me/messages',
        ],
        extra_paths: [
          '/api/v3/ajax/member/conversations/unread-tag-counts?load_shop_convos=true',
          '/api/v3/ajax/bespoke/member/conversations/message-list-data?tag=system_tag.order_help_requests&is_search=false&search_query=&page=1&from_seller_email=false&load_shop_convos=true',
        ],
      },
      {
        key: 'reviews',
        label: 'Müşteri Yorumları',
        path_template: '/api/v3/ajax/shop/{shopId}/reviews?limit=50&offset={offset}',
        paginate: { mode: 'offset', pageSize: 50, maxPages: 3 },
        fallback_paths: ['/your/shops/me/reviews'],
      },
      {
        key: 'marketing',
        label: 'Kuponlar, İndirimler & Share & Save',
        path_template: '/api/v3/ajax/bespoke/shop/{shopId}/sales-coupons/page-data',
        fallback_paths: ['/api/v3/ajax/shop/{shopId}/promotions'],
        extra_paths: [
          '/api/v3/ajax/bespoke/shop/{shopId}/share-and-save-data',
          '/api/v3/ajax/shop/{shopId}/sections',
          '/api/v3/ajax/shop/{shopId}/shipping-profiles',
          '/api/v3/ajax/shop/{shopId}/return-policies',
        ],
      },
    ],
  },
  dom_selectors: {
    messages: {
      thread_container: [
        '[data-conversation-id]',
        '[data-test-id="conversation-thread"]',
        '[data-region="conversation"]',
        '.conversation-thread',
        'main',
      ],
      buyer_name: [
        '[data-test-id="conversation-header-name"]',
        '[data-testid="buyer-name"]',
        'header h1',
        'header h2',
        '.convo-header-title',
        'a[href*="/people/"]',
      ],
      message_bubbles: [
        '[data-test-id="message-body"]',
        '[data-testid="message-content"]',
        '[data-message-id] p',
        '.message-body',
        '.convo-message-text',
        'article p',
      ],
      reply_input: [
        'textarea[name="message"]',
        'textarea[data-test-id="message-input"]',
        'textarea[placeholder*="Reply"]',
        'textarea[placeholder*="message"]',
        'textarea[placeholder*="Mesaj"]',
        'textarea[aria-label*="message" i]',
        'textarea[aria-label*="reply" i]',
        'form textarea',
      ],
      order_id_links: [
        'a[href*="/your/orders/sold/"]',
        'a[href*="order_id="]',
        'a[href*="/receipt/"]',
      ],
      listing_links: ['a[href*="/listing/"]'],
    },
    listing_editor: {
      title_input: [
        'input[name="title"]',
        'textarea[name="title"]',
        'input#listing-title-input',
        'textarea#listing-title-input',
        'input[data-field="title"]',
        'textarea[data-field="title"]',
        '[data-testid="listing-title-input"]',
        'input[aria-label*="Title" i]',
        'textarea[aria-label*="Title" i]',
      ],
      description_input: [
        'textarea[name="description"]',
        'textarea#listing-description-textarea',
        'textarea[data-field="description"]',
        '[data-testid="listing-description-textarea"]',
        'textarea[aria-label*="Description" i]',
      ],
      tag_input: [
        'input#listing-tags-input',
        'input[name="tags"]',
        'input[data-field="tags"]',
        'input[placeholder*="tag" i]',
        'input[placeholder*="shape, color, style" i]',
        'input[aria-label*="tag" i]',
      ],
      tag_add_button: [
        'button#listing-tags-button',
        'button[data-field="tags-add"]',
        'button[data-testid="add-tag-button"]',
      ],
      price_input: [
        'input[name="price"]',
        'input#listing-price-input',
        'input[data-field="price"]',
        'input[aria-label*="Price" i]',
      ],
      quantity_input: [
        'input[name="quantity"]',
        'input#listing-quantity-input',
        'input[data-field="quantity"]',
        'input[aria-label*="Quantity" i]',
      ],
      file_input: [
        'input[type="file"][name*="photo" i]',
        'input[type="file"][accept*="image"]',
        'input#listing-edit-image-upload',
        'input[type="file"]',
      ],
      save_or_publish_forbidden: [
        'button[type="submit"]',
        'button[data-action="publish"]',
        'button[data-testid="publish-button"]',
      ],
    },
    seller_header: {
      shop_link: ['a[href*="/shop/"]', 'a[data-shop-id]', '[data-shop-name]'],
      shop_id_attrs: ['data-shop-id', 'data-etsy-shop-id'],
    },
  },
};

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildExtensionCorsHeaders(request),
  });
}

export async function GET(request: NextRequest) {
  const corsHeaders = buildExtensionCorsHeaders(request);
  const auth = await resolveWorkspaceUser(request).catch(() => null);

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const rate = checkRateLimit(`ext:config:${auth?.userId || ip}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests' },
      { status: 429, headers: { ...corsHeaders, 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      authenticated: Boolean(auth),
      config: REMOTE_CONFIG,
    },
    {
      headers: {
        ...corsHeaders,
        'Cache-Control': 'public, max-age=300',
      },
    }
  );
}
