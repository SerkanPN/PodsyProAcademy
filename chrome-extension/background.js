/**
 * Podsy Pro v3.2.0 — MV3 Background Service Worker
 *
 * Guarantees:
 * - Zero Promise.all during active Etsy shop sync (strictly sequential single-thread queue).
 * - Resilient dynamic Etsy tab resolution: if the user navigates or closes one Etsy tab mid-sync,
 *   automatically switches to another open Etsy tab without interrupting workflow or stealing focus.
 * - Full 9-domain capture using verified Etsy Mission Control AJAX endpoints:
 *   shop_overview (shop-data, star-seller, search-dashboard, policy violations, activity, nav-badges),
 *   orders (mission-control/orders/data + chained shipments/by-order + overdue count),
 *   listings (listings/v3/search all states + listing-manager-data + elasticsearch/facets),
 *   stats (shop-analytics-stats + chained customer-insights + traffic-detail search terms + saved search terms),
 *   finances (ledger-entry-groups total/pending + payment-account + activity-summary + monthly-statement),
 *   ads (etsyads + prolist/stats/listings + prolist/listing-groups + chained revenue attribution + offsite-ads),
 *   messages (message-list-data paginated + unread-tag-counts + order_help_requests),
 *   reviews, and marketing (sales-coupons/page-data + share-and-save-data + sections/shipping/returns).
 * - Supports both offset-based ({offset}) and page-based ({page}) pagination.
 * - Random 700–1400ms human-like jitter between sequential requests.
 * - Automatic 15-minute circuit breaker cooldown on HTTP 403/429 or CAPTCHA detection.
 * - Streaming chunked uploads during sync so RAM stays low and progress is saved continuously.
 * - SHA-256 content deduplication ring buffer (200 hashes) for passive captures.
 * - Strict allowlist on FETCH_IMAGE_AS_DATAURL proxy (no open SSRF).
 */
'use strict';

var DEFAULT_API_BASE = 'https://podsy.pro';
var EXTENSION_CONFIG_VERSION = '3.2.0';
var CONFIG_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
var DEFAULT_COOLDOWN_MS = 15 * 60 * 1000;
var DEDUP_MAX_SIZE = 200;

var FALLBACK_REMOTE_CONFIG = {
  version: EXTENSION_CONFIG_VERSION,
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
        '/listings/active',
        '/listings/draft',
        '/listings/expired',
        '/listings/inactive',
        '/tools/listings',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1000,
    },
    {
      key: 'messages',
      url_patterns: [
        '/conversations/message-list-data',
        '/conversations/unread-tag-counts',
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
        '/traffic',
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
        '/sections',
        '/return-policies',
      ],
      methods: ['GET', 'POST'],
      throttle_ms: 1500,
    },
  ],
  blocked_url_patterns: [
    '/bank', '/payout', '/credit-card', '/billing-card', '/payment-method',
    '/password', '/security', '/two-factor', '/2fa', '/taxpayer', '/tax-id',
    '/ssn', '/identity', '/kyc', '/verify-id', '/signin', '/login',
  ],
  sync_policy: {
    minDelayMs: 700,
    maxDelayMs: 1400,
    maxPagesPerSync: 5,
    circuitBreakerCooldownMs: DEFAULT_COOLDOWN_MS,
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
};

var dedupHashes = [];
var dedupSet = new Set();
var activeSyncRunning = false;
var syncCooldownUntil = 0;

var sessionPassiveStats = {
  enabled: true,
  totalCaptures: 0,
  byCategory: {},
  lastCapturedAt: null,
};

var lastKnownContext = {
  pageKind: 'idle',
  url: '',
};

if (chrome.sidePanel && typeof chrome.sidePanel.setPanelBehavior === 'function') {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(function () {});
}

chrome.runtime.onInstalled.addListener(function () {
  readBundledApiBase().then(function (bundledBase) {
    if (bundledBase && bundledBase.startsWith('http')) {
      chrome.storage.local.set({ podsy_api_base: bundledBase });
      chrome.storage.local.remove(['podsy_remote_config', 'podsy_remote_config_at']);
    }
  });
});

function normalizeApiBase(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.startsWith('http')) return DEFAULT_API_BASE;
  var trimmed = rawUrl.replace(/\/+$/, '');
  try {
    var parsed = new URL(trimmed);
    var host = parsed.hostname.toLowerCase();
    if (host === 'podsy.pro' || host.endsWith('.podsy.pro')) {
      return DEFAULT_API_BASE;
    }
    return parsed.origin;
  } catch {
    return trimmed;
  }
}

async function readBundledApiBase() {
  try {
    var cfgUrl = chrome.runtime.getURL('config.json');
    var res = await fetch(cfgUrl);
    if (res.ok) {
      var json = await res.json();
      if (json && typeof json.apiBaseUrl === 'string' && json.apiBaseUrl.startsWith('http')) {
        return normalizeApiBase(json.apiBaseUrl);
      }
    }
  } catch {
    // Fallback to default
  }
  return DEFAULT_API_BASE;
}

async function getStoredAuth() {
  var bundledBase = await readBundledApiBase();
  return new Promise(function (resolve) {
    chrome.storage.local.get(
      ['podsy_token', 'podsy_api_base', 'podsy_passive_enabled', 'podsy_sync_cooldown_until'],
      function (data) {
        var passive = typeof data.podsy_passive_enabled === 'boolean' ? data.podsy_passive_enabled : true;
        sessionPassiveStats.enabled = passive;
        if (typeof data.podsy_sync_cooldown_until === 'number') {
          syncCooldownUntil = data.podsy_sync_cooldown_until;
        }
        resolve({
          token: typeof data.podsy_token === 'string' ? data.podsy_token : '',
          apiBase:
            typeof data.podsy_api_base === 'string' && data.podsy_api_base.startsWith('http')
              ? normalizeApiBase(data.podsy_api_base)
              : bundledBase,
          passiveEnabled: passive,
        });
      }
    );
  });
}

function isConfigVersionFresh(cfg) {
  if (!cfg || typeof cfg.version !== 'string') return false;
  return cfg.version >= EXTENSION_CONFIG_VERSION;
}

async function getRemoteConfig(forceRefresh) {
  var cached = await new Promise(function (resolve) {
    chrome.storage.local.get(['podsy_remote_config', 'podsy_remote_config_at'], function (data) {
      resolve(data);
    });
  });

  var now = Date.now();
  if (
    !forceRefresh &&
    cached.podsy_remote_config &&
    isConfigVersionFresh(cached.podsy_remote_config) &&
    typeof cached.podsy_remote_config_at === 'number' &&
    now - cached.podsy_remote_config_at < CONFIG_CACHE_TTL_MS
  ) {
    return cached.podsy_remote_config;
  }

  var auth = await getStoredAuth();
  try {
    var headers = { Accept: 'application/json' };
    if (auth.token) headers.Authorization = 'Bearer ' + auth.token;
    var res = await fetch(auth.apiBase + '/api/extension/config', { headers: headers });
    if (res.ok) {
      var json = await res.json();
      if (json && json.ok && json.config && isConfigVersionFresh(json.config)) {
        chrome.storage.local.set({
          podsy_remote_config: json.config,
          podsy_remote_config_at: now,
        });
        return json.config;
      }
    }
  } catch {
    // Fallback gracefully
  }

  return isConfigVersionFresh(cached.podsy_remote_config)
    ? cached.podsy_remote_config
    : FALLBACK_REMOTE_CONFIG;
}

