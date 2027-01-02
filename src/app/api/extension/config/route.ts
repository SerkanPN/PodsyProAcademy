import { NextRequest, NextResponse } from 'next/server';
import {
  buildExtensionCorsHeaders,
  resolveWorkspaceUser,
} from '@/lib/etsy/extension-auth.server';
import { checkRateLimit } from '@/lib/security/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export interface ExtensionRemoteConfig {
  version: string;
  updated_at: string;
  passive_rules: Array<{
    key: 'orders' | 'listings' | 'messages' | 'stats' | 'finances' | 'reviews' | 'ads' | 'marketing';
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
      key: 'shop_overview' | 'orders' | 'listings' | 'stats' | 'finances' | 'reviews' | 'ads' | 'messages' | 'marketing';
      label?: string;
      path_template: string;
      fallback_paths?: string[];
      extra_paths?: string[];
      paginate?: {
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
  version: '3.1.0',
  updated_at: '2026-06-05T00:00:00Z',
  passive_rules: [
    {
      key: 'orders',
      url_patterns: [
        '/api/v3/ajax/bespoke/member/neu/specs/order',
        '/receipts',
        '/orders/search',
        '/orders/',
        '/your/orders/sold',
        '/fulfillment',
        '/shipments',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1000,
    },
    {
      key: 'listings',
      url_patterns: [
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
      throttle_ms: 1200,
    },
    {
      key: 'messages',
      url_patterns: [
        '/api/v3/ajax/member/conversations',
        '/api/v3/ajax/bespoke/member/conversations',
        '/conversations',
        '/messages/',
        '/convo',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1200,
    },
    {
      key: 'stats',
      url_patterns: [
        '/stats/',
        '/shop-stats',
        '/dashboard/stats',
        '/traffic',
        '/analytics',
        '/search-terms',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1800,
    },
    {
      key: 'finances',
      url_patterns: [
        '/finances/ledger',
        '/payment-account',
        '/ledger-entries',
        '/monthly-statement',
        '/finances/',
        '/statements',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1800,
    },
    {
      key: 'reviews',
      url_patterns: ['/reviews', '/feedback'],
      methods: ['GET', 'POST'],
      throttle_ms: 1800,
    },
    {
      key: 'ads',
      url_patterns: ['/advertising/', '/promoted-listings', '/etsy-ads', '/campaigns', '/offsite-ads'],
      methods: ['GET', 'POST'],
      throttle_ms: 1800,
    },
    {
      key: 'marketing',
      url_patterns: ['/promotions', '/coupons', '/shipping-profiles', '/return-policies', '/production-partners', '/sections'],
      methods: ['GET', 'POST'],
      throttle_ms: 2000,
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
    minDelayMs: 1200,
    maxDelayMs: 2200,
    maxPagesPerSync: 4,
    circuitBreakerCooldownMs: 900_000,
    syncEndpoints: [
      {
        key: 'orders',
        label: 'Siparişler & Kargo',
        path_template: '/api/v3/ajax/shop/{shopId}/receipts?limit=50&offset={offset}&include_transactions=true',
        paginate: { pageSize: 50, maxPages: 4 },
        fallback_paths: [
          '/api/v3/ajax/bespoke/shop/{shopId}/orders/search?limit=50&offset=0',
          '/your/orders/sold?ref=seller-platform-mcnav',
        ],
        extra_paths: [
          '/your/orders/sold/completed?ref=seller-platform-mcnav',
        ],
      },
      {
        key: 'listings',
        label: 'Tüm İlanlar (Aktif/Taslak/Pasif)',
        path_template: '/api/v3/ajax/shop/{shopId}/listings?state=active&limit=100&offset={offset}',
        paginate: { pageSize: 100, maxPages: 3 },
        fallback_paths: [
          '/api/v3/ajax/bespoke/shop/{shopId}/listings/search?state=active&limit=100',
          '/your/shops/me/tools/listings',
        ],
        extra_paths: [
          '/api/v3/ajax/shop/{shopId}/listings?state=draft&limit=100&offset=0',
          '/api/v3/ajax/shop/{shopId}/listings?state=inactive&limit=100&offset=0',
          '/api/v3/ajax/shop/{shopId}/listings?state=expired&limit=100&offset=0',
          '/api/v3/ajax/shop/{shopId}/listings?state=sold_out&limit=100&offset=0',
        ],
      },
      {
        key: 'stats',
        label: 'İstatistikler & Trafik',
        path_template: '/api/v3/ajax/shop/{shopId}/stats/overview?date_range=last_30',
        fallback_paths: ['/your/shops/me/stats'],
        extra_paths: [
          '/api/v3/ajax/shop/{shopId}/stats/overview?date_range=last_7',
          '/api/v3/ajax/shop/{shopId}/stats/overview?date_range=this_year',
          '/api/v3/ajax/shop/{shopId}/stats/overview?date_range=all_time',
          '/api/v3/ajax/shop/{shopId}/stats/traffic-sources?date_range=last_30',
          '/api/v3/ajax/shop/{shopId}/stats/search-terms?date_range=last_30',
          '/api/v3/ajax/shop/{shopId}/stats/listings?date_range=last_30&limit=50',
        ],
      },
      {
        key: 'finances',
        label: 'Finans & Kesintiler',
        path_template: '/api/v3/ajax/shop/{shopId}/payment-account/ledger-entries?limit=50&offset={offset}',
        paginate: { pageSize: 50, maxPages: 3 },
        fallback_paths: ['/your/shops/me/finances'],
        extra_paths: [
          '/api/v3/ajax/shop/{shopId}/payment-account/summary',
          '/api/v3/ajax/shop/{shopId}/finances/monthly-statement',
        ],
      },
      {
        key: 'ads',
        label: 'Etsy Ads & Kampanyalar',
        path_template: '/api/v3/ajax/shop/{shopId}/advertising/summary',
        fallback_paths: [
          '/api/v3/ajax/shop/{shopId}/advertising/promoted-listings?limit=50',
          '/your/shops/me/advertising',
        ],
        extra_paths: [
          '/api/v3/ajax/shop/{shopId}/advertising/promoted-listings?limit=100',
        ],
      },
      {
        key: 'messages',
        label: 'Müşteri Mesajları',
        path_template: '/api/v3/ajax/member/conversations?limit=50&offset=0',
        fallback_paths: [
          '/api/v3/ajax/bespoke/member/conversations?limit=50&offset=0',
          '/your/shops/me/messages',
        ],
      },
      {
        key: 'reviews',
        label: 'Müşteri Yorumları',
        path_template: '/api/v3/ajax/shop/{shopId}/reviews?limit=50&offset={offset}',
        paginate: { pageSize: 50, maxPages: 3 },
        fallback_paths: ['/your/shops/me/reviews'],
      },
      {
        key: 'marketing',
        label: 'Bölümler, Kargo & Promosyonlar',
        path_template: '/api/v3/ajax/shop/{shopId}/sections',
        fallback_paths: ['/api/v3/ajax/shop/{shopId}/shipping-profiles'],
        extra_paths: [
          '/api/v3/ajax/shop/{shopId}/shipping-profiles',
          '/api/v3/ajax/shop/{shopId}/promotions',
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
      listing_links: [
        'a[href*="/listing/"]',
      ],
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
      shop_link: [
        'a[href*="/shop/"]',
        'a[data-shop-id]',
        '[data-shop-name]',
      ],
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
