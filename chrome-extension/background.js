/**
 * Podsy Pro v3.1.0 — MV3 Background Service Worker
 *
 * Guarantees:
 * - Zero Promise.all during active Etsy shop sync (strictly sequential single-thread queue).
 * - Multi-page pagination & full 9-domain capture (orders, listings all states, stats/traffic/search-terms, finances/ledger/summary, ads/campaigns, messages, reviews, marketing/sections/shipping).
 * - Random 1200–2200ms human-like jitter between sequential requests.
 * - Automatic 15-minute circuit breaker cooldown on HTTP 403/429 or CAPTCHA detection.
 * - Chunked sync batch uploads so large full-shop payloads never hit body limits or timeouts.
 * - SHA-256 content deduplication ring buffer (200 hashes) for passive captures.
 * - Strict allowlist on FETCH_IMAGE_AS_DATAURL proxy (no open SSRF).
 */
'use strict';

var DEFAULT_API_BASE = 'https://podsy.pro';
var CONFIG_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
var DEFAULT_COOLDOWN_MS = 15 * 60 * 1000;
var DEDUP_MAX_SIZE = 200;

var FALLBACK_REMOTE_CONFIG = {
  version: '3.1.0',
  passive_rules: [
    { key: 'messages', url_patterns: ['/conversations', '/messages/', '/convo'], methods: ['GET', 'POST'], throttle_ms: 1200 },
    { key: 'orders', url_patterns: ['/receipts', '/orders/search', '/orders/', '/your/orders/sold', '/fulfillment'], methods: ['GET', 'POST'], throttle_ms: 1000 },
    { key: 'listings', url_patterns: ['/listings/manager', '/listings/active', '/listings/draft', '/listings/expired', '/listings/inactive', '/tools/listings'], methods: ['GET', 'POST'], throttle_ms: 1200 },
    { key: 'stats', url_patterns: ['/stats/', '/shop-stats', '/traffic', '/search-terms'], methods: ['GET', 'POST'], throttle_ms: 1800 },
    { key: 'finances', url_patterns: ['/finances/ledger', '/payment-account', '/ledger-entries', '/monthly-statement'], methods: ['GET', 'POST'], throttle_ms: 1800 },
    { key: 'reviews', url_patterns: ['/reviews', '/feedback'], methods: ['GET', 'POST'], throttle_ms: 1800 },
    { key: 'ads', url_patterns: ['/advertising/', '/promoted-listings', '/etsy-ads', '/campaigns'], methods: ['GET', 'POST'], throttle_ms: 1800 },
    { key: 'marketing', url_patterns: ['/promotions', '/coupons', '/shipping-profiles', '/sections', '/return-policies'], methods: ['GET', 'POST'], throttle_ms: 2000 },
  ],
  blocked_url_patterns: [
    '/bank', '/payout', '/credit-card', '/billing-card', '/payment-method',
    '/password', '/security', '/two-factor', '/2fa', '/taxpayer', '/tax-id',
    '/ssn', '/identity', '/kyc', '/verify-id', '/signin', '/login',
  ],
  sync_policy: {
    minDelayMs: 1200,
    maxDelayMs: 2200,
    maxPagesPerSync: 4,
    circuitBreakerCooldownMs: DEFAULT_COOLDOWN_MS,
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
        extra_paths: ['/your/orders/sold/completed?ref=seller-platform-mcnav'],
      },
      {
        key: 'listings',
        label: 'Tüm İlanlar',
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
        extra_paths: ['/api/v3/ajax/shop/{shopId}/advertising/promoted-listings?limit=100'],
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

// Open Chrome Side Panel automatically on extension icon click
if (chrome.sidePanel && typeof chrome.sidePanel.setPanelBehavior === 'function') {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(function () {});
}

// Sync bundled apiBaseUrl on install/update so upgrading from v2.x uses the fresh workspace origin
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
      if (json && json.ok && json.config) {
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

  return cached.podsy_remote_config || FALLBACK_REMOTE_CONFIG;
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
  var lo = Math.max(900, Number(minMs) || 1200);
  var hi = Math.max(lo + 200, Number(maxMs) || 2200);
  return Math.floor(lo + Math.random() * (hi - lo));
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
    // Prefer an open Etsy Seller Manager (/your/*) tab first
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
/* CONTROLLED SINGLE-THREADED ACTIVE SHOP SYNC (WITH JITTER & CIRCUIT BREAKER)*/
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

  var etsyTab = await getActiveEtsyTab(true);
  if (!etsyTab || !etsyTab.id) {
    broadcastToExtensionViews({
      type: 'PODSY_SYNC_PROGRESS',
      progress: { status: 'error', message: 'Önce Etsy.com Satıcı Panelini (Shop Manager) bir sekmede açın.' },
    });
    return;
  }

  activeSyncRunning = true;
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

    var collectedItems = [];
    var totalSteps = endpoints.length + 2;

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

    // STEP 1: Read seller identity & harvest live Seller Manager JSON/DOM state from all open /your/* tabs
    broadcastToExtensionViews({
      type: 'PODSY_SYNC_PROGRESS',
      progress: {
        status: 'running',
        step: 1,
        totalSteps: totalSteps,
        stepLabel: 'Mağaza kimliği & açık Satıcı Paneli verileri okunuyor (1/' + totalSteps + ')...',
      },
    });

    var idResp = await sendTabMessage(etsyTab.id, { type: 'GET_SELLER_IDENTITY' });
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

    // Harvest full live state from up to 6 open /your/* Seller Manager tabs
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
              collectedItems.push(psResp.state.items[pi]);
            }
          }
        }
      }
    } catch {
      // Non-blocking
    }

    function pushPayloadWithEmbedded(defaultCat, sourceUrl, payload) {
      if (!payload || typeof payload !== 'object') return;
      collectedItems.push({
        category: defaultCat,
        sourceUrl: sourceUrl,
        payload: payload,
      });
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
          collectedItems.push({
            category: ecat,
            sourceUrl: sourceUrl,
            payload: payload[ek],
          });
        }
      }
    }

    function countItemsInPayload(payload) {
      if (!payload || typeof payload !== 'object') return 0;
      if (Array.isArray(payload)) return payload.length;
      var keys = ['results', 'receipts', 'orders', 'listings', 'entries', 'ledger_entries', 'reviews', 'conversations', 'items'];
      for (var k = 0; k < keys.length; k++) {
        var val = payload[keys[k]];
        if (Array.isArray(val)) return val.length;
        if (val && typeof val === 'object' && Array.isArray(val.results)) return val.results.length;
      }
      if (payload.data && typeof payload.data === 'object') return countItemsInPayload(payload.data);
      if (payload.output && typeof payload.output === 'object') return countItemsInPayload(payload.output);
      return 0;
    }

    function resolvePathPlaceholders(template, offset) {
      var p = String(template || '');
      if (!p) return null;
      if (p.indexOf('{shopId}') !== -1) {
        if (!shopMeta.etsyShopId) return null;
        p = p.replace(/\{shopId\}/g, String(shopMeta.etsyShopId));
      }
      if (p.indexOf('{shopName}') !== -1) {
        if (!shopMeta.shopName) return null;
        p = p.replace(/\{shopName\}/g, encodeURIComponent(shopMeta.shopName));
      }
      if (p.indexOf('{offset}') !== -1) {
        p = p.replace(/\{offset\}/g, String(offset || 0));
      }
      return p;
    }

    // Fallback: fetch /your/shops/me/dashboard to discover real shop_id + shop_name + stats
    if (!shopMeta.etsyShopId || !shopMeta.shopName) {
      var dashRes = await sendTabMessage(etsyTab.id, {
        type: 'CONTROLLED_FETCH_PROXY',
        path: '/your/shops/me/dashboard',
      });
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

    // STEP 2: Fetch public shop page /shop/{shopName} for guaranteed KPIs + shop overview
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
      var publicShopRes = await sendTabMessage(etsyTab.id, {
        type: 'CONTROLLED_FETCH_PROXY',
        path: shopPath,
      });
      if (publicShopRes && publicShopRes.rateLimited) {
        triggerCooldown(publicShopRes.status);
        return;
      }
      if (publicShopRes && publicShopRes.ok && publicShopRes.payload) {
        mergeShopOverviewMeta(shopMeta, publicShopRes.payload);
        pushPayloadWithEmbedded('shop_overview', 'https://www.etsy.com' + shopPath, publicShopRes.payload);
        if (Array.isArray(publicShopRes.payload.listings) && publicShopRes.payload.listings.length > 0) {
          collectedItems.push({
            category: 'listings',
            sourceUrl: 'https://www.etsy.com' + shopPath,
            payload: { listings: publicShopRes.payload.listings },
          });
        }
      }
      await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
    }

    // Save discovered identity immediately
    if (shopMeta.etsyShopId || shopMeta.shopName) {
      void saveCachedSellerIdentity({
        shopId: shopMeta.etsyShopId,
        shopName: shopMeta.shopName,
        currencyCode: shopMeta.currencyCode,
        iconUrl: shopMeta.iconUrl,
      });
    }

    // STEP 3+: STRICTLY SEQUENTIAL LOOP OVER ALL 8 SELLER DOMAINS WITH MULTI-PAGE PAGINATION & EXTRA PATHS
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
        var pageSize = paginateCfg ? Math.max(10, Number(paginateCfg.pageSize) || 50) : 50;
        var maxPages = paginateCfg ? Math.min(5, Math.max(1, Number(paginateCfg.maxPages) || 1)) : 1;

        for (var pageIdx = 0; pageIdx < maxPages; pageIdx++) {
          var offset = pageIdx * pageSize;
          var reqPath = resolvePathPlaceholders(ep.path_template, offset);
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

          var result = await sendTabMessage(etsyTab.id, {
            type: 'CONTROLLED_FETCH_PROXY',
            path: reqPath,
          });

          if (result && result.rateLimited) {
            triggerCooldown(result.status);
            return;
          }

          if (result && result.ok && result.payload) {
            mergeShopOverviewMeta(shopMeta, result.payload);
            pushPayloadWithEmbedded(
              ep.key,
              result.finalUrl || ('https://www.etsy.com' + reqPath),
              result.payload
            );
            primarySucceeded = true;

            var pageCount = countItemsInPayload(result.payload);
            // Stop paginating early if this page was not full or template doesn't use {offset}
            if (
              ep.path_template.indexOf('{offset}') === -1 ||
              pageCount < Math.floor(pageSize * 0.85) ||
              pageCount === 0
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

      // If primary template failed (e.g. Etsy AJAX 404), try fallback_paths sequentially
      if (!primarySucceeded && Array.isArray(ep.fallback_paths)) {
        for (var f = 0; f < ep.fallback_paths.length; f++) {
          var fbPath = resolvePathPlaceholders(ep.fallback_paths[f], 0);
          if (!fbPath) continue;
          await sleep(800);
          var fbRes = await sendTabMessage(etsyTab.id, {
            type: 'CONTROLLED_FETCH_PROXY',
            path: fbPath,
          });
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

      // Fetch extra_paths (e.g. draft/expired/inactive listings, traffic-sources, search-terms, payment summary, promoted listings)
      if (Array.isArray(ep.extra_paths) && ep.extra_paths.length > 0) {
        for (var ex = 0; ex < ep.extra_paths.length; ex++) {
          var exPath = resolvePathPlaceholders(ep.extra_paths[ex], 0);
          if (!exPath) continue;
          await sleep(randomJitter(Math.min(900, policy.minDelayMs), Math.min(1600, policy.maxDelayMs)));
          var exRes = await sendTabMessage(etsyTab.id, {
            type: 'CONTROLLED_FETCH_PROXY',
            path: exPath,
          });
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
        }
      }

      if (i < endpoints.length - 1) {
        await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
      }
    }

    if (collectedItems.length > 0 || shopMeta.shopName) {
      if (collectedItems.length === 0 && shopMeta.shopName) {
        collectedItems.push({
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

      // Split collectedItems into safe chunks (max 6 items or ~1.4MB JSON per chunk) so large full-shop syncs NEVER fail
      var chunks = [];
      var currentChunk = [];
      var currentBytes = 0;
      for (var ci = 0; ci < collectedItems.length; ci++) {
        var itemObj = collectedItems[ci];
        var itemLen = 0;
        try {
          itemLen = JSON.stringify(itemObj).length;
        } catch {
          continue;
        }
        if (itemLen > 2_200_000) continue;
        if (currentChunk.length >= 6 || (currentChunk.length > 0 && currentBytes + itemLen > 1_400_000)) {
          chunks.push(currentChunk);
          currentChunk = [];
          currentBytes = 0;
        }
        currentChunk.push(itemObj);
        currentBytes += itemLen;
      }
      if (currentChunk.length > 0) chunks.push(currentChunk);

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

      for (var ch = 0; ch < chunks.length; ch++) {
        var isLastChunk = ch === chunks.length - 1;
        broadcastToExtensionViews({
          type: 'PODSY_SYNC_PROGRESS',
          progress: {
            status: 'running',
            step: totalSteps,
            totalSteps: totalSteps,
            stepLabel: isLastChunk
              ? 'Veriler kaydediliyor & Etsy Open API ile zenginleştiriliyor (' + (ch + 1) + '/' + chunks.length + ')...'
              : 'Ham veriler Podsy Pro\'ya aktarılıyor (' + (ch + 1) + '/' + chunks.length + ')...',
          },
        });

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
            runOpenApiEnrichment: isLastChunk,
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
          return;
        }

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

// Refresh context when user switches Chrome tabs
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