function broadcastToExtensionViews(message) {
  try {
    chrome.runtime.sendMessage(message).catch(function () {});
  } catch {
    // Ignore when no sidepanel is open
  }
}

async function computeSha256Hex(text) {
  var bytes = new TextEncoder().encode(text);
  var hashBuf = await crypto.subtle.digest('SHA-256', bytes);
  var arr = Array.from(new Uint8Array(hashBuf));
  return arr
    .map(function (b) {
      return b.toString(16).padStart(2, '0');
    })
    .join('');
}

function rememberHash(hash) {
  if (dedupSet.has(hash)) return false;
  dedupSet.add(hash);
  dedupHashes.push(hash);
  if (dedupHashes.length > DEDUP_MAX_SIZE) {
    var oldest = dedupHashes.shift();
    if (oldest) dedupSet.delete(oldest);
  }
  return true;
}

function sleep(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

function randomJitter(minMs, maxMs) {
  var lo = Math.max(450, Number(minMs) || 700);
  var hi = Math.max(lo + 200, Number(maxMs) || 1400);
  return Math.floor(lo + Math.random() * (hi - lo));
}

function formatIsoDateYmd(dateObj) {
  var y = dateObj.getUTCFullYear();
  var m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  var d = String(dateObj.getUTCDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

async function getCachedSellerIdentity() {
  return new Promise(function (resolve) {
    chrome.storage.local.get(['podsy_seller_identity'], function (data) {
      var id = data && data.podsy_seller_identity && typeof data.podsy_seller_identity === 'object'
        ? data.podsy_seller_identity
        : {};
      resolve({
        shopId: typeof id.shopId === 'number' && id.shopId > 1000 ? id.shopId : null,
        shopName: typeof id.shopName === 'string' && id.shopName && id.shopName !== 'My Etsy Shop' ? id.shopName : null,
        currencyCode: typeof id.currencyCode === 'string' ? id.currencyCode : null,
        iconUrl: typeof id.iconUrl === 'string' ? id.iconUrl : null,
      });
    });
  });
}

async function saveCachedSellerIdentity(partial) {
  if (!partial || typeof partial !== 'object') return;
  var prev = await getCachedSellerIdentity();
  var next = {
    shopId: (typeof partial.shopId === 'number' && partial.shopId > 1000) ? Math.trunc(partial.shopId) : prev.shopId,
    shopName: (typeof partial.shopName === 'string' && partial.shopName.trim() && partial.shopName.trim() !== 'My Etsy Shop')
      ? partial.shopName.trim()
      : prev.shopName,
    currencyCode: (typeof partial.currencyCode === 'string' && partial.currencyCode.trim())
      ? partial.currencyCode.trim().toUpperCase()
      : prev.currencyCode,
    iconUrl: (typeof partial.iconUrl === 'string' && partial.iconUrl.indexOf('http') === 0)
      ? partial.iconUrl
      : prev.iconUrl,
  };
  chrome.storage.local.set({ podsy_seller_identity: next });
}

async function notifyPodsyTabsSyncComplete(shopName, totals) {
  try {
    var tabs = await chrome.tabs.query({});
    for (var i = 0; i < tabs.length; i++) {
      var u = tabs[i].url || '';
      if (
        tabs[i].id &&
        (u.indexOf('podsy.pro') !== -1 || u.indexOf('localhost:3000') !== -1 || u.indexOf('.run.app') !== -1)
      ) {
        sendTabMessage(tabs[i].id, {
          type: 'PODSY_SHOP_SYNC_COMPLETE',
          shopName: shopName || null,
          totals: totals || {},
        });
      }
    }
  } catch {
    // Ignore
  }
}

async function getActiveEtsyTab(preferSeller) {
  var activeTabs = await chrome.tabs.query({ active: true, currentWindow: true });
  var active = activeTabs && activeTabs[0];
  var isActiveEtsy = Boolean(active && active.url && active.url.indexOf('https://www.etsy.com') === 0);
  var isActiveSeller = Boolean(isActiveEtsy && active.url.indexOf('https://www.etsy.com/your/') === 0);

  if (isActiveSeller) return active;

  var allEtsyTabs = await chrome.tabs.query({ url: 'https://www.etsy.com/*' });
  if (preferSeller && allEtsyTabs && allEtsyTabs.length > 0) {
    for (var i = 0; i < allEtsyTabs.length; i++) {
      if (allEtsyTabs[i].url && allEtsyTabs[i].url.indexOf('https://www.etsy.com/your/') === 0) {
        return allEtsyTabs[i];
      }
    }
  }

  if (isActiveEtsy) return active;
  return allEtsyTabs && allEtsyTabs.length > 0 ? allEtsyTabs[0] : null;
}

function sendTabMessage(tabId, message) {
  return new Promise(function (resolve) {
    chrome.tabs.sendMessage(tabId, message, function (resp) {
      if (chrome.runtime.lastError) {
        resolve(null);
        return;
      }
      resolve(resp || null);
    });
  });
}

/* -------------------------------------------------------------------------- */
/* PASSIVE NETWORK CAPTURE PIPELINE (DEDUPED + ZERO EXTRA ETSY REQUESTS)      */
/* -------------------------------------------------------------------------- */
async function handlePassiveCapture(msg) {
  var auth = await getStoredAuth();
  if (!auth.passiveEnabled || !auth.token) return;
  if (!msg || !msg.category || !msg.payload) return;

  var hashInput = String(msg.category) + ':' + JSON.stringify(msg.payload).slice(0, 60000);
  var hash = await computeSha256Hex(hashInput);
  if (!rememberHash(hash)) return;

  var cachedId = await getCachedSellerIdentity();
  var resolvedShopId = msg.shopId || cachedId.shopId || null;
  var resolvedShopName = (msg.shopName && msg.shopName !== 'My Etsy Shop') ? msg.shopName : (cachedId.shopName || null);
  var resolvedCurrency = msg.currencyCode || cachedId.currencyCode || null;

  if (resolvedShopId || resolvedShopName) {
    void saveCachedSellerIdentity({
      shopId: resolvedShopId,
      shopName: resolvedShopName,
      currencyCode: resolvedCurrency,
    });
  }

  try {
    var res = await fetch(auth.apiBase + '/api/extension/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + auth.token,
      },
      body: JSON.stringify({
        type: 'passive_network_capture',
        category: msg.category,
        url: msg.url || '',
        sourceUrl: msg.url ? ('https://www.etsy.com' + (msg.url.charAt(0) === '/' ? msg.url : '/' + msg.url)) : '',
        shopId: resolvedShopId,
        shopName: resolvedShopName,
        shop_id: resolvedShopId,
        shop_name: resolvedShopName,
        shopMeta: {
          etsyShopId: resolvedShopId,
          shopName: resolvedShopName,
          currencyCode: resolvedCurrency,
        },
        payload: msg.payload,
      }),
    });

    if (res.ok) {
      var resJson = await res.json().catch(function () { return null; });
      if (resJson && resJson.summary) {
        if (resJson.summary.shopName && resJson.summary.shopName !== 'My Etsy Shop') {
          void saveCachedSellerIdentity({
            shopId: resJson.summary.etsyShopId || resolvedShopId,
            shopName: resJson.summary.shopName,
          });
        }
        var c = resJson.summary.counts || {};
        if ((c.orders || 0) + (c.listings || 0) + (c.stats || 0) + (c.finances || 0) + (c.reviews || 0) > 0) {
          void notifyPodsyTabsSyncComplete(resJson.summary.shopName, c);
        }
      }
      sessionPassiveStats.totalCaptures += 1;
      sessionPassiveStats.byCategory[msg.category] =
        (sessionPassiveStats.byCategory[msg.category] || 0) + 1;
      sessionPassiveStats.lastCapturedAt = new Date().toISOString();
      broadcastToExtensionViews({
        type: 'PODSY_PASSIVE_STATS',
        stats: sessionPassiveStats,
      });
    }
  } catch {
    // Ignore transient network errors
  }
}

/* -------------------------------------------------------------------------- */
/* CONTROLLED SINGLE-THREADED ACTIVE SHOP SYNC (WITH RESILIENT TAB & STREAM)  */
/* -------------------------------------------------------------------------- */
function mergeShopOverviewMeta(target, payload) {
  if (!payload || typeof payload !== 'object') return;
  if (Number(payload.shop_id) > 1000 && !target.etsyShopId) {
    target.etsyShopId = Math.trunc(Number(payload.shop_id));
  }
  if (
    typeof payload.shop_name === 'string' &&
    payload.shop_name.trim() &&
    payload.shop_name.trim() !== 'My Etsy Shop' &&
    (!target.shopName || target.shopName === 'My Etsy Shop')
  ) {
    target.shopName = payload.shop_name.trim();
  }
  if (typeof payload.currency_code === 'string' && payload.currency_code.trim() && !target.currencyCode) {
    target.currencyCode = payload.currency_code.trim().toUpperCase();
  }
  if (typeof payload.icon_url === 'string' && payload.icon_url.indexOf('http') === 0 && !target.iconUrl) {
    target.iconUrl = payload.icon_url;
  }
  if (typeof payload.transaction_sold_count === 'number' && payload.transaction_sold_count > 0) {
    target.transactionSoldCount = Math.max(target.transactionSoldCount || 0, Math.trunc(payload.transaction_sold_count));
  }
  if (typeof payload.listing_active_count === 'number' && payload.listing_active_count > 0) {
    target.listingActiveCount = Math.max(target.listingActiveCount || 0, Math.trunc(payload.listing_active_count));
  }
  if (typeof payload.review_count === 'number' && payload.review_count > 0) {
    target.reviewCount = Math.max(target.reviewCount || 0, Math.trunc(payload.review_count));
  }
  if (typeof payload.review_average === 'number' && payload.review_average > 0 && payload.review_average <= 5) {
    target.reviewAverage = payload.review_average;
  }
}

function extractOrderIdsFromPayload(payload) {
  var ids = [];
  var seen = Object.create(null);

  function addId(val) {
    var n = Number(val);
    if (Number.isFinite(n) && n > 100000 && !seen[n]) {
      seen[n] = true;
      ids.push(Math.trunc(n));
    }
  }

  function scan(node, depth) {
    if (!node || typeof node !== 'object' || depth > 5) return;
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) {
        scan(node[i], depth + 1);
      }
      return;
    }
    if (node.order_id) addId(node.order_id);
    if (node.orderId) addId(node.orderId);
    if (node.receipt_id) addId(node.receipt_id);
    if (node.receiptId) addId(node.receiptId);

    var keys = ['orders_search', 'orders', 'receipts', 'results', 'items', 'orders_by_id', 'receipts_by_id', 'data'];
    for (var k = 0; k < keys.length; k++) {
      var child = node[keys[k]];
      if (child && typeof child === 'object') {
        if (!Array.isArray(child) && (keys[k] === 'orders_by_id' || keys[k] === 'receipts_by_id')) {
          var mapKeys = Object.keys(child);
          for (var m = 0; m < mapKeys.length; m++) {
            addId(mapKeys[m]);
          }
        }
        scan(child, depth + 1);
      }
    }
  }

  scan(payload, 0);
  return ids;
}

