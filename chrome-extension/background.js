/**
 * Podsy Pro v3.0.0 — MV3 Background Service Worker
 *
 * Guarantees:
 * - Zero Promise.all during active Etsy shop sync (strictly sequential single-thread queue).
 * - Random 1800–3600ms human-like jitter between sequential requests.
 * - Automatic 15-minute circuit breaker cooldown on HTTP 403/429 or CAPTCHA detection.
 * - SHA-256 content deduplication ring buffer (200 hashes) for passive captures.
 * - Strict allowlist on FETCH_IMAGE_AS_DATAURL proxy (no open SSRF).
 */
'use strict';

var DEFAULT_API_BASE = 'https://podsy.pro';
var CONFIG_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
var DEFAULT_COOLDOWN_MS = 15 * 60 * 1000;
var DEDUP_MAX_SIZE = 200;

var FALLBACK_REMOTE_CONFIG = {
  version: '3.0.0',
  passive_rules: [
    { key: 'messages', url_patterns: ['/conversations', '/messages/'], methods: ['GET'], throttle_ms: 3000 },
    { key: 'orders', url_patterns: ['/receipts', '/orders/search', '/your/orders/sold'], methods: ['GET', 'POST'], throttle_ms: 4000 },
    { key: 'listings', url_patterns: ['/listings/manager', '/listings/active', '/tools/listings'], methods: ['GET'], throttle_ms: 5000 },
    { key: 'stats', url_patterns: ['/stats/', '/shop-stats', '/traffic'], methods: ['GET'], throttle_ms: 10000 },
    { key: 'finances', url_patterns: ['/finances/ledger', '/payment-account', '/ledger-entries'], methods: ['GET'], throttle_ms: 10000 },
    { key: 'reviews', url_patterns: ['/reviews', '/feedback'], methods: ['GET'], throttle_ms: 10000 },
    { key: 'ads', url_patterns: ['/advertising/', '/promoted-listings', '/etsy-ads'], methods: ['GET'], throttle_ms: 10000 },
  ],
  blocked_url_patterns: [
    '/bank', '/payout', '/credit-card', '/billing-card', '/payment-method',
    '/password', '/security', '/two-factor', '/2fa', '/taxpayer', '/tax-id',
    '/ssn', '/identity', '/kyc', '/verify-id', '/signin', '/login',
  ],
  sync_policy: {
    minDelayMs: 1800,
    maxDelayMs: 3600,
    maxPagesPerSync: 2,
    circuitBreakerCooldownMs: DEFAULT_COOLDOWN_MS,
    syncEndpoints: [
      {
        key: 'orders',
        path_template: '/api/v3/ajax/shop/{shopId}/receipts?limit=50&offset=0&include_transactions=true',
        fallback_paths: [
          '/api/v3/ajax/bespoke/shop/{shopId}/orders/search?limit=50&offset=0',
          '/your/orders/sold?ref=seller-platform-mcnav',
        ],
      },
      {
        key: 'listings',
        path_template: '/api/v3/ajax/shop/{shopId}/listings?state=active&limit=40&offset=0',
        fallback_paths: [
          '/api/v3/ajax/bespoke/shop/{shopId}/listings/search?state=active&limit=40',
          '/your/shops/me/tools/listings',
        ],
      },
      {
        key: 'stats',
        path_template: '/api/v3/ajax/shop/{shopId}/stats/overview?date_range=last_30',
        fallback_paths: ['/your/shops/me/stats'],
      },
      {
        key: 'finances',
        path_template: '/api/v3/ajax/shop/{shopId}/payment-account/ledger-entries?limit=30',
        fallback_paths: ['/your/shops/me/finances'],
      },
      {
        key: 'reviews',
        path_template: '/api/v3/ajax/shop/{shopId}/reviews?limit=25',
        fallback_paths: ['/your/shops/me/reviews'],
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
  var lo = Math.max(1500, Number(minMs) || 1800);
  var hi = Math.max(lo + 200, Number(maxMs) || 3600);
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

    // Harvest full live state (orders JSON, listings, stats, finances) from any open /your/* Seller Manager tabs
    try {
      var sellerTabs = await chrome.tabs.query({ url: 'https://www.etsy.com/your/*' });
      for (var st = 0; st < Math.min(sellerTabs.length, 4); st++) {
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
        collectedItems.push({
          category: 'shop_overview',
          sourceUrl: dashRes.finalUrl || 'https://www.etsy.com/your/shops/me/dashboard',
          payload: dashRes.payload,
        });
      }
      await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
    }

    // STEP 2: Fetch public shop page /shop/{shopName} for guaranteed KPIs (sales, active listings, reviews, icon, cards)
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
        collectedItems.push({
          category: 'shop_overview',
          sourceUrl: 'https://www.etsy.com' + shopPath,
          payload: publicShopRes.payload,
        });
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

    // STEP 3+: STRICTLY SEQUENTIAL LOOP OVER SELLER ENDPOINTS (WITH FALLBACK PATHS) — NEVER Promise.all!
    for (var i = 0; i < endpoints.length; i++) {
      var ep = endpoints[i];
      var stepNum = i + 3;
      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'running',
          step: stepNum,
          totalSteps: totalSteps,
          stepLabel: 'Senkronize ediliyor: ' + ep.key + ' (' + stepNum + '/' + totalSteps + ')...',
        },
      });

      var candidatePaths = [];
      if (ep.path_template) {
        var primaryPath = String(ep.path_template);
        if (primaryPath.indexOf('{shopId}') !== -1) {
          if (shopMeta.etsyShopId) {
            candidatePaths.push(primaryPath.replace('{shopId}', String(shopMeta.etsyShopId)));
          }
        } else {
          candidatePaths.push(primaryPath);
        }
      }
      if (Array.isArray(ep.fallback_paths)) {
        for (var f = 0; f < ep.fallback_paths.length; f++) {
          var fp = String(ep.fallback_paths[f] || '');
          if (!fp) continue;
          if (fp.indexOf('{shopId}') !== -1) {
            if (!shopMeta.etsyShopId) continue;
            fp = fp.replace('{shopId}', String(shopMeta.etsyShopId));
          }
          if (fp.indexOf('{shopName}') !== -1) {
            if (!shopMeta.shopName) continue;
            fp = fp.replace('{shopName}', encodeURIComponent(shopMeta.shopName));
          }
          candidatePaths.push(fp);
        }
      }

      var fetchedForEndpoint = false;
      for (var c = 0; c < candidatePaths.length; c++) {
        var reqPath = candidatePaths[c];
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
          collectedItems.push({
            category: ep.key,
            sourceUrl: result.finalUrl || ('https://www.etsy.com' + reqPath),
            payload: result.payload,
          });
          fetchedForEndpoint = true;
          break;
        }

        // Small polite gap before fallback path
        if (c < candidatePaths.length - 1) {
          await sleep(1200);
        }
      }

      // Human-like random jitter between 1800ms and 3600ms before next endpoint
      if (i < endpoints.length - 1 && (fetchedForEndpoint || candidatePaths.length > 0)) {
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
          items: collectedItems,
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

      var syncedShop = syncJson.shopName || shopMeta.shopName || 'Mağaza';
      var totals = syncJson.totals || {};
      var apiInfo = syncJson.apiEnrichment || {};
      var summaryParts = [];
      if (totals.orders > 0) summaryParts.push(totals.orders + ' sipariş');
      var totalListings = Math.max(Number(totals.listings || 0), Number(apiInfo.listingsFetched || 0));
      if (totalListings > 0) summaryParts.push(totalListings + ' ilan');
      var totalSalesCount = Math.max(Number(shopMeta.transactionSoldCount || 0), Number(apiInfo.transactionSoldCount || 0));
      if (totalSalesCount > 0) summaryParts.push(totalSalesCount + ' satış');
      var totalReviews = Math.max(Number(totals.reviews || 0), Number(apiInfo.reviewsFetched || 0));
      if (totalReviews > 0) summaryParts.push(totalReviews + ' yorum');
      if (apiInfo.currencyCode) summaryParts.push(apiInfo.currencyCode);
      var detailText = summaryParts.length > 0 ? ' (' + summaryParts.join(', ') + ')' : '';

      if (apiInfo.currencyCode || apiInfo.etsyShopId || syncedShop) {
        void saveCachedSellerIdentity({
          shopId: apiInfo.etsyShopId || syncJson.etsyShopId || shopMeta.etsyShopId,
          shopName: syncedShop,
          currencyCode: apiInfo.currencyCode || shopMeta.currencyCode,
        });
      }

      void notifyPodsyTabsSyncComplete(syncedShop, totals);

      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'done',
          step: totalSteps,
          totalSteps: totalSteps,
          totals: totals,
          message: syncedShop + ' senkronize edildi' + detailText + '.',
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
