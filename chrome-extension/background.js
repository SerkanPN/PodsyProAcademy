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
      { key: 'orders', path_template: '/api/v3/ajax/shop/{shopId}/receipts?limit=25&offset=0' },
      { key: 'listings', path_template: '/api/v3/ajax/shop/{shopId}/listings?state=active&limit=40&offset=0' },
      { key: 'stats', path_template: '/api/v3/ajax/shop/{shopId}/stats/overview?date_range=last_30' },
      { key: 'finances', path_template: '/api/v3/ajax/shop/{shopId}/payment-account/ledger-entries?limit=30' },
      { key: 'reviews', path_template: '/api/v3/ajax/shop/{shopId}/reviews?limit=25' },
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

async function getActiveEtsyTab() {
  var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  var active = tabs && tabs[0];
  if (active && active.url && active.url.indexOf('https://www.etsy.com') === 0) {
    return active;
  }
  var allEtsyTabs = await chrome.tabs.query({ url: 'https://www.etsy.com/*' });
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
        shop_id: msg.shopId || null,
        shop_name: msg.shopName || null,
        payload: msg.payload,
      }),
    });

    if (res.ok) {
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
      progress: { status: 'error', message: 'Not connected to Podsy Pro.' },
    });
    return;
  }

  var etsyTab = await getActiveEtsyTab();
  if (!etsyTab || !etsyTab.id) {
    broadcastToExtensionViews({
      type: 'PODSY_SYNC_PROGRESS',
      progress: { status: 'error', message: 'Open an Etsy.com Seller tab first.' },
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

    // Try to detect shopId from active tab if not supplied
    var shopId = requestedShopId || null;
    var shopName = requestedShopName || null;
    if (!shopId || !shopName) {
      var ctxResp = await sendTabMessage(etsyTab.id, { type: 'GET_PAGE_CONTEXT' });
      if (ctxResp && ctxResp.context) {
        shopId = shopId || ctxResp.context.sellerShopId || ctxResp.context.shopId || null;
        shopName = shopName || ctxResp.context.sellerShopName || ctxResp.context.shopName || null;
      }
    }

    var collectedItems = [];
    var totalSteps = endpoints.length;

    // STRICTLY SEQUENTIAL LOOP — NEVER Promise.all!
    for (var i = 0; i < endpoints.length; i++) {
      var ep = endpoints[i];
      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'running',
          step: i + 1,
          totalSteps: totalSteps,
          stepLabel: 'Syncing ' + ep.key + ' (' + (i + 1) + '/' + totalSteps + ')...',
        },
      });

      var path = String(ep.path_template || '');
      if (path.indexOf('{shopId}') !== -1) {
        if (!shopId) {
          // Skip shopId-templated endpoint safely if shopId not detected yet
          continue;
        }
        path = path.replace('{shopId}', String(shopId));
      }

      var result = await sendTabMessage(etsyTab.id, {
        type: 'CONTROLLED_FETCH_PROXY',
        path: path,
      });

      if (result && result.rateLimited) {
        var cooldownMs = Number(policy.circuitBreakerCooldownMs) || DEFAULT_COOLDOWN_MS;
        syncCooldownUntil = Date.now() + cooldownMs;
        chrome.storage.local.set({ podsy_sync_cooldown_until: syncCooldownUntil });
        broadcastToExtensionViews({
          type: 'PODSY_SYNC_PROGRESS',
          progress: {
            status: 'cooldown',
            cooldownUntil: syncCooldownUntil,
            message: 'HTTP ' + result.status + ' or challenge detected. Paused for 15 minutes for safety.',
          },
        });
        return;
      }

      if (result && result.ok && result.payload) {
        collectedItems.push({
          category: ep.key,
          url: path,
          payload: result.payload,
        });
      }

      // Human-like random jitter between 1800ms and 3600ms before next request
      if (i < endpoints.length - 1) {
        await sleep(randomJitter(policy.minDelayMs, policy.maxDelayMs));
      }
    }

    if (collectedItems.length > 0) {
      var syncRes = await fetch(auth.apiBase + '/api/extension/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + auth.token,
        },
        body: JSON.stringify({
          type: 'active_shop_sync_batch',
          shop_id: shopId,
          shop_name: shopName,
          items: collectedItems,
        }),
      });
      var syncJson = await syncRes.json().catch(function () {
        return {};
      });
      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'done',
          step: totalSteps,
          totalSteps: totalSteps,
          totals: syncJson.totals || {},
          message: 'Shop sync complete.',
        },
      });
    } else {
      broadcastToExtensionViews({
        type: 'PODSY_SYNC_PROGRESS',
        progress: {
          status: 'done',
          step: totalSteps,
          totalSteps: totalSteps,
          message: 'Sync completed (navigate Etsy Seller Dashboard pages to passively capture additional sections).',
        },
      });
    }
  } catch (err) {
    broadcastToExtensionViews({
      type: 'PODSY_SYNC_PROGRESS',
      progress: {
        status: 'error',
        message: err && err.message ? err.message : 'Sync interrupted',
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