function countItemsInPayload(payload) {
  if (!payload || typeof payload !== 'object') return 0;
  if (Array.isArray(payload)) return payload.length;

  // Mission Control Orders: orders_search
  if (payload.orders_search && typeof payload.orders_search === 'object') {
    var os = payload.orders_search;
    if (Array.isArray(os.orders)) return os.orders.length;
    if (Array.isArray(os.results)) return os.results.length;
    if (Array.isArray(os.receipts)) return os.receipts.length;
    if (os.orders_by_id && typeof os.orders_by_id === 'object') {
      return Object.keys(os.orders_by_id).length;
    }
    var extracted = extractOrderIdsFromPayload(os);
    if (extracted.length > 0) return extracted.length;
  }

  // Traffic detail search terms: pages[0].list[0].paginated_view[0].horizontal_line_chart.datasets[0].entries
  if (Array.isArray(payload.pages) && payload.pages[0] && Array.isArray(payload.pages[0].list)) {
    var listArr = payload.pages[0].list;
    for (var li = 0; li < listArr.length; li++) {
      var pv = listArr[li] && listArr[li].paginated_view;
      if (Array.isArray(pv) && pv[0] && pv[0].horizontal_line_chart && Array.isArray(pv[0].horizontal_line_chart.datasets)) {
        var ds = pv[0].horizontal_line_chart.datasets[0];
        if (ds && Array.isArray(ds.entries)) return ds.entries.length;
      }
    }
  }

  var keys = [
    'groups',
    'conversations',
    'listings',
    'results',
    'receipts',
    'orders',
    'entries',
    'ledger_entries',
    'reviews',
    'items',
  ];
  for (var k = 0; k < keys.length; k++) {
    var val = payload[keys[k]];
    if (Array.isArray(val)) return val.length;
    if (val && typeof val === 'object' && Array.isArray(val.results)) return val.results.length;
  }
  if (payload.data && typeof payload.data === 'object') return countItemsInPayload(payload.data);
  if (payload.output && typeof payload.output === 'object') return countItemsInPayload(payload.output);
  return 0;
}

