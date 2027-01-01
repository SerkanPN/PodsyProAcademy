/**
 * Podsy Pro v3.0.2 — MAIN World Passive Network Interceptor, Seller Identity & Controlled Fetch Bridge
 *
 * Security & Stability Guarantees:
 * 1. Strictly passive observation of Etsy's own JSON XHR/fetch responses.
 * 2. Never captures banking, payout, card, password, security, tax, or identity URLs.
 * 3. Every hook is wrapped in try/catch so Etsy's page scripts can never break.
 * 4. Controlled fetch proxy accepts ONLY relative Etsy paths (/api/, /your/, /shop/),
 *    attaches Etsy's own page CSRF token, extracts structured data from both JSON and HTML
 *    fallback pages, and immediately flags HTTP 403/429 or CAPTCHA challenges for cooldown.
 */
(function initPodsyMainInterceptor() {
  'use strict';

  if (window.__PODSY_INTERCEPTOR_V3__) return;
  window.__PODSY_INTERCEPTOR_V3__ = true;

  var ETSY_ORIGIN = 'https://www.etsy.com';
  var MAX_PAYLOAD_BYTES = 1_500_000;

  var DEFAULT_BLOCKED_PATTERNS = [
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
  ];

  var DEFAULT_PASSIVE_RULES = [
    {
      key: 'messages',
      url_patterns: ['/conversations', '/messages/', '/member/conversations'],
      methods: ['GET'],
      throttle_ms: 3000,
    },
    {
      key: 'orders',
      url_patterns: ['/receipts', '/orders/search', '/your/orders/sold', '/specs/order', '/order-list'],
      methods: ['GET', 'POST'],
      throttle_ms: 4000,
    },
    {
      key: 'listings',
      url_patterns: ['/listings/manager', '/listings/search', '/listings/active', '/tools/listings', '/listings?'],
      methods: ['GET'],
      throttle_ms: 5000,
    },
    {
      key: 'finances',
      url_patterns: ['/finances/ledger', '/payment-account', '/ledger-entries', '/monthly-statement'],
      methods: ['GET'],
      throttle_ms: 10000,
    },
    {
      key: 'ads',
      url_patterns: ['/advertising/', '/promoted-listings', '/etsy-ads', '/campaigns'],
      methods: ['GET'],
      throttle_ms: 10000,
    },
    {
      key: 'reviews',
      url_patterns: ['/reviews', '/feedback'],
      methods: ['GET'],
      throttle_ms: 10000,
    },
    {
      key: 'stats',
      url_patterns: ['/stats/', '/shop-stats', '/dashboard/stats', '/traffic'],
      methods: ['GET'],
      throttle_ms: 10000,
    },
  ];

  var state = {
    enabled: true,
    blockedPatterns: DEFAULT_BLOCKED_PATTERNS.slice(),
    passiveRules: DEFAULT_PASSIVE_RULES.slice(),
    lastEmitByKey: Object.create(null),
    learnedIdentity: {
      shopId: null,
      shopName: null,
      currencyCode: null,
      iconUrl: null,
    },
  };

  function isEtsyPageOrigin() {
    try {
      return window.location.origin === ETSY_ORIGIN;
    } catch {
      return false;
    }
  }

  function normalizeUrl(rawUrl) {
    try {
      var parsed = new URL(String(rawUrl || ''), window.location.href);
      if (parsed.origin !== ETSY_ORIGIN) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function isBlockedUrl(parsedUrl) {
    var hay = (parsedUrl.pathname + parsedUrl.search).toLowerCase();
    var list = state.blockedPatterns || DEFAULT_BLOCKED_PATTERNS;
    for (var i = 0; i < list.length; i++) {
      var pat = String(list[i] || '').toLowerCase();
      if (pat && hay.indexOf(pat) !== -1) return true;
    }
    for (var j = 0; j < DEFAULT_BLOCKED_PATTERNS.length; j++) {
      if (hay.indexOf(DEFAULT_BLOCKED_PATTERNS[j]) !== -1) return true;
    }
    return false;
  }

  function cleanShopName(val) {
    if (typeof val !== 'string') return null;
    var trimmed = val.trim();
    if (!trimmed || trimmed.length < 2 || trimmed.length > 100) return null;
    var lower = trimmed.toLowerCase();
    if (
      lower === 'me' ||
      lower === 'my etsy shop' ||
      lower === 'shop' ||
      lower === 'shops' ||
      lower === 'tools' ||
      lower === 'dashboard' ||
      lower === 'orders'
    ) {
      return null;
    }
    if (!/^[A-Za-z0-9_.\- ]+$/.test(trimmed)) return null;
    return trimmed;
  }

  function rememberIdentity(partial) {
    if (!partial || typeof partial !== 'object') return;
    var sid = Number(partial.shopId || partial.shop_id || 0);
    if (Number.isFinite(sid) && sid > 1000) {
      state.learnedIdentity.shopId = Math.trunc(sid);
    }
    var sname = cleanShopName(partial.shopName || partial.shop_name);
    if (sname) {
      state.learnedIdentity.shopName = sname;
    }
    if (typeof partial.currencyCode === 'string' && /^[A-Z]{3}$/i.test(partial.currencyCode.trim())) {
      state.learnedIdentity.currencyCode = partial.currencyCode.trim().toUpperCase();
    }
    if (typeof partial.iconUrl === 'string' && partial.iconUrl.indexOf('http') === 0) {
      state.learnedIdentity.iconUrl = partial.iconUrl;
    }
  }

  function extractIdentityFromUrl(urlStr) {
    var s = String(urlStr || '');
    var idM = s.match(/\/api\/v3\/ajax\/(?:bespoke\/)?shop\/(\d{4,12})\b/i);
    if (idM && idM[1]) {
      rememberIdentity({ shopId: Number(idM[1]) });
    }
    var nameM = s.match(/\/your\/shops\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
    if (nameM && nameM[1]) {
      rememberIdentity({ shopName: decodeURIComponent(nameM[1]) });
    }
  }

  function scanObjectForShopIdentity(obj, depth) {
    if (!obj || typeof obj !== 'object' || depth > 4) return;
    if (Array.isArray(obj)) {
      for (var a = 0; a < Math.min(obj.length, 6); a++) {
        scanObjectForShopIdentity(obj[a], depth + 1);
      }
      return;
    }
    if (obj.shop_id || obj.shopId || obj.seller_shop_id) {
      rememberIdentity({ shopId: obj.shop_id || obj.shopId || obj.seller_shop_id });
    }
    if (obj.shop_name || obj.shopName) {
      rememberIdentity({ shopName: obj.shop_name || obj.shopName });
    }
    if (obj.currency_code || obj.shop_currency) {
      rememberIdentity({ currencyCode: obj.currency_code || obj.shop_currency });
    }
    var interestingKeys = ['shop', 'shop_data', 'shop_info', 'current_shop', 'user_shop', 'seller_shop', 'data', 'output', 'initial_data'];
    for (var k = 0; k < interestingKeys.length; k++) {
      var key = interestingKeys[k];
      if (obj[key] && typeof obj[key] === 'object') {
        scanObjectForShopIdentity(obj[key], depth + 1);
      }
    }
  }

  function getCsrfToken() {
    try {
      var meta = document.querySelector('meta[name="csrf_nonce"], meta[name="csrf-token"]');
      if (meta && meta.getAttribute('content')) return meta.getAttribute('content');
      if (window.Etsy && window.Etsy.Context && window.Etsy.Context.data && window.Etsy.Context.data.csrf_nonce) {
        return String(window.Etsy.Context.data.csrf_nonce);
      }
    } catch {
      // Ignore
    }
    return '';
  }

  function readMainWorldSellerIdentity() {
    var result = {
      shopId: state.learnedIdentity.shopId || null,
      shopName: state.learnedIdentity.shopName || null,
      currencyCode: state.learnedIdentity.currencyCode || null,
      iconUrl: state.learnedIdentity.iconUrl || null,
      isSellerPage: window.location.pathname.indexOf('/your/') === 0,
    };

    try {
      extractIdentityFromUrl(window.location.href);

      // 1. Inspect window.Etsy.Context.data (Etsy's primary global state in MAIN world)
      if (window.Etsy && window.Etsy.Context && window.Etsy.Context.data) {
        var ctx = window.Etsy.Context.data;
        scanObjectForShopIdentity(ctx, 0);
        if (ctx.shop_id) rememberIdentity({ shopId: ctx.shop_id });
        if (ctx.shop_name) rememberIdentity({ shopName: ctx.shop_name });
        if (ctx.user_shop_id) rememberIdentity({ shopId: ctx.user_shop_id });
        if (ctx.user_shop_name) rememberIdentity({ shopName: ctx.user_shop_name });
        if (ctx.seller_shop_id) rememberIdentity({ shopId: ctx.seller_shop_id });
        if (ctx.seller_shop_name) rememberIdentity({ shopName: ctx.seller_shop_name });
        if (ctx.shop_currency || ctx.currency_code) {
          rememberIdentity({ currencyCode: ctx.shop_currency || ctx.currency_code });
        }
      }

      // 2. Inspect window.__INITIAL_STATE__ or window.Etsy.initialData if present
      if (window.__INITIAL_STATE__) {
        scanObjectForShopIdentity(window.__INITIAL_STATE__, 0);
      }

      // 3. Scan DOM seller navigation links (/your/shops/{ShopName}/...)
      var yourLinks = document.querySelectorAll('a[href*="/your/shops/"]');
      for (var i = 0; i < yourLinks.length; i++) {
        var href = yourLinks[i].getAttribute('href') || '';
        var ym = href.match(/\/your\/shops\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
        if (ym && ym[1] && cleanShopName(decodeURIComponent(ym[1]))) {
          rememberIdentity({ shopName: decodeURIComponent(ym[1]) });
          break;
        }
      }

      // 4. On /your/* pages, check sidebar/header shop link (/shop/{ShopName}) & inline scripts
      if (window.location.pathname.indexOf('/your/') === 0) {
        var shopLinks = document.querySelectorAll('a[href*="/shop/"]');
        for (var j = 0; j < shopLinks.length; j++) {
          var shref = shopLinks[j].getAttribute('href') || '';
          var sm = shref.match(/\/shop\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
          if (sm && sm[1] && cleanShopName(sm[1])) {
            rememberIdentity({ shopName: sm[1] });
            break;
          }
        }

        // Scan inline scripts for shop_id and shop_name
        var scripts = document.scripts || [];
        for (var s = 0; s < scripts.length; s++) {
          var txt = scripts[s].textContent || '';
          if (!txt || txt.length > 400000) continue;
          if (!state.learnedIdentity.shopId && txt.indexOf('shop_id') !== -1) {
            var idm = txt.match(/"(?:user_shop_id|seller_shop_id|shop_id)"\s*:\s*"?(\d{4,12})"?/);
            if (idm && idm[1]) rememberIdentity({ shopId: Number(idm[1]) });
          }
          if (!state.learnedIdentity.shopName && txt.indexOf('shop_name') !== -1) {
            var nm = txt.match(/"(?:user_shop_name|seller_shop_name|shop_name)"\s*:\s*"([A-Za-z0-9_.\- ]{2,80})"/);
            if (nm && nm[1]) rememberIdentity({ shopName: nm[1] });
          }
          if (state.learnedIdentity.shopId && state.learnedIdentity.shopName) break;
        }
      }

      result.shopId = state.learnedIdentity.shopId || null;
      result.shopName = state.learnedIdentity.shopName || null;
      result.currencyCode = state.learnedIdentity.currencyCode || null;
      result.iconUrl = state.learnedIdentity.iconUrl || null;
    } catch {
      // Ignore
    }
    return result;
  }

  function parseNumberStr(raw) {
    if (typeof raw === 'number' && isFinite(raw)) return raw;
    if (!raw) return 0;
    var cleaned = String(raw).replace(/[^0-9.,]/g, '');
    if (!cleaned) return 0;
    if (cleaned.indexOf(',') !== -1 && cleaned.indexOf('.') !== -1) {
      cleaned = cleaned.replace(/,/g, '');
    } else if (cleaned.indexOf(',') !== -1 && cleaned.split(',')[1] && cleaned.split(',')[1].length === 3) {
      cleaned = cleaned.replace(/,/g, '');
    } else if (cleaned.indexOf(',') !== -1) {
      cleaned = cleaned.replace(',', '.');
    }
    var n = Number(cleaned);
    return isFinite(n) ? n : 0;
  }

  function extractStructuredDataFromHtml(htmlText, finalUrl, requestedPath) {
    var out = {
      _fromHtml: true,
      final_url: finalUrl || requestedPath || '',
      shop_id: null,
      shop_name: null,
      currency_code: null,
      icon_url: null,
      transaction_sold_count: null,
      listing_active_count: null,
      review_count: null,
      review_average: null,
      orders: [],
      listings: [],
      stats: null,
    };

    try {
      // 1. Extract shopName from final redirected URL (e.g., /your/shops/TrendPosterWallArt/dashboard or /shop/TrendPosterWallArt)
      var finalStr = String(finalUrl || '');
      var urlYourM = finalStr.match(/\/your\/shops\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
      if (urlYourM && urlYourM[1]) {
        var yn = cleanShopName(decodeURIComponent(urlYourM[1]));
        if (yn) out.shop_name = yn;
      }
      var urlShopM = finalStr.match(/\/shop\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
      if (!out.shop_name && urlShopM && urlShopM[1]) {
        var sn = cleanShopName(decodeURIComponent(urlShopM[1]));
        if (sn) out.shop_name = sn;
      }

      // 2. Regex extraction from embedded JSON blobs in HTML
      var idM = htmlText.match(/"(?:user_shop_id|seller_shop_id|shop_id)"\s*:\s*"?(\d{4,12})"?/);
      if (idM && idM[1]) out.shop_id = Number(idM[1]);

      if (!out.shop_name) {
        var nameM = htmlText.match(/"(?:user_shop_name|seller_shop_name|shop_name)"\s*:\s*"([A-Za-z0-9_.\- ]{2,80})"/);
        if (nameM && nameM[1]) {
          var cn = cleanShopName(nameM[1]);
          if (cn) out.shop_name = cn;
        }
      }

      // Check /your/shops/{name} links inside HTML (Seller Manager sidebar ALWAYS has this!)
      if (!out.shop_name) {
        var linkM = htmlText.match(/\/your\/shops\/([A-Za-z0-9_-]{2,80})\/(?:dashboard|tools|stats|listings|orders|finances)/i);
        if (linkM && linkM[1]) {
          var ln = cleanShopName(decodeURIComponent(linkM[1]));
          if (ln) out.shop_name = ln;
        }
      }

      var currM = htmlText.match(/"(?:shop_currency|currency_code)"\s*:\s*"([A-Z]{3})"/);
      if (currM && currM[1]) out.currency_code = currM[1];

      var soldM = htmlText.match(/"(?:transaction_sold_count|num_sales|sales_count)"\s*:\s*(\d+)/);
      if (soldM && soldM[1]) out.transaction_sold_count = Number(soldM[1]);

      var activeM = htmlText.match(/"(?:listing_active_count|active_listing_count|num_active_listings)"\s*:\s*(\d+)/);
      if (activeM && activeM[1]) out.listing_active_count = Number(activeM[1]);

      var revCountM = htmlText.match(/"(?:review_count|num_reviews|rating_count)"\s*:\s*(\d+)/);
      if (revCountM && revCountM[1]) out.review_count = Number(revCountM[1]);

      var revAvgM = htmlText.match(/"(?:review_average|average_rating|rating_value)"\s*:\s*"?(\d(?:\.\d+)?)"?/);
      if (revAvgM && revAvgM[1]) {
        var avg = Number(revAvgM[1]);
        if (avg > 0 && avg <= 5) out.review_average = avg;
      }

      var iconM = htmlText.match(/"(?:icon_url_fullxfull|shop_icon_url|icon_url)"\s*:\s*"(https?:\\?\/\\?\/[^"]+)"/);
      if (iconM && iconM[1]) {
        out.icon_url = iconM[1].replace(/\\\//g, '/');
      }

      // 3. Parse HTML safely with DOMParser to extract JSON-LD, public shop KPIs, listings, and seller orders
      var parser = new DOMParser();
      var doc = parser.parseFromString(htmlText, 'text/html');

      // JSON-LD (always present on /shop/{shopName})
      var ldScripts = doc.querySelectorAll('script[type="application/ld+json"]');
      for (var i = 0; i < ldScripts.length; i++) {
        try {
          var parsed = JSON.parse(ldScripts[i].textContent || '');
          var items = Array.isArray(parsed) ? parsed : [parsed];
          for (var j = 0; j < items.length; j++) {
            var item = items[j];
            if (!item || typeof item !== 'object') continue;
            if (item.aggregateRating) {
              var rc = Number(item.aggregateRating.reviewCount || item.aggregateRating.ratingCount || 0);
              var rv = Number(item.aggregateRating.ratingValue || 0);
              if (rc > 0 && !out.review_count) out.review_count = rc;
              if (rv > 0 && rv <= 5 && !out.review_average) out.review_average = rv;
            }
            if (item.logo && typeof item.logo === 'string' && !out.icon_url) {
              out.icon_url = item.logo;
            }
            if (item.name && !out.shop_name && (item['@type'] === 'Organization' || item['@type'] === 'Store' || item['@type'] === 'LocalBusiness')) {
              var ldName = cleanShopName(item.name);
              if (ldName) out.shop_name = ldName;
            }
          }
        } catch {
          // Ignore malformed JSON-LD
        }
      }

      // Extract visible text metrics on /shop/{shopName}
      var bodyText = doc.body ? (doc.body.textContent || '').replace(/\s+/g, ' ') : '';
      if (!out.transaction_sold_count) {
        var txtSales = bodyText.match(/([\d,]+)\s+(?:Sales|Satış)\b/i);
        if (txtSales && txtSales[1]) out.transaction_sold_count = Math.trunc(parseNumberStr(txtSales[1]));
      }
      if (!out.listing_active_count) {
        var txtAll = bodyText.match(/\bAll\s*\(\s*([\d,]+)\s*\)/i);
        if (txtAll && txtAll[1]) out.listing_active_count = Math.trunc(parseNumberStr(txtAll[1]));
      }

      // Extract listing cards present in HTML (/shop/{name} or /your/shops/me/tools/listings)
      var seenLids = Object.create(null);
      var listingCards = doc.querySelectorAll('[data-listing-id]');
      for (var c = 0; c < listingCards.length && out.listings.length < 48; c++) {
        var card = listingCards[c];
        var lid = Number(card.getAttribute('data-listing-id') || 0);
        if (!lid || lid <= 0 || seenLids[lid]) continue;
        seenLids[lid] = true;
        var titleEl = card.querySelector('h3, h2, .v2-listing-card__title, [data-listing-title]');
        var priceEl = card.querySelector('.currency-value, [data-price]');
        var imgEl = card.querySelector('img');
        var linkEl = card.tagName === 'A' ? card : card.querySelector('a[href*="/listing/"]');
        var titleTxt = titleEl ? (titleEl.textContent || '').trim() : (card.getAttribute('title') || '');
        out.listings.push({
          listing_id: lid,
          title: (titleTxt || 'Listing #' + lid).slice(0, 300),
          price: priceEl ? parseNumberStr(priceEl.textContent) : 0,
          currency_code: out.currency_code || 'USD',
          state: 'active',
          image_url: imgEl ? (imgEl.getAttribute('src') || imgEl.getAttribute('data-src') || null) : null,
          url: linkEl && linkEl.getAttribute('href') ? new URL(linkEl.getAttribute('href'), ETSY_ORIGIN).href : ETSY_ORIGIN + '/listing/' + lid,
        });
      }

      // Extract basic seller orders from /your/orders/sold HTML if present
      if ((finalStr + ' ' + requestedPath).indexOf('/orders') !== -1) {
        var receiptMatches = htmlText.match(/receipt_id["']?\s*[:=]\s*["']?(\d{7,14})["']?/g) || [];
        var seenOrders = Object.create(null);
        for (var r = 0; r < receiptMatches.length && out.orders.length < 40; r++) {
          var rm = receiptMatches[r].match(/(\d{7,14})/);
          if (rm && rm[1] && !seenOrders[rm[1]]) {
            seenOrders[rm[1]] = true;
            out.orders.push({
              receipt_id: Number(rm[1]),
              currency_code: out.currency_code || 'USD',
              status: 'PAID',
            });
          }
        }
      }

      // Remember discovered identity globally
      rememberIdentity({
        shopId: out.shop_id,
        shopName: out.shop_name,
        currencyCode: out.currency_code,
        iconUrl: out.icon_url,
      });
    } catch {
      // Ignore parse failures
    }

    var hasUsefulData = Boolean(
      out.shop_id ||
        out.shop_name ||
        out.transaction_sold_count ||
        out.listing_active_count ||
        out.listings.length > 0 ||
        out.orders.length > 0
    );
    return hasUsefulData ? out : null;
  }

  function matchPassiveCategory(parsedUrl, method) {
    if (!state.enabled) return null;
    if (isBlockedUrl(parsedUrl)) return null;

    var upperMethod = String(method || 'GET').toUpperCase();
    var pathWithQuery = (parsedUrl.pathname + parsedUrl.search).toLowerCase();

    var rules = state.passiveRules || DEFAULT_PASSIVE_RULES;
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      if (!rule || !rule.key) continue;
      var methods = Array.isArray(rule.methods) && rule.methods.length ? rule.methods : ['GET'];
      if (methods.indexOf(upperMethod) === -1) continue;

      var patterns = Array.isArray(rule.url_patterns) ? rule.url_patterns : [];
      for (var p = 0; p < patterns.length; p++) {
        var pat = String(patterns[p] || '').toLowerCase();
        if (!pat) continue;
        if (pat === '/api/v3/ajax/shop/' || pat === '/api/v3/ajax/shop') continue;
        if (pathWithQuery.indexOf(pat) !== -1) {
          return rule;
        }
      }
    }

    if (pathWithQuery.indexOf('/api/v3/ajax/shop/') !== -1 || pathWithQuery.indexOf('/api/v3/ajax/bespoke/shop/') !== -1) {
      if (pathWithQuery.indexOf('receipt') !== -1 || pathWithQuery.indexOf('order') !== -1) {
        return { key: 'orders', throttle_ms: 4000 };
      }
      if (pathWithQuery.indexOf('listing') !== -1) {
        return { key: 'listings', throttle_ms: 5000 };
      }
      if (pathWithQuery.indexOf('stat') !== -1 || pathWithQuery.indexOf('traffic') !== -1) {
        return { key: 'stats', throttle_ms: 10000 };
      }
      if (pathWithQuery.indexOf('ledger') !== -1 || pathWithQuery.indexOf('finance') !== -1 || pathWithQuery.indexOf('payment-account') !== -1) {
        return { key: 'finances', throttle_ms: 10000 };
      }
      if (pathWithQuery.indexOf('review') !== -1 || pathWithQuery.indexOf('feedback') !== -1) {
        return { key: 'reviews', throttle_ms: 10000 };
      }
      if (pathWithQuery.indexOf('ad') !== -1 || pathWithQuery.indexOf('campaign') !== -1 || pathWithQuery.indexOf('promoted') !== -1) {
        return { key: 'ads', throttle_ms: 10000 };
      }
    }

    return null;
  }

  function emitPassiveJson(category, throttleMs, urlStr, payload) {
    try {
      if (!payload || typeof payload !== 'object') return;
      extractIdentityFromUrl(urlStr);
      scanObjectForShopIdentity(payload, 0);
      var identity = readMainWorldSellerIdentity();

      var now = Date.now();
      var last = state.lastEmitByKey[category] || 0;
      var wait = typeof throttleMs === 'number' && throttleMs > 0 ? throttleMs : 4000;
      if (now - last < wait) return;

      var serialized = '';
      try {
        serialized = JSON.stringify(payload);
      } catch {
        return;
      }
      if (!serialized || serialized.length > MAX_PAYLOAD_BYTES) return;

      state.lastEmitByKey[category] = now;
      window.postMessage(
        {
          source: 'PODSY_MAIN_INTERCEPTOR',
          type: 'PODSY_PASSIVE_JSON',
          category: category,
          url: urlStr,
          shopId: identity.shopId || null,
          shopName: identity.shopName || null,
          currencyCode: identity.currencyCode || null,
          payload: JSON.parse(serialized),
        },
        ETSY_ORIGIN
      );
    } catch {
      // Never interfere with host page
    }
  }

  function detectRateLimitOrCaptcha(status, textSample) {
    if (status === 429) return true;
    var sample = String(textSample || '').slice(0, 2500).toLowerCase();
    if (!sample) return status === 403;
    var isChallenge =
      sample.indexOf('datadome') !== -1 ||
      sample.indexOf('captcha-delivery') !== -1 ||
      sample.indexOf('g-recaptcha') !== -1 ||
      sample.indexOf('verify you are human') !== -1 ||
      sample.indexOf('unusual traffic') !== -1;
    return isChallenge;
  }

  // 1. Monkey-patch window.fetch (non-invasive, clones response asynchronously)
  var originalFetch = window.fetch;
  if (typeof originalFetch === 'function') {
    window.fetch = function podsyWrappedFetch(input, init) {
      var promise = originalFetch.apply(this, arguments);
      try {
        if (!isEtsyPageOrigin()) return promise;
        var rawUrl = typeof input === 'string' ? input : input && typeof input.url === 'string' ? input.url : '';
        var method = (init && init.method) || (input && typeof input === 'object' && input.method) || 'GET';
        var parsedUrl = normalizeUrl(rawUrl);
        if (!parsedUrl) return promise;

        extractIdentityFromUrl(parsedUrl.pathname + parsedUrl.search);
        var matchedRule = matchPassiveCategory(parsedUrl, method);
        if (!matchedRule) return promise;

        promise
          .then(function (response) {
            try {
              if (!response || !response.ok) return;
              var contentType = (response.headers && response.headers.get('content-type')) || '';
              if (contentType.toLowerCase().indexOf('json') === -1) return;
              response
                .clone()
                .json()
                .then(function (data) {
                  emitPassiveJson(matchedRule.key, matchedRule.throttle_ms, parsedUrl.pathname + parsedUrl.search, data);
                })
                .catch(function () {});
            } catch {
              // Ignore
            }
          })
          .catch(function () {});
      } catch {
        // Never break original fetch
      }
      return promise;
    };
  }

  // 2. Monkey-patch XMLHttpRequest (passive read on load)
  var XHRProto = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
  if (XHRProto && typeof XHRProto.open === 'function' && typeof XHRProto.send === 'function') {
    var origOpen = XHRProto.open;
    var origSend = XHRProto.send;

    XHRProto.open = function podsyWrappedOpen(method, url) {
      try {
        this.__podsyMeta = { method: String(method || 'GET'), url: String(url || '') };
      } catch {
        // Ignore
      }
      return origOpen.apply(this, arguments);
    };

    XHRProto.send = function podsyWrappedSend() {
      try {
        if (isEtsyPageOrigin() && this.__podsyMeta) {
          var meta = this.__podsyMeta;
          var parsedUrl = normalizeUrl(meta.url);
          if (parsedUrl) extractIdentityFromUrl(parsedUrl.pathname + parsedUrl.search);
          var matchedRule = parsedUrl ? matchPassiveCategory(parsedUrl, meta.method) : null;
          if (matchedRule && parsedUrl) {
            this.addEventListener('load', function () {
              try {
                if (this.status < 200 || this.status >= 300) return;
                var ct = (this.getResponseHeader && this.getResponseHeader('content-type')) || '';
                if (ct.toLowerCase().indexOf('json') === -1) return;
                var rawText = typeof this.responseText === 'string' ? this.responseText : '';
                if (!rawText || rawText.length > MAX_PAYLOAD_BYTES) return;
                var parsed = JSON.parse(rawText);
                emitPassiveJson(matchedRule.key, matchedRule.throttle_ms, parsedUrl.pathname + parsedUrl.search, parsed);
              } catch {
                // Ignore
              }
            });
          }
        }
      } catch {
        // Ignore
      }
      return origSend.apply(this, arguments);
    };
  }

  // 3. Message listener from ISOLATED content.js
  window.addEventListener('message', function (event) {
    try {
      if (event.source !== window || event.origin !== ETSY_ORIGIN) return;
      var data = event.data;
      if (!data || typeof data !== 'object' || data.source !== 'PODSY_ISOLATED_BRIDGE') return;

      if (data.type === 'PODSY_UPDATE_INTERCEPTOR_CONFIG') {
        if (typeof data.enabled === 'boolean') {
          state.enabled = data.enabled;
        }
        if (Array.isArray(data.blocked_url_patterns) && data.blocked_url_patterns.length > 0) {
          state.blockedPatterns = data.blocked_url_patterns;
        }
        if (Array.isArray(data.passive_rules) && data.passive_rules.length > 0) {
          state.passiveRules = data.passive_rules;
        }
        return;
      }

      if (data.type === 'PODSY_READ_SELLER_IDENTITY') {
        var idReqId = String(data.requestId || '');
        var identity = readMainWorldSellerIdentity();
        window.postMessage(
          {
            source: 'PODSY_MAIN_INTERCEPTOR',
            type: 'PODSY_SELLER_IDENTITY_RESULT',
            requestId: idReqId,
            identity: identity,
          },
          ETSY_ORIGIN
        );
        return;
      }

      if (data.type === 'PODSY_CONTROLLED_FETCH') {
        var requestId = String(data.requestId || '');
        var relPath = String(data.path || '');
        if (!requestId || !relPath || relPath.charAt(0) !== '/') return;
        // Restrict strictly to safe Etsy API, seller, or public shop paths
        if (
          relPath.indexOf('/api/') !== 0 &&
          relPath.indexOf('/your/') !== 0 &&
          relPath.indexOf('/shop/') !== 0
        ) {
          window.postMessage(
            {
              source: 'PODSY_MAIN_INTERCEPTOR',
              type: 'PODSY_CONTROLLED_FETCH_RESULT',
              requestId: requestId,
              ok: false,
              status: 400,
              rateLimited: false,
              payload: null,
            },
            ETSY_ORIGIN
          );
          return;
        }

        var checkUrl = normalizeUrl(relPath);
        if (!checkUrl || isBlockedUrl(checkUrl)) {
          window.postMessage(
            {
              source: 'PODSY_MAIN_INTERCEPTOR',
              type: 'PODSY_CONTROLLED_FETCH_RESULT',
              requestId: requestId,
              ok: false,
              status: 403,
              rateLimited: false,
              payload: null,
            },
            ETSY_ORIGIN
          );
          return;
        }

        var isApiPath = relPath.indexOf('/api/') === 0;
        var fetchHeaders = {
          Accept: isApiPath ? 'application/json, text/plain, */*' : 'text/html, application/json, */*',
        };
        if (isApiPath) {
          fetchHeaders['X-Requested-With'] = 'XMLHttpRequest';
          var csrf = getCsrfToken();
          if (csrf) fetchHeaders['x-csrf-token'] = csrf;
        }

        originalFetch
          .call(window, checkUrl.pathname + checkUrl.search, {
            method: 'GET',
            credentials: 'include',
            redirect: 'follow',
            headers: fetchHeaders,
          })
          .then(function (res) {
            var status = res.status;
            var finalUrl = res.url || '';
            var contentType = (res.headers && res.headers.get('content-type')) || '';
            return res.text().then(function (text) {
              var rateLimited = detectRateLimitOrCaptcha(status, text);
              var payload = null;
              if (res.ok && !rateLimited && text) {
                var trimmed = text.trim();
                var looksJson =
                  contentType.toLowerCase().indexOf('json') !== -1 ||
                  trimmed.charAt(0) === '{' ||
                  trimmed.charAt(0) === '[';
                if (looksJson && text.length <= MAX_PAYLOAD_BYTES) {
                  try {
                    payload = JSON.parse(text);
                    scanObjectForShopIdentity(payload, 0);
                  } catch {
                    payload = null;
                  }
                }
                if (!payload && (trimmed.indexOf('<html') !== -1 || trimmed.indexOf('<!doctype') !== -1 || trimmed.indexOf('<body') !== -1 || trimmed.indexOf('shop_id') !== -1)) {
                  payload = extractStructuredDataFromHtml(text.slice(0, 2_500_000), finalUrl, relPath);
                }
              }
              window.postMessage(
                {
                  source: 'PODSY_MAIN_INTERCEPTOR',
                  type: 'PODSY_CONTROLLED_FETCH_RESULT',
                  requestId: requestId,
                  ok: res.ok && !rateLimited && payload !== null,
                  status: status,
                  finalUrl: finalUrl,
                  rateLimited: rateLimited,
                  payload: payload,
                },
                ETSY_ORIGIN
              );
            });
          })
          .catch(function () {
            window.postMessage(
              {
                source: 'PODSY_MAIN_INTERCEPTOR',
                type: 'PODSY_CONTROLLED_FETCH_RESULT',
                requestId: requestId,
                ok: false,
                status: 0,
                rateLimited: false,
                payload: null,
              },
              ETSY_ORIGIN
            );
          });
      }
    } catch {
      // Never break host page
    }
  });
})();