async function runControlledShopSync(requestedShopId, requestedShopName) {
  if (activeSyncRunning) return;

  var now = Date.now();
  if (syncCooldownUntil > now) {
    broadcastToExtensionViews({
      type: 'PODSY_SYNC_PROGRESS',
      progress: {
        status: 'cooldown',
        cooldownUntil: syncCooldownUntil,
        message: 'Rate-limit protection active. Waiting 15 min cooldown.',
      },
    });
    return;
  }

  var auth = await getStoredAuth();
  if (!auth.token) {
    broadcastToExtensionViews({
      type: 'PODSY_SYNC_PROGRESS',
      progress: { status: 'error', message: 'Podsy Pro oturumu bağlı değil. Önce giriş yapın.' },
    });
    return;
  }

  var currentEtsyTab = await getActiveEtsyTab(true);
  if (!currentEtsyTab || !currentEtsyTab.id) {
    broadcastToExtensionViews({
      type: 'PODSY_SYNC_PROGRESS',
      progress: { status: 'error', message: 'Önce Etsy.com Satıcı Panelini (Shop Manager) bir sekmede açın.' },
    });
    return;
  }

  activeSyncRunning = true;
  chrome.storage.local.set({ podsy_sync_running: true });

  try {
    var config = await getRemoteConfig(false);
    var policy = (config && config.sync_policy) || FALLBACK_REMOTE_CONFIG.sync_policy;
    var endpoints = Array.isArray(policy.syncEndpoints)
      ? policy.syncEndpoints
      : FALLBACK_REMOTE_CONFIG.sync_policy.syncEndpoints;

    var cachedId = await getCachedSellerIdentity();
    var shopMeta = {
      etsyShopId: (requestedShopId && Number(requestedShopId) > 1000) ? Math.trunc(Number(requestedShopId)) : cachedId.shopId,
      shopName: (requestedShopName && requestedShopName !== 'My Etsy Shop') ? requestedShopName : cachedId.shopName,
      currencyCode: cachedId.currencyCode || null,
      iconUrl: cachedId.iconUrl || null,
      transactionSoldCount: null,
      listingActiveCount: null,
      reviewCount: null,
      reviewAverage: null,
    };

    var pendingUploadItems = [];
    var totalUploadedChunks = 0;
    var totalCollectedCount = 0;
    var totalSteps = endpoints.length + 2;

    var aggregatedTotals = {
      orders: 0,
      transactions: 0,
      listings: 0,
      stats: 0,
      finances: 0,
      reviews: 0,
      messages: 0,
      ads: 0,
      marketing: 0,
      rawArchived: 0,
    };
    var finalSyncJson = {};

    function triggerCooldown(statusCode) {
      var cooldownMs = Number(policy.circuitBreakerCooldownMs) || DEFAULT_COOLDOWN_MS;
      syncCooldownUntil = Date.now() + cooldownMs;
      chrome.storage.local.set({ podsy_sync_cooldown_until: syncCooldownUntil });
      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'cooldown',
          cooldownUntil: syncCooldownUntil,
          message: 'HTTP ' + statusCode + ' / güvenlik doğrulaması algılandı. 15 dk güvenli bekleme başlatıldı.',
        },
      });
    }

    // Resilient proxy: checks if currentEtsyTab is alive; if closed/navigated, transparently switches to another open Etsy tab
    async function resilientControlledFetch(relPath) {
      var targetTab = currentEtsyTab;
      var res = null;
      if (targetTab && targetTab.id) {
        res = await sendTabMessage(targetTab.id, {
          type: 'CONTROLLED_FETCH_PROXY',
          path: relPath,
        });
      }
      if (!res) {
        var fallbackTab = await getActiveEtsyTab(true);
        if (fallbackTab && fallbackTab.id) {
          currentEtsyTab = fallbackTab;
          res = await sendTabMessage(fallbackTab.id, {
            type: 'CONTROLLED_FETCH_PROXY',
            path: relPath,
          });
        }
      }
      return res;
    }

    async function flushUploadBatch(isFinalChunk) {
      if (pendingUploadItems.length === 0 && !isFinalChunk) return true;
      if (pendingUploadItems.length === 0 && isFinalChunk) {
        if (totalUploadedChunks > 0) return true;
        if (!shopMeta.shopName) return true;
        pendingUploadItems.push({
          category: 'shop_overview',
          sourceUrl: 'https://www.etsy.com/shop/' + encodeURIComponent(shopMeta.shopName),
          payload: {
            shop_id: shopMeta.etsyShopId,
            shop_name: shopMeta.shopName,
            currency_code: shopMeta.currencyCode || 'USD',
            icon_url: shopMeta.iconUrl || null,
            transaction_sold_count: shopMeta.transactionSoldCount,
            listing_active_count: shopMeta.listingActiveCount,
            review_count: shopMeta.reviewCount,
            review_average: shopMeta.reviewAverage,
          },
        });
      }

      var toSend = pendingUploadItems.splice(0, pendingUploadItems.length);
      var chunks = [];
      var currentChunk = [];
      var currentBytes = 0;

      for (var ci = 0; ci < toSend.length; ci++) {
        var itemObj = toSend[ci];
        var itemLen = 0;
        try {
          itemLen = JSON.stringify(itemObj).length;
        } catch {
          continue;
        }
        if (itemLen > 2_200_000) continue;
        if (currentChunk.length >= 6 || (currentChunk.length > 0 && currentBytes + itemLen > 1_300_000)) {
          chunks.push(currentChunk);
          currentChunk = [];
          currentBytes = 0;
        }
        currentChunk.push(itemObj);
        currentBytes += itemLen;
      }
      if (currentChunk.length > 0) chunks.push(currentChunk);

      for (var ch = 0; ch < chunks.length; ch++) {
        var runEnrichmentNow = Boolean(isFinalChunk && ch === chunks.length - 1);
        var syncRes = await fetch(auth.apiBase + '/api/extension/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + auth.token,
          },
          body: JSON.stringify({
            type: 'active_shop_sync_batch',
            shopId: shopMeta.etsyShopId,
            shopName: shopMeta.shopName,
            shop_id: shopMeta.etsyShopId,
            shop_name: shopMeta.shopName,
            shopMeta: shopMeta,
            runOpenApiEnrichment: runEnrichmentNow,
            items: chunks[ch],
          }),
        });
        var syncJson = await syncRes.json().catch(function () {
          return {};
        });

        if (!syncRes.ok || !syncJson.ok) {
          broadcastToExtensionViews({
            type: 'PODSY_SYNC_PROGRESS',
            progress: {
              status: 'error',
              message: syncJson.error || ('Podsy Pro sunucusu senkronizasyonu reddetti (HTTP ' + syncRes.status + ').'),
            },
          });
          return false;
        }

        totalUploadedChunks += 1;
        finalSyncJson = syncJson;
        if (syncJson.etsyShopId && !shopMeta.etsyShopId) shopMeta.etsyShopId = syncJson.etsyShopId;
        if (syncJson.shopName && syncJson.shopName !== 'My Etsy Shop') shopMeta.shopName = syncJson.shopName;
        var ct = syncJson.totals || {};
        aggregatedTotals.orders += Number(ct.orders || 0);
        aggregatedTotals.transactions += Number(ct.transactions || 0);
        aggregatedTotals.listings += Number(ct.listings || 0);
        aggregatedTotals.stats += Number(ct.stats || 0);
        aggregatedTotals.finances += Number(ct.finances || 0);
        aggregatedTotals.reviews += Number(ct.reviews || 0);
        aggregatedTotals.messages += Number(ct.messages || 0);
        aggregatedTotals.ads += Number(ct.ads || 0);
        aggregatedTotals.marketing += Number(ct.marketing || 0);
        aggregatedTotals.rawArchived += Number(ct.rawArchived || 0);
      }

      return true;
    }

    function pushPayloadWithEmbedded(defaultCat, sourceUrl, payload) {
      if (!payload || typeof payload !== 'object') return;
      pendingUploadItems.push({
        category: defaultCat,
        sourceUrl: sourceUrl,
        payload: payload,
      });
      totalCollectedCount += 1;

      var embeddedMap = [
        ['embedded_orders_json', 'orders'],
        ['embedded_listings_json', 'listings'],
        ['embedded_stats_json', 'stats'],
        ['embedded_finances_json', 'finances'],
        ['embedded_ads_json', 'ads'],
        ['embedded_messages_json', 'messages'],
        ['embedded_reviews_json', 'reviews'],
        ['embedded_marketing_json', 'marketing'],
      ];
      for (var em = 0; em < embeddedMap.length; em++) {
        var ek = embeddedMap[em][0];
        var ecat = embeddedMap[em][1];
        if (payload[ek] && typeof payload[ek] === 'object') {
          pendingUploadItems.push({
            category: ecat,
            sourceUrl: sourceUrl,
            payload: payload[ek],
          });
          totalCollectedCount += 1;
        }
      }
    }

    function resolvePathPlaceholders(template, params) {
      var p = String(template || '');
      if (!p) return null;
      var opts = params || {};
      if (p.indexOf('{shopId}') !== -1) {
        if (!shopMeta.etsyShopId) return null;
        p = p.replace(/\{shopId\}/g, String(shopMeta.etsyShopId));
      }
      if (p.indexOf('{shopName}') !== -1) {
        if (!shopMeta.shopName) return null;
        p = p.replace(/\{shopName\}/g, encodeURIComponent(shopMeta.shopName));
      }
      if (p.indexOf('{offset}') !== -1) {
        p = p.replace(/\{offset\}/g, String(opts.offset || 0));
      }
      if (p.indexOf('{page}') !== -1) {
        p = p.replace(/\{page\}/g, String(opts.page || 1));
      }
      if (p.indexOf('{startTs}') !== -1) {
        if (!opts.startTs) return null;
        p = p.replace(/\{startTs\}/g, String(opts.startTs));
      }
      if (p.indexOf('{endTs}') !== -1) {
        if (!opts.endTs) return null;
        p = p.replace(/\{endTs\}/g, String(opts.endTs));
      }
      if (p.indexOf('{startDate}') !== -1) {
        if (!opts.startDate) return null;
        p = p.replace(/\{startDate\}/g, String(opts.startDate));
      }
      if (p.indexOf('{endDate}') !== -1) {
        if (!opts.endDate) return null;
        p = p.replace(/\{endDate\}/g, String(opts.endDate));
      }
      return p;
    }

    // STEP 1: Read seller identity & harvest live Seller Manager state
    broadcastToExtensionViews({
      type: 'PODSY_SYNC_PROGRESS',
      progress: {
        status: 'running',
        step: 1,
        totalSteps: totalSteps,
        stepLabel: 'Mağaza kimliği & açık Satıcı Paneli verileri okunuyor (1/' + totalSteps + ')...',
      },
    });

    var idResp = await sendTabMessage(currentEtsyTab.id, { type: 'GET_SELLER_IDENTITY' });
    if (idResp && idResp.identity) {
      if (idResp.identity.sellerShopId && !shopMeta.etsyShopId) {
        shopMeta.etsyShopId = Math.trunc(Number(idResp.identity.sellerShopId));
      }
      if (idResp.identity.sellerShopName && !shopMeta.shopName) {
        shopMeta.shopName = idResp.identity.sellerShopName;
      }
      if (idResp.identity.currencyCode && !shopMeta.currencyCode) {
        shopMeta.currencyCode = idResp.identity.currencyCode;
      }
      if (idResp.identity.iconUrl && !shopMeta.iconUrl) {
        shopMeta.iconUrl = idResp.identity.iconUrl;
      }
    }

    try {
      var sellerTabs = await chrome.tabs.query({ url: 'https://www.etsy.com/your/*' });
      for (var st = 0; st < Math.min(sellerTabs.length, 6); st++) {
        if (!sellerTabs[st].id) continue;
        var psResp = await sendTabMessage(sellerTabs[st].id, { type: 'EXTRACT_PAGE_STATE' });
        if (psResp && psResp.ok && psResp.state) {
          if (psResp.state.identity) {
            mergeShopOverviewMeta(shopMeta, {
              shop_id: psResp.state.identity.shopId,
              shop_name: psResp.state.identity.shopName,
              currency_code: psResp.state.identity.currencyCode,
              icon_url: psResp.state.identity.iconUrl,
            });
          }
          if (Array.isArray(psResp.state.items)) {
            for (var pi = 0; pi < psResp.state.items.length; pi++) {
              pendingUploadItems.push(psResp.state.items[pi]);
              totalCollectedCount += 1;
            }
          }
        }
      }
    } catch {
      // Non-blocking
    }

    // Fallback: discover real shop_id + shop_name from /your/shops/me/dashboard
    if (!shopMeta.etsyShopId || !shopMeta.shopName) {
      var dashRes = await resilientControlledFetch('/your/shops/me/dashboard');
      if (dashRes && dashRes.rateLimited) {
        triggerCooldown(dashRes.status);
        return;
      }
      if (dashRes && dashRes.ok && dashRes.payload) {
        mergeShopOverviewMeta(shopMeta, dashRes.payload);
        pushPayloadWithEmbedded(
          'shop_overview',
          dashRes.finalUrl || 'https://www.etsy.com/your/shops/me/dashboard',
          dashRes.payload
        );
      }
      await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
    }

    // STEP 2: Public shop page /shop/{shopName} for guaranteed KPIs
    if (shopMeta.shopName) {
      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'running',
          step: 2,
          totalSteps: totalSteps,
          stepLabel: shopMeta.shopName + ' özet verileri çekiliyor (2/' + totalSteps + ')...',
        },
      });

      var shopPath = '/shop/' + encodeURIComponent(shopMeta.shopName);
      var publicShopRes = await resilientControlledFetch(shopPath);
      if (publicShopRes && publicShopRes.rateLimited) {
        triggerCooldown(publicShopRes.status);
        return;
      }
      if (publicShopRes && publicShopRes.ok && publicShopRes.payload) {
        mergeShopOverviewMeta(shopMeta, publicShopRes.payload);
        pushPayloadWithEmbedded('shop_overview', 'https://www.etsy.com' + shopPath, publicShopRes.payload);
        if (Array.isArray(publicShopRes.payload.listings) && publicShopRes.payload.listings.length > 0) {
          pendingUploadItems.push({
            category: 'listings',
            sourceUrl: 'https://www.etsy.com' + shopPath,
            payload: { listings: publicShopRes.payload.listings },
          });
          totalCollectedCount += 1;
        }
      }
      await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
    }

    if (shopMeta.etsyShopId || shopMeta.shopName) {
      void saveCachedSellerIdentity({
        shopId: shopMeta.etsyShopId,
        shopName: shopMeta.shopName,
        currencyCode: shopMeta.currencyCode,
        iconUrl: shopMeta.iconUrl,
      });
    }

    // STEP 3+: SEQUENTIAL LOOP OVER ALL 9 SELLER DOMAINS
    var analyticsStartTs = null;
    var analyticsEndTs = null;

    for (var i = 0; i < endpoints.length; i++) {
      var ep = endpoints[i];
      var stepNum = i + 3;
      var epLabel = ep.label || ep.key;

      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'running',
          step: stepNum,
          totalSteps: totalSteps,
          stepLabel: epLabel + ' çekiliyor (' + stepNum + '/' + totalSteps + ')...',
        },
      });

      var primarySucceeded = false;

      if (ep.path_template) {
        var paginateCfg = ep.paginate && typeof ep.paginate === 'object' ? ep.paginate : null;
        var mode = paginateCfg && paginateCfg.mode === 'page' ? 'page' : 'offset';
        var startPage = paginateCfg && typeof paginateCfg.startPage === 'number' ? paginateCfg.startPage : 1;
        var pageSize = paginateCfg ? Math.max(10, Number(paginateCfg.pageSize) || 20) : 20;
        var maxPages = paginateCfg ? Math.min(8, Math.max(1, Number(paginateCfg.maxPages) || 1)) : 1;

        for (var pageIdx = 0; pageIdx < maxPages; pageIdx++) {
          var offsetVal = pageIdx * pageSize;
          var pageVal = startPage + pageIdx;
          var reqPath = resolvePathPlaceholders(ep.path_template, {
            offset: offsetVal,
            page: pageVal,
          });
          if (!reqPath) break;

          if (pageIdx > 0) {
            broadcastToExtensionViews({
              type: 'PODSY_SYNC_PROGRESS',
              progress: {
                status: 'running',
                step: stepNum,
                totalSteps: totalSteps,
                stepLabel: epLabel + ' — sayfa ' + (pageIdx + 1) + ' (' + stepNum + '/' + totalSteps + ')...',
              },
            });
          }

          var result = await resilientControlledFetch(reqPath);
          if (!result) {
            broadcastToExtensionViews({
              type: 'PODSY_SYNC_PROGRESS',
              progress: {
                status: 'error',
                message: 'Açık Etsy sekmesi bulunamadı. Senkronizasyon için en az bir Etsy sekmesini açık bırakın.',
              },
            });
            return;
          }
          if (result.rateLimited) {
            triggerCooldown(result.status);
            return;
          }

          if (result.ok && result.payload) {
            mergeShopOverviewMeta(shopMeta, result.payload);
            pushPayloadWithEmbedded(
              ep.key,
              result.finalUrl || ('https://www.etsy.com' + reqPath),
              result.payload
            );
            primarySucceeded = true;

            // Capture analytics timestamps for chained requests
            if (ep.chain_analytics && result.payload) {
              if (result.payload.customer_insights_start_ts) {
                analyticsStartTs = Number(result.payload.customer_insights_start_ts);
              }
              if (result.payload.customer_insights_end_ts) {
                analyticsEndTs = Number(result.payload.customer_insights_end_ts);
              }
            }

            // Chained Shipments Fetch for each Orders page
            if (ep.chain_shipments && shopMeta.etsyShopId) {
              var orderIds = extractOrderIdsFromPayload(result.payload);
              for (var oi = 0; oi < orderIds.length; oi += 20) {
                var batchIds = orderIds.slice(oi, oi + 20);
                if (batchIds.length === 0) continue;
                var qs = batchIds.map(function (id) { return 'order_ids%5B%5D=' + id; }).join('&');
                var shipPath = '/api/v3/ajax/shop/' + shopMeta.etsyShopId + '/shipments/by-order?' + qs;
                await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
                var shipRes = await resilientControlledFetch(shipPath);
                if (shipRes && shipRes.rateLimited) {
                  triggerCooldown(shipRes.status);
                  return;
                }
                if (shipRes && shipRes.ok && shipRes.payload) {
                  pushPayloadWithEmbedded(
                    'orders',
                    'https://www.etsy.com' + shipPath,
                    shipRes.payload
                  );
                }
              }
            }

            // Stream upload intermediate batch if buffer grew
            if (pendingUploadItems.length >= 6) {
              var okFlush = await flushUploadBatch(false);
              if (!okFlush) return;
            }

            var pageCount = countItemsInPayload(result.payload);
            var hasPaginationToken =
              ep.path_template.indexOf('{offset}') !== -1 || ep.path_template.indexOf('{page}') !== -1;

            if (!hasPaginationToken || pageCount === 0 || (mode === 'offset' && pageCount < Math.floor(pageSize * 0.85))) {
              break;
            }
            // For page-based pagination (e.g. ledger-entry-groups, messages), stop if pagination says last page or small batch
            if (
              mode === 'page' &&
              result.payload.pagination &&
              typeof result.payload.pagination.total_pages === 'number' &&
              pageVal >= result.payload.pagination.total_pages
            ) {
              break;
            }

            if (pageIdx < maxPages - 1) {
              await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
            }
          } else {
            break;
          }
        }
      }

      // Fallback paths if primary failed
      if (!primarySucceeded && Array.isArray(ep.fallback_paths)) {
        for (var f = 0; f < ep.fallback_paths.length; f++) {
          var fbPath = resolvePathPlaceholders(ep.fallback_paths[f], { offset: 0, page: 1 });
          if (!fbPath) continue;
          await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
          var fbRes = await resilientControlledFetch(fbPath);
          if (fbRes && fbRes.rateLimited) {
            triggerCooldown(fbRes.status);
            return;
          }
          if (fbRes && fbRes.ok && fbRes.payload) {
            mergeShopOverviewMeta(shopMeta, fbRes.payload);
            pushPayloadWithEmbedded(
              ep.key,
              fbRes.finalUrl || ('https://www.etsy.com' + fbPath),
              fbRes.payload
            );
            primarySucceeded = true;
            break;
          }
        }
      }

      // Extra paths
      if (Array.isArray(ep.extra_paths) && ep.extra_paths.length > 0) {
        for (var ex = 0; ex < ep.extra_paths.length; ex++) {
          var exPath = resolvePathPlaceholders(ep.extra_paths[ex], { offset: 0, page: 1 });
          if (!exPath) continue;
          await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
          var exRes = await resilientControlledFetch(exPath);
          if (exRes && exRes.rateLimited) {
            triggerCooldown(exRes.status);
            return;
          }
          if (exRes && exRes.ok && exRes.payload) {
            mergeShopOverviewMeta(shopMeta, exRes.payload);
            pushPayloadWithEmbedded(
              ep.key,
              exRes.finalUrl || ('https://www.etsy.com' + exPath),
              exRes.payload
            );
          }
          if (pendingUploadItems.length >= 6) {
            var okExFlush = await flushUploadBatch(false);
            if (!okExFlush) return;
          }
        }
      }

      // Chained Analytics: Customer Insights (6 types) + Traffic Detail Search Terms (4 sources)
      if (ep.chain_analytics && shopMeta.etsyShopId && analyticsStartTs && analyticsEndTs) {
        var insightTypes = [
          'favorited_items',
          'shop_followers',
          'shop_reviews',
          'repeat_shoppers',
          'cities_reached',
          'abandoned_carts',
        ];
        for (var it = 0; it < insightTypes.length; it++) {
          var ciPath =
            '/api/v3/ajax/shop/' +
            shopMeta.etsyShopId +
            '/customer-insights/stats-summary?start_ts=' +
            analyticsStartTs +
            '&end_ts=' +
            analyticsEndTs +
            '&date_range=all_time&insight_types%5B%5D=' +
            insightTypes[it];
          await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
          var ciRes = await resilientControlledFetch(ciPath);
          if (ciRes && ciRes.rateLimited) {
            triggerCooldown(ciRes.status);
            return;
          }
          if (ciRes && ciRes.ok && ciRes.payload) {
            pushPayloadWithEmbedded('stats', 'https://www.etsy.com' + ciPath, ciRes.payload);
          }
        }

        var trafficSources = ['etsysearch', 'etsyads', 'other_pages_on_etsy', 'external_search'];
        for (var tsIdx = 0; tsIdx < trafficSources.length; tsIdx++) {
          var srcKey = trafficSources[tsIdx];
          for (var stPage = 1; stPage <= 5; stPage++) {
            var tdPath =
              '/api/v3/ajax/bespoke/shop/' +
              shopMeta.etsyShopId +
              '/stats/traffic-detail/' +
              srcKey +
              '?date_range=all_time&channel=etsy-retail&search_terms_page=' +
              stPage +
              '&search_terms_only=true&start_ts=' +
              analyticsStartTs +
              '&end_ts=' +
              analyticsEndTs;
            await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
            var tdRes = await resilientControlledFetch(tdPath);
            if (tdRes && tdRes.rateLimited) {
              triggerCooldown(tdRes.status);
              return;
            }
            if (tdRes && tdRes.ok && tdRes.payload) {
              var termCount = countItemsInPayload(tdRes.payload);
              if (termCount === 0) break;
              pushPayloadWithEmbedded('stats', 'https://www.etsy.com' + tdPath, tdRes.payload);
              if (pendingUploadItems.length >= 6) {
                var okTdFlush = await flushUploadBatch(false);
                if (!okTdFlush) return;
              }
            } else {
              break;
            }
          }
        }
      }

      // Chained Ads Date-Ranged Endpoints (last 30 days)
      if (ep.chain_ads_dates && shopMeta.etsyShopId) {
        var todayUtc = new Date();
        var endYmd = formatIsoDateYmd(todayUtc);
        var start30 = new Date(todayUtc.getTime() - 30 * 24 * 60 * 60 * 1000);
        var startYmd = formatIsoDateYmd(start30);
        var compEnd = new Date(start30.getTime() - 24 * 60 * 60 * 1000);
        var compStart = new Date(compEnd.getTime() - 30 * 24 * 60 * 60 * 1000);

        var adsDatePaths = [
          '/api/v3/ajax/shop/' + shopMeta.etsyShopId + '/prolist/campaign/revenue/attribution?start_date=' + startYmd + '&end_date=' + endYmd + '&page=1&per_page=20',
          '/api/v3/ajax/shop/' + shopMeta.etsyShopId + '/offsite-ads-data/ad-traffic?start_date=' + startYmd + '&end_date=' + endYmd + '&comparison_start_date=' + formatIsoDateYmd(compStart) + '&comparison_end_date=' + formatIsoDateYmd(compEnd),
          '/api/v3/ajax/shop/' + shopMeta.etsyShopId + '/offsite-ads-data/channel-performance?start_date=' + startYmd + '&end_date=' + endYmd,
        ];

        for (var adp = 0; adp < adsDatePaths.length; adp++) {
          await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
          var adpRes = await resilientControlledFetch(adsDatePaths[adp]);
          if (adpRes && adpRes.rateLimited) {
            triggerCooldown(adpRes.status);
            return;
          }
          if (adpRes && adpRes.ok && adpRes.payload) {
            pushPayloadWithEmbedded('ads', 'https://www.etsy.com' + adsDatePaths[adp], adpRes.payload);
          }
        }
      }

      if (pendingUploadItems.length > 0) {
        var okDomainFlush = await flushUploadBatch(false);
        if (!okDomainFlush) return;
      }

      if (i < endpoints.length - 1) {
        await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
      }
    }

    // FINAL FLUSH + Open API Enrichment
    if (totalCollectedCount > 0 || shopMeta.shopName) {
      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'running',
          step: totalSteps,
          totalSteps: totalSteps,
          stepLabel: 'Veriler tamamlanıyor & Etsy Open API ile zenginleştiriliyor...',
        },
      });

      var finalOk = await flushUploadBatch(true);
      if (!finalOk) return;

      var syncedShop = finalSyncJson.shopName || shopMeta.shopName || 'Mağaza';
      var apiInfo = finalSyncJson.apiEnrichment || {};
      var summaryParts = [];
      if (aggregatedTotals.orders > 0) summaryParts.push(aggregatedTotals.orders + ' sipariş');
      var totalListings = Math.max(Number(aggregatedTotals.listings || 0), Number(apiInfo.listingsFetched || 0));
      if (totalListings > 0) summaryParts.push(totalListings + ' ilan');
      if (aggregatedTotals.stats > 0) summaryParts.push(aggregatedTotals.stats + ' istatistik');
      if (aggregatedTotals.finances > 0) summaryParts.push(aggregatedTotals.finances + ' finans');
      if (aggregatedTotals.ads > 0) summaryParts.push(aggregatedTotals.ads + ' reklam');
      if (aggregatedTotals.messages > 0) summaryParts.push(aggregatedTotals.messages + ' mesaj');
      var totalReviews = Math.max(Number(aggregatedTotals.reviews || 0), Number(apiInfo.reviewsFetched || 0));
      if (totalReviews > 0) summaryParts.push(totalReviews + ' yorum');
      if (apiInfo.currencyCode) summaryParts.push(apiInfo.currencyCode);
      var detailText = summaryParts.length > 0 ? ' (' + summaryParts.join(', ') + ')' : '';

      if (apiInfo.currencyCode || apiInfo.etsyShopId || syncedShop) {
        void saveCachedSellerIdentity({
          shopId: apiInfo.etsyShopId || finalSyncJson.etsyShopId || shopMeta.etsyShopId,
          shopName: syncedShop,
          currencyCode: apiInfo.currencyCode || shopMeta.currencyCode,
        });
      }

      void notifyPodsyTabsSyncComplete(syncedShop, aggregatedTotals);

      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'done',
          step: totalSteps,
          totalSteps: totalSteps,
          totals: aggregatedTotals,
          message: syncedShop + ' tam senkronize edildi' + detailText + '.',
        },
      });
    } else {
      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'error',
          message: 'Etsy satıcı mağazası tespit edilemedi. Lütfen etsy.com\'da satıcı hesabınızla giriş yapıp Satıcı Panelini (Shop Manager) açın ve tekrar deneyin.',
        },
      });
    }
  } catch (err) {
    broadcastToExtensionViews({
      type: 'PODSY_SYNC_PROGRESS',
      progress: {
        status: 'error',
        message: err && err.message ? err.message : 'Senkronizasyon kesildi.',
      },
    });
  } finally {
    activeSyncRunning = false;
    chrome.storage.local.set({ podsy_sync_running: false });
  }
}

/* -------------------------------------------------------------------------- */
/* COMPETITOR /SOLD SCANNER (SEQUENTIAL WITH 1200MS POLITE DELAY)             */
/* -------------------------------------------------------------------------- */
async function runShopSoldScan(shopName, salesUrl) {
  var counts = new Map();
  var baseUrl = salesUrl || 'https://www.etsy.com/shop/' + encodeURIComponent(shopName) + '/sold';

  try {
    for (var page = 1; page <= 4; page++) {
      var url = baseUrl + (baseUrl.indexOf('?') === -1 ? '?' : '&') + 'page=' + page;
      var res = await fetch(url, { credentials: 'include' });
      if (!res.ok) break;
      var html = await res.text();
      var matches = html.match(/\/listing\/(\d{6,14})/g) || [];
      if (matches.length === 0) break;
      for (var i = 0; i < matches.length; i++) {
        var id = Number(matches[i].replace('/listing/', ''));
        if (id > 0) {
          counts.set(id, (counts.get(id) || 0) + 1);
        }
      }
      if (page < 4) await sleep(1200);
    }

    var sorted = Array.from(counts.entries())
      .map(function (pair) {
        return { listingId: pair[0], salesCount: pair[1] };
      })
      .sort(function (a, b) {
        return b.salesCount - a.salesCount;
      })
      .slice(0, 25);

    var auth = await getStoredAuth();
    if (auth.token && sorted.length > 0) {
      fetch(auth.apiBase + '/api/extension/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + auth.token,
        },
        body: JSON.stringify({
          type: 'sales_analysis',
          shop_name: shopName,
          items: sorted,
        }),
      }).catch(function () {});
    }

    broadcastToExtensionViews({
      type: 'PODSY_SOLD_SCAN_RESULT',
      items: sorted,
    });
  } catch {
    broadcastToExtensionViews({
      type: 'PODSY_SOLD_SCAN_RESULT',
      items: [],
    });
  }
}

/* -------------------------------------------------------------------------- */
/* ALLOWLISTED IMAGE PROXY FOR SMART LISTING FORM FILLER                      */
/* -------------------------------------------------------------------------- */
function isAllowedImageUrl(rawUrl, apiBase) {
  if (typeof rawUrl !== 'string') return false;
  if (rawUrl.indexOf('data:image/') === 0) return true;
  try {
    var parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') return false;
    var host = parsed.hostname.toLowerCase();
    if (host === 'podsy.pro' || host.endsWith('.podsy.pro')) return true;
    if (host.endsWith('.supabase.co')) return true;
    if (host.endsWith('.etsystatic.com')) return true;
    if (apiBase) {
      try {
        var apiHost = new URL(apiBase).hostname.toLowerCase();
        if (host === apiHost) return true;
      } catch {
        // Ignore
      }
    }
    return false;
  } catch {
    return false;
  }
}

async function fetchAllowlistedImageAsDataUrl(rawUrl) {
  var auth = await getStoredAuth();
  if (!isAllowedImageUrl(rawUrl, auth.apiBase)) {
    return { ok: false, error: 'Image host not allowlisted' };
  }
  if (rawUrl.indexOf('data:image/') === 0) {
    return { ok: true, dataUrl: rawUrl };
  }
  try {
    var res = await fetch(rawUrl);
    if (!res.ok) return { ok: false, error: 'HTTP ' + res.status };
    var blob = await res.blob();
    if (blob.size > 8 * 1024 * 1024) return { ok: false, error: 'Image too large' };
    var buf = await blob.arrayBuffer();
    var bytes = new Uint8Array(buf);
    var binary = '';
    var chunkSize = 0x8000;
    for (var i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    var mime = blob.type || 'image/jpeg';
    return { ok: true, dataUrl: 'data:' + mime + ';base64,' + btoa(binary) };
  } catch {
    return { ok: false, error: 'Fetch failed' };
  }
}

/* -------------------------------------------------------------------------- */
/* RUNTIME MESSAGE ROUTER                                                     */
/* -------------------------------------------------------------------------- */
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'OPEN_SIDE_PANEL') {
    var winId = sender && sender.tab ? sender.tab.windowId : undefined;
    if (chrome.sidePanel && typeof chrome.sidePanel.open === 'function' && winId) {
      chrome.sidePanel.open({ windowId: winId }).catch(function () {});
    }
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'GET_INIT_STATE') {
    Promise.all([getStoredAuth(), getActiveEtsyTab()]).then(async function (res) {
      var auth = res[0];
      var tab = res[1];
      var ctx = lastKnownContext;
      if (tab && tab.id) {
        var tabCtx = await sendTabMessage(tab.id, { type: 'GET_PAGE_CONTEXT' });
        if (tabCtx && tabCtx.context) {
          ctx = tabCtx.context;
          lastKnownContext = ctx;
        }
      }
      sendResponse({
        ok: true,
        token: auth.token,
        apiBase: auth.apiBase,
        passiveEnabled: auth.passiveEnabled,
        context: ctx,
        passiveStats: sessionPassiveStats,
      });
    });
    return true;
  }

  if (msg.type === 'SAVE_AUTH_TOKEN') {
    var updates = { podsy_token: String(msg.token || '') };
    if (typeof msg.apiBase === 'string' && msg.apiBase.startsWith('http')) {
      updates.podsy_api_base = normalizeApiBase(msg.apiBase);
    }
    chrome.storage.local.set(updates, function () {
      getRemoteConfig(true).catch(function () {});
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === 'CLEAR_AUTH_TOKEN') {
    chrome.storage.local.remove(['podsy_token'], function () {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === 'GET_REMOTE_CONFIG') {
    Promise.all([getRemoteConfig(false), getStoredAuth()]).then(function (res) {
      sendResponse({ ok: true, config: res[0], passiveEnabled: res[1].passiveEnabled });
    });
    return true;
  }

  if (msg.type === 'TOGGLE_PASSIVE_SYNC') {
    var nextVal = Boolean(msg.enabled);
    sessionPassiveStats.enabled = nextVal;
    chrome.storage.local.set({ podsy_passive_enabled: nextVal }, async function () {
      var etsyTabs = await chrome.tabs.query({ url: 'https://www.etsy.com/*' });
      for (var i = 0; i < etsyTabs.length; i++) {
        if (etsyTabs[i].id) {
          sendTabMessage(etsyTabs[i].id, { type: 'UPDATE_REMOTE_CONFIG', passiveEnabled: nextVal });
        }
      }
      broadcastToExtensionViews({ type: 'PODSY_PASSIVE_STATS', stats: sessionPassiveStats });
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === 'CONTEXT_UPDATED' && msg.context) {
    lastKnownContext = msg.context;
    if (msg.context.sellerShopId || msg.context.sellerShopName) {
      void saveCachedSellerIdentity({
        shopId: msg.context.sellerShopId || null,
        shopName: msg.context.sellerShopName || null,
      });
    }
    broadcastToExtensionViews({ type: 'PODSY_CONTEXT_UPDATE', context: msg.context });
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'PASSIVE_NETWORK_CAPTURE') {
    handlePassiveCapture(msg).finally(function () {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === 'START_SHOP_SYNC') {
    runControlledShopSync(msg.shopId || null, msg.shopName || null);
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'SCAN_SHOP_SOLD') {
    runShopSoldScan(msg.shopName || '', msg.salesUrl || null);
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'INSERT_MESSAGE_REPLY') {
    getActiveEtsyTab().then(async function (tab) {
      if (!tab || !tab.id) {
        sendResponse({ ok: false, error: 'No active Etsy tab found.' });
        return;
      }
      var res = await sendTabMessage(tab.id, { type: 'INSERT_MESSAGE_REPLY', text: msg.text });
      sendResponse(res || { ok: false, error: 'Could not reach Etsy page.' });
    });
    return true;
  }

  if (msg.type === 'FILL_LISTING_FORM') {
    getActiveEtsyTab().then(async function (tab) {
      if (!tab || !tab.id) {
        sendResponse({ ok: false, results: [], error: 'No active Etsy listing editor tab found.' });
        return;
      }
      var res = await sendTabMessage(tab.id, { type: 'FILL_LISTING_FORM', draft: msg.draft });
      sendResponse(res || { ok: false, results: [], error: 'Could not reach Etsy listing editor.' });
    });
    return true;
  }

  if (msg.type === 'FETCH_IMAGE_AS_DATAURL') {
    fetchAllowlistedImageAsDataUrl(msg.url).then(sendResponse);
    return true;
  }

  if (msg.type === 'OPEN_TAB' && typeof msg.url === 'string' && msg.url.startsWith('http')) {
    chrome.tabs.create({ url: msg.url });
    sendResponse({ ok: true });
    return;
  }
});

chrome.tabs.onActivated.addListener(async function (activeInfo) {
  try {
    var tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab && tab.url && tab.url.indexOf('https://www.etsy.com') === 0) {
      var res = await sendTabMessage(tab.id, { type: 'GET_PAGE_CONTEXT' });
      if (res && res.context) {
        lastKnownContext = res.context;
        broadcastToExtensionViews({ type: 'PODSY_CONTEXT_UPDATE', context: res.context });
      }
    } else {
      lastKnownContext = { pageKind: 'idle', url: (tab && tab.url) || '' };
      broadcastToExtensionViews({ type: 'PODSY_CONTEXT_UPDATE', context: lastKnownContext });
    }
  } catch {
    // Ignore
  }
});
