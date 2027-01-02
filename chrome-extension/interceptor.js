/**
 * Podsy Pro v3.1.0 — MAIN World Full-Depth Passive JSON Interceptor, Live Seller State Extractor & Controlled Fetch Bridge
 *
 * Security & Stability Guarantees:
 * 1. Strictly passive observation of Etsy's own JSON XHR/fetch responses across /api/v3/ajax/* (GET & POST).
 * 2. Never captures banking, payout, card, password, security, tax, or identity URLs.
 * 3. Per-endpoint (category + pathname + query-page) throttling so count endpoints NEVER block full data lists!
 * 4. Every hook is wrapped in try/catch so Etsy's page scripts can never break.
 * 5. Controlled fetch proxy accepts ONLY relative Etsy paths (/api/, /your/, /shop/),
 *    attaches Etsy's own page CSRF token, and immediately flags HTTP 429 or CAPTCHA challenges.
 */
(function initPodsyMainInterceptor() {
  'use strict';

  if (window.__PODSY_INTERCEPTOR_V3__) return;
  window.__PODSY_INTERCEPTOR_V3__ = true;

  var ETSY_ORIGIN = 'https://www.etsy.com';
  var MAX_PAYLOAD_BYTES = 2_500_000;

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
      url_patterns: ['/conversations', '/messages/', '/member/conversations', '/convo'],
      methods: ['GET', 'POST'],
      throttle_ms: 1200,
    },
    {
      key: 'orders',
      url_patterns: ['/receipts', '/orders/', '/orders?', '/your/orders/sold', '/specs/order', '/order-list', '/sold-orders', '/fulfillment', '/shipments'],
      methods: ['GET', 'POST'],
      throttle_ms: 1000,
    },
    {
      key: 'listings',
      url_patterns: ['/listings/manager', '/listings/search', '/listings/active', '/listings/draft', '/listings/expired', '/listings/inactive', '/listings/sold', '/tools/listings', '/listings?', '/shop-listings', '/inventory'],
      methods: ['GET', 'POST'],
      throttle_ms: 1200,
    },
    {
      key: 'finances',
      url_patterns: ['/finances/ledger', '/payment-account', '/ledger-entries', '/monthly-statement', '/finances/', '/statements', '/billing/'],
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
      key: 'reviews',
      url_patterns: ['/reviews', '/feedback'],
      methods: ['GET', 'POST'],
      throttle_ms: 1800,
    },
    {
      key: 'stats',
      url_patterns: ['/stats/', '/shop-stats', '/dashboard/stats', '/traffic', '/analytics', '/search-terms'],
      methods: ['GET', 'POST'],
      throttle_ms: 1800,
    },
    {
      key: 'marketing',
      url_patterns: ['/promotions', '/coupons', '/sales-and-discounts', '/shipping-profiles', '/return-policies', '/production-partners', '/sections'],
      methods: ['GET', 'POST'],
      throttle_ms: 2000,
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
    if (obj.shop_id || obj.shopId || obj.seller_shop_id || obj.user_shop_id) {
      rememberIdentity({ shopId: obj.shop_id || obj.shopId || obj.seller_shop_id || obj.user_shop_id });
    }
    if (obj.shop_name || obj.shopName || obj.seller_shop_name || obj.user_shop_name) {
      rememberIdentity({ shopName: obj.shop_name || obj.shopName || obj.seller_shop_name || obj.user_shop_name });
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

      if (window.__INITIAL_STATE__) {
        scanObjectForShopIdentity(window.__INITIAL_STATE__, 0);
      }

      var yourLinks = document.querySelectorAll('a[href*="/your/shops/"]');
      for (var i = 0; i < yourLinks.length; i++) {
        var href = yourLinks[i].getAttribute('href') || '';
        var ym = href.match(/\/your\/shops\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
        if (ym && ym[1] && cleanShopName(decodeURIComponent(ym[1]))) {
          rememberIdentity({ shopName: decodeURIComponent(ym[1]) });
          break;
        }
      }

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
      if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
        cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      } else {
        cleaned = cleaned.replace(/,/g, '');
      }
    } else if (cleaned.indexOf(',') !== -1 && cleaned.split(',')[1] && cleaned.split(',')[1].length === 3) {
      cleaned = cleaned.replace(/,/g, '');
    } else if (cleaned.indexOf(',') !== -1) {
      cleaned = cleaned.replace(',', '.');
    }
    var n = Number(cleaned);
    return isFinite(n) ? n : 0;
  }

  function detectCurrencyFromMoneyText(raw) {
    var s = String(raw || '');
    if (s.indexOf('TRY') !== -1 || s.indexOf('₺') !== -1 || s.indexOf('TL') !== -1) return 'TRY';
    if (s.indexOf('EUR') !== -1 || s.indexOf('€') !== -1) return 'EUR';
    if (s.indexOf('GBP') !== -1 || s.indexOf('£') !== -1) return 'GBP';
    if (s.indexOf('CAD') !== -1 || s.indexOf('CA$') !== -1) return 'CAD';
    if (s.indexOf('AUD') !== -1 || s.indexOf('A$') !== -1) return 'AUD';
    if (s.indexOf('IDR') !== -1 || s.indexOf('Rp') !== -1) return 'IDR';
    if (s.indexOf('USD') !== -1 || s.indexOf('$') !== -1) return 'USD';
    return null;
  }

  /**
   * Deeply extracts live Seller Manager orders/listings/stats directly from
   * window.Etsy.Context.data, inline JSON scripts, and Orders DOM on /your/*.
   */
  function extractLivePageState() {
    var identity = readMainWorldSellerIdentity();
    var captured = [];
    var seenHashes = Object.create(null);

    function pushUnique(category, payloadObj) {
      try {
        var ser = JSON.stringify(payloadObj);
        if (!ser || ser.length > MAX_PAYLOAD_BYTES) return;
        var sig = category + ':' + ser.length + ':' + ser.slice(0, 160);
        if (seenHashes[sig]) return;
        seenHashes[sig] = true;
        captured.push({
          category: category,
          sourceUrl: window.location.href,
          payload: JSON.parse(ser),
        });
      } catch {
        // Ignore unserializable objects
      }
    }

    try {
      // 1. Inspect ALL global state containers & inline JSON scripts for ALL Seller Manager domains
      var roots = [];
      if (window.Etsy && window.Etsy.Context && window.Etsy.Context.data) {
        roots.push(window.Etsy.Context.data);
      }
      if (window.__INITIAL_STATE__) {
        roots.push(window.__INITIAL_STATE__);
      }
      if (window.__PRELOADED_STATE__) {
        roots.push(window.__PRELOADED_STATE__);
      }

      var jsonScripts = document.querySelectorAll('script[type="application/json"]');
      for (var js = 0; js < jsonScripts.length; js++) {
        var rawTxt = jsonScripts[js].textContent || '';
        if (!rawTxt || rawTxt.length > 1_600_000) continue;
        try {
          var parsedJson = JSON.parse(rawTxt);
          if (parsedJson && typeof parsedJson === 'object') {
            roots.push(parsedJson);
          }
        } catch {
          // Ignore malformed script json
        }
      }

      var pathname = window.location.pathname.toLowerCase();

      for (var r = 0; r < roots.length; r++) {
        var rootObj = roots[r];
        scanObjectForShopIdentity(rootObj, 0);
        var serialized = '';
        try {
          serialized = JSON.stringify(rootObj);
        } catch {
          continue;
        }
        if (!serialized || serialized.length > MAX_PAYLOAD_BYTES) continue;

        if (
          serialized.indexOf('"receipt_id"') !== -1 ||
          serialized.indexOf('"seller_orders"') !== -1 ||
          serialized.indexOf('"orders_by_id"') !== -1 ||
          serialized.indexOf('"receipts"') !== -1 ||
          (serialized.indexOf('"order_id"') !== -1 && serialized.indexOf('"buyer') !== -1)
        ) {
          pushUnique('orders', rootObj);
        }
        if (
          serialized.indexOf('"listing_id"') !== -1 &&
          (pathname.indexOf('/listing') !== -1 ||
            serialized.indexOf('"num_favorers"') !== -1 ||
            serialized.indexOf('"draft_listings"') !== -1 ||
            serialized.indexOf('"active_listings"') !== -1)
        ) {
          pushUnique('listings', rootObj);
        }
        if (
          serialized.indexOf('"total_views"') !== -1 ||
          serialized.indexOf('"conversion_rate"') !== -1 ||
          serialized.indexOf('"traffic_sources"') !== -1 ||
          serialized.indexOf('"search_terms"') !== -1 ||
          (serialized.indexOf('"visits"') !== -1 && serialized.indexOf('"views"') !== -1)
        ) {
          pushUnique('stats', rootObj);
        }
        if (
          serialized.indexOf('"ledger_entries"') !== -1 ||
          serialized.indexOf('"entry_id"') !== -1 ||
          serialized.indexOf('"current_balance"') !== -1 ||
          serialized.indexOf('"available_for_deposit"') !== -1 ||
          serialized.indexOf('"monthly_statement"') !== -1
        ) {
          pushUnique('finances', rootObj);
        }
        if (
          serialized.indexOf('"ad_spend"') !== -1 ||
          serialized.indexOf('"promoted_listings"') !== -1 ||
          serialized.indexOf('"orders_from_ads"') !== -1 ||
          serialized.indexOf('"daily_budget"') !== -1 ||
          (pathname.indexOf('/advertising') !== -1 && serialized.indexOf('"spend"') !== -1)
        ) {
          pushUnique('ads', rootObj);
        }
        if (
          serialized.indexOf('"conversations"') !== -1 ||
          serialized.indexOf('"conversation_id"') !== -1 ||
          serialized.indexOf('"thread_id"') !== -1
        ) {
          pushUnique('messages', rootObj);
        }
        if (
          serialized.indexOf('"review_text"') !== -1 ||
          (serialized.indexOf('"reviews"') !== -1 && serialized.indexOf('"rating"') !== -1)
        ) {
          pushUnique('reviews', rootObj);
        }
        if (
          serialized.indexOf('"shipping_profiles"') !== -1 ||
          serialized.indexOf('"shop_sections"') !== -1 ||
          serialized.indexOf('"promotions"') !== -1 ||
          serialized.indexOf('"coupons"') !== -1 ||
          serialized.indexOf('"return_policies"') !== -1
        ) {
          pushUnique('marketing', rootObj);
        }
      }

      // 2. Rich DOM extraction on /your/orders/* (if orders are rendered in DOM)
      if (pathname.indexOf('/your/orders') === 0) {
        var domOrders = extractDetailedOrdersFromDom(document, identity.currencyCode);
        if (domOrders.length > 0) {
          pushUnique('orders', { orders: domOrders, _source: 'seller_orders_dom' });
        }
      }
    } catch {
      // Non-blocking
    }

    return {
      identity: readMainWorldSellerIdentity(),
      url: window.location.href,
      items: captured,
    };
  }

  function extractDetailedOrdersFromDom(doc, fallbackCurrency) {
    var orders = [];
    var seen = Object.create(null);
    try {
      // Find containers that hold an individual order / receipt
      var orderContainers = doc.querySelectorAll(
        '[data-receipt-id], [data-order-id], [data-test-id*="order-row"], .panel-body-row, .flag-body, article'
      );

      for (var i = 0; i < orderContainers.length && orders.length < 50; i++) {
        var el = orderContainers[i];
        var rawId =
          el.getAttribute('data-receipt-id') ||
          el.getAttribute('data-order-id') ||
          '';

        if (!rawId) {
          var receiptLink = el.querySelector('a[href*="/your/orders/sold/"], a[href*="order_id="], a[href*="/receipt/"]');
          if (receiptLink) {
            var hm = (receiptLink.getAttribute('href') || '').match(/(\d{8,14})/);
            if (hm && hm[1]) rawId = hm[1];
          }
        }
        if (!rawId) {
          var txtIdM = (el.textContent || '').match(/#(\d{8,14})\b/);
          if (txtIdM && txtIdM[1]) rawId = txtIdM[1];
        }

        var receiptId = Number(rawId);
        if (!receiptId || receiptId < 1000000 || seen[receiptId]) continue;

        var fullText = (el.textContent || '').replace(/\s+/g, ' ').trim();
        // Skip container if it's a huge wrapper holding multiple orders
        var allIdsInEl = fullText.match(/#\d{8,14}\b/g) || [];
        if (allIdsInEl.length > 2) continue;

        seen[receiptId] = true;

        // Extract money total + currency
        var moneyMatch = fullText.match(/(?:US\$|CA\$|A\$|€|£|₺|Rp|\$|USD|EUR|GBP|TRY|IDR)\s?[\d.,]+|[\d.,]+\s?(?:USD|EUR|GBP|TRY|TL|IDR)/i);
        var grandTotal = moneyMatch ? parseNumberStr(moneyMatch[0]) : 0;
        var currency = (moneyMatch ? detectCurrencyFromMoneyText(moneyMatch[0]) : null) || fallbackCurrency || null;

        // Extract buyer name
        var buyerEl = el.querySelector('a[href*="/people/"], [data-test-id*="buyer"], .buyer-name, strong, h3, h4');
        var buyerName = buyerEl ? (buyerEl.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120) : '';
        if (buyerName && /^#?\d+$/.test(buyerName)) buyerName = '';

        // Extract listing items inside order card
        var items = [];
        var itemLinks = el.querySelectorAll('a[href*="/listing/"]');
        var seenLids = Object.create(null);
        for (var j = 0; j < itemLinks.length; j++) {
          var lhref = itemLinks[j].getAttribute('href') || '';
          var lm = lhref.match(/\/listing\/(\d{6,14})/);
          var lid = lm ? Number(lm[1]) : 0;
          var title = (itemLinks[j].textContent || '').replace(/\s+/g, ' ').trim();
          if (!title || (lid && seenLids[lid])) continue;
          if (lid) seenLids[lid] = true;
          var qtyM = fullText.match(/(?:Quantity|Qty|Adet)\s*:?\s*(\d+)/i);
          items.push({
            listing_id: lid || null,
            title: title.slice(0, 240),
            quantity: qtyM ? Math.max(1, Number(qtyM[1])) : 1,
            price: grandTotal > 0 && itemLinks.length === 1 ? grandTotal : 0,
          });
        }

        // Extract shipped / paid status
        var isShipped = /\b(shipped|completed|delivered|kargolandı|tamamlandı)\b/i.test(fullText);
        var isPaid = !/\b(unpaid|canceled|cancelled|iptal)\b/i.test(fullText);

        // Extract date string if visible
        var dateM = fullText.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b/i);

        // Only emit if we extracted real detail (total, items, or buyer)
        if (grandTotal > 0 || items.length > 0 || buyerName) {
          orders.push({
            receipt_id: receiptId,
            buyer_name: buyerName || null,
            grandtotal_amount: grandTotal,
            currency_code: currency || undefined,
            is_paid: isPaid,
            is_shipped: isShipped,
            status: isShipped ? 'COMPLETED' : isPaid ? 'PAID' : 'OPEN',
            order_date: dateM ? dateM[0] : undefined,
            items_count: Math.max(1, items.length),
            transactions: items,
          });
        }
      }
    } catch {
      // Ignore DOM extraction errors
    }
    return orders;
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

      var idM = htmlText.match(/"(?:user_shop_id|seller_shop_id|shop_id)"\s*:\s*"?(\d{4,12})"?/);
      if (idM && idM[1]) out.shop_id = Number(idM[1]);

      if (!out.shop_name) {
        var nameM = htmlText.match(/"(?:user_shop_name|seller_shop_name|shop_name)"\s*:\s*"([A-Za-z0-9_.\- ]{2,80})"/);
        if (nameM && nameM[1]) {
          var cn = cleanShopName(nameM[1]);
          if (cn) out.shop_name = cn;
        }
      }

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

      var parser = new DOMParser();
      var doc = parser.parseFromString(htmlText, 'text/html');

      // Extract ALL embedded <script type="application/json"> objects (orders, listings, stats, finances, ads, messages, reviews, marketing!)
      var embeddedJsonScripts = doc.querySelectorAll('script[type="application/json"]');
      for (var es = 0; es < embeddedJsonScripts.length; es++) {
        var esTxt = embeddedJsonScripts[es].textContent || '';
        if (!esTxt || esTxt.length > 1_200_000) continue;
        try {
          var esObj = JSON.parse(esTxt);
          if (esObj && typeof esObj === 'object') {
            scanObjectForShopIdentity(esObj, 0);
            if (esTxt.indexOf('"receipt_id"') !== -1 || esTxt.indexOf('"seller_orders"') !== -1 || esTxt.indexOf('"orders_by_id"') !== -1) {
              out.embedded_orders_json = esObj;
            }
            if (esTxt.indexOf('"ledger_entries"') !== -1 || esTxt.indexOf('"entry_id"') !== -1 || esTxt.indexOf('"current_balance"') !== -1) {
              out.embedded_finances_json = esObj;
            }
            if (esTxt.indexOf('"total_views"') !== -1 || esTxt.indexOf('"traffic_sources"') !== -1 || esTxt.indexOf('"search_terms"') !== -1) {
              out.embedded_stats_json = esObj;
            }
            if (esTxt.indexOf('"ad_spend"') !== -1 || esTxt.indexOf('"promoted_listings"') !== -1 || esTxt.indexOf('"daily_budget"') !== -1) {
              out.embedded_ads_json = esObj;
            }
            if (esTxt.indexOf('"conversations"') !== -1 || esTxt.indexOf('"conversation_id"') !== -1) {
              out.embedded_messages_json = esObj;
            }
            if (esTxt.indexOf('"review_text"') !== -1 || (esTxt.indexOf('"reviews"') !== -1 && esTxt.indexOf('"rating"') !== -1)) {
              out.embedded_reviews_json = esObj;
            }
            if (esTxt.indexOf('"shipping_profiles"') !== -1 || esTxt.indexOf('"promotions"') !== -1 || esTxt.indexOf('"coupons"') !== -1) {
              out.embedded_marketing_json = esObj;
            }
            if (esTxt.indexOf('"listing_id"') !== -1 && (esTxt.indexOf('"state"') !== -1 || esTxt.indexOf('"num_favorers"') !== -1)) {
              out.embedded_listings_json = esObj;
            }
          }
        } catch {
          // Ignore
        }
      }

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
          // Ignore
        }
      }

      var bodyText = doc.body ? (doc.body.textContent || '').replace(/\s+/g, ' ') : '';
      if (!out.transaction_sold_count) {
        var txtSales = bodyText.match(/([\d,]+)\s+(?:Sales|Satış)\b/i);
        if (txtSales && txtSales[1]) out.transaction_sold_count = Math.trunc(parseNumberStr(txtSales[1]));
      }
      if (!out.listing_active_count) {
        var txtAll = bodyText.match(/\bAll\s*\(\s*([\d,]+)\s*\)/i);
        if (txtAll && txtAll[1]) out.listing_active_count = Math.trunc(parseNumberStr(txtAll[1]));
      }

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
          currency_code: out.currency_code || undefined,
          state: 'active',
          image_url: imgEl ? (imgEl.getAttribute('src') || imgEl.getAttribute('data-src') || null) : null,
          url: linkEl && linkEl.getAttribute('href') ? new URL(linkEl.getAttribute('href'), ETSY_ORIGIN).href : ETSY_ORIGIN + '/listing/' + lid,
        });
      }

      // Detailed DOM orders extraction on /your/orders/* (NO empty stub orders!)
      if ((finalStr + ' ' + requestedPath).indexOf('/orders') !== -1) {
        out.orders = extractDetailedOrdersFromDom(doc, out.currency_code);
      }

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
        out.orders.length > 0 ||
        out.embedded_orders_json ||
        out.embedded_finances_json ||
        out.embedded_stats_json ||
        out.embedded_ads_json ||
        out.embedded_messages_json ||
        out.embedded_reviews_json ||
        out.embedded_marketing_json ||
        out.embedded_listings_json
    );
    return hasUsefulData ? out : null;
  }

  function classifyPayloadByContent(payload, pathWithQuery) {
    if (!payload || typeof payload !== 'object') return null;
    try {
      var sample = JSON.stringify(payload).slice(0, 35000);
      if (
        sample.indexOf('"receipt_id"') !== -1 ||
        sample.indexOf('"seller_orders"') !== -1 ||
        sample.indexOf('"orders_by_id"') !== -1 ||
        sample.indexOf('"receipts"') !== -1 ||
        sample.indexOf('"tracking_code"') !== -1 ||
        (sample.indexOf('"order_id"') !== -1 && (sample.indexOf('"buyer') !== -1 || sample.indexOf('"grandtotal') !== -1 || sample.indexOf('"transactions"') !== -1))
      ) {
        return { key: 'orders', throttle_ms: 1000 };
      }
      if (
        sample.indexOf('"ledger_entries"') !== -1 ||
        sample.indexOf('"entry_id"') !== -1 ||
        sample.indexOf('"current_balance"') !== -1 ||
        sample.indexOf('"available_for_deposit"') !== -1 ||
        sample.indexOf('"monthly_statement"') !== -1 ||
        sample.indexOf('"net_profit"') !== -1
      ) {
        return { key: 'finances', throttle_ms: 1800 };
      }
      if (
        sample.indexOf('"conversations"') !== -1 ||
        sample.indexOf('"conversation_id"') !== -1 ||
        sample.indexOf('"thread_id"') !== -1
      ) {
        return { key: 'messages', throttle_ms: 1200 };
      }
      if (
        sample.indexOf('"ad_spend"') !== -1 ||
        sample.indexOf('"roas"') !== -1 ||
        sample.indexOf('"promoted_listings"') !== -1 ||
        sample.indexOf('"orders_from_ads"') !== -1 ||
        sample.indexOf('"daily_budget"') !== -1
      ) {
        return { key: 'ads', throttle_ms: 1800 };
      }
      if (
        sample.indexOf('"shipping_profiles"') !== -1 ||
        sample.indexOf('"shop_sections"') !== -1 ||
        sample.indexOf('"promotions"') !== -1 ||
        sample.indexOf('"coupons"') !== -1 ||
        sample.indexOf('"return_policies"') !== -1 ||
        sample.indexOf('"production_partners"') !== -1
      ) {
        return { key: 'marketing', throttle_ms: 2000 };
      }
      if (
        sample.indexOf('"conversion_rate"') !== -1 ||
        sample.indexOf('"traffic_sources"') !== -1 ||
        sample.indexOf('"search_terms"') !== -1 ||
        (sample.indexOf('"visits"') !== -1 && sample.indexOf('"views"') !== -1)
      ) {
        return { key: 'stats', throttle_ms: 1800 };
      }
      if (
        sample.indexOf('"review_text"') !== -1 ||
        (sample.indexOf('"rating"') !== -1 && (pathWithQuery.indexOf('review') !== -1 || sample.indexOf('"reviews"') !== -1))
      ) {
        return { key: 'reviews', throttle_ms: 1800 };
      }
      if (
        sample.indexOf('"listing_id"') !== -1 &&
        (pathWithQuery.indexOf('/listing') !== -1 ||
          sample.indexOf('"num_favorers"') !== -1 ||
          sample.indexOf('"quantity"') !== -1)
      ) {
        return { key: 'listings', throttle_ms: 1200 };
      }
      if (
        sample.indexOf('"shop_id"') !== -1 &&
        (sample.indexOf('"transaction_sold_count"') !== -1 ||
          sample.indexOf('"listing_active_count"') !== -1 ||
          sample.indexOf('"currency_code"') !== -1)
      ) {
        return { key: 'shop_overview', throttle_ms: 2500 };
      }
    } catch {
      // Ignore
    }
    return null;
  }

  function matchPassiveCategory(parsedUrl, method) {
    if (!state.enabled) return null;
    if (isBlockedUrl(parsedUrl)) return null;

    var upperMethod = String(method || 'GET').toUpperCase();
    if (upperMethod !== 'GET' && upperMethod !== 'POST') return null;
    var pathWithQuery = (parsedUrl.pathname + parsedUrl.search).toLowerCase();

    var rules = state.passiveRules || DEFAULT_PASSIVE_RULES;
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      if (!rule || !rule.key) continue;
      // Allow both GET and POST for Seller Manager queries
      var methods = Array.isArray(rule.methods) && rule.methods.length ? rule.methods : ['GET', 'POST'];
      if (methods.indexOf(upperMethod) === -1 && upperMethod !== 'POST') continue;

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

    if (
      pathWithQuery.indexOf('/api/v3/ajax/shop/') !== -1 ||
      pathWithQuery.indexOf('/api/v3/ajax/bespoke/') !== -1 ||
      pathWithQuery.indexOf('/api/v3/ajax/member/') !== -1 ||
      pathWithQuery.indexOf('/api/v3/ajax/public/') !== -1
    ) {
      if (pathWithQuery.indexOf('receipt') !== -1 || pathWithQuery.indexOf('order') !== -1 || pathWithQuery.indexOf('shipment') !== -1) {
        return { key: 'orders', throttle_ms: 1000 };
      }
      if (pathWithQuery.indexOf('listing') !== -1 || pathWithQuery.indexOf('inventory') !== -1) {
        return { key: 'listings', throttle_ms: 1200 };
      }
      if (pathWithQuery.indexOf('stat') !== -1 || pathWithQuery.indexOf('traffic') !== -1 || pathWithQuery.indexOf('search-term') !== -1) {
        return { key: 'stats', throttle_ms: 1800 };
      }
      if (pathWithQuery.indexOf('ledger') !== -1 || pathWithQuery.indexOf('finance') !== -1 || pathWithQuery.indexOf('payment-account') !== -1 || pathWithQuery.indexOf('statement') !== -1) {
        return { key: 'finances', throttle_ms: 1800 };
      }
      if (pathWithQuery.indexOf('review') !== -1 || pathWithQuery.indexOf('feedback') !== -1) {
        return { key: 'reviews', throttle_ms: 1800 };
      }
      if (pathWithQuery.indexOf('ad') !== -1 || pathWithQuery.indexOf('campaign') !== -1 || pathWithQuery.indexOf('promoted') !== -1) {
        return { key: 'ads', throttle_ms: 1800 };
      }
      if (pathWithQuery.indexOf('convo') !== -1 || pathWithQuery.indexOf('conversation') !== -1 || pathWithQuery.indexOf('message') !== -1) {
        return { key: 'messages', throttle_ms: 1200 };
      }
      if (pathWithQuery.indexOf('promotion') !== -1 || pathWithQuery.indexOf('coupon') !== -1 || pathWithQuery.indexOf('shipping-profile') !== -1 || pathWithQuery.indexOf('section') !== -1 || pathWithQuery.indexOf('policy') !== -1) {
        return { key: 'marketing', throttle_ms: 2000 };
      }
      // Inspect ANY other Seller Manager /api/v3/ajax/* response by JSON shape!
      if (window.location.pathname.indexOf('/your/') === 0) {
        return { key: 'auto', throttle_ms: 1000 };
      }
    }

    return null;
  }

  function emitPassiveJson(rule, parsedUrl, payload) {
    try {
      if (!payload || typeof payload !== 'object') return;
      var urlStr = parsedUrl.pathname + parsedUrl.search;
      var pathLower = parsedUrl.pathname.toLowerCase();

      var category = rule.key;
      var throttleMs = rule.throttle_ms;
      if (category === 'auto') {
        var detected = classifyPayloadByContent(payload, pathLower);
        if (!detected) return;
        category = detected.key;
        throttleMs = detected.throttle_ms;
      }

      extractIdentityFromUrl(urlStr);
      scanObjectForShopIdentity(payload, 0);
      var identity = readMainWorldSellerIdentity();

      // Throttle per (category + pathname + offset/page/state) so paginated pages NEVER throttle each other!
      var pageSig =
        (parsedUrl.searchParams.get('offset') || '') +
        ':' +
        (parsedUrl.searchParams.get('page') || '') +
        ':' +
        (parsedUrl.searchParams.get('state') || '') +
        ':' +
        (parsedUrl.searchParams.get('date_range') || '');
      var throttleKey = category + ':' + pathLower + ':' + pageSig;
      var now = Date.now();
      var last = state.lastEmitByKey[throttleKey] || 0;
      var wait = typeof throttleMs === 'number' && throttleMs > 0 ? Math.min(throttleMs, 2000) : 1000;
      if (now - last < wait) return;

      var serialized = '';
      try {
        serialized = JSON.stringify(payload);
      } catch {
        return;
      }
      if (!serialized || serialized.length > MAX_PAYLOAD_BYTES) return;

      state.lastEmitByKey[throttleKey] = now;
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
    return (
      sample.indexOf('datadome') !== -1 ||
      sample.indexOf('captcha-delivery') !== -1 ||
      sample.indexOf('g-recaptcha') !== -1 ||
      sample.indexOf('verify you are human') !== -1 ||
      sample.indexOf('unusual traffic') !== -1
    );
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
                  emitPassiveJson(matchedRule, parsedUrl, data);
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
                emitPassiveJson(matchedRule, parsedUrl, parsed);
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
        window.postMessage(
          {
            source: 'PODSY_MAIN_INTERCEPTOR',
            type: 'PODSY_SELLER_IDENTITY_RESULT',
            requestId: idReqId,
            identity: readMainWorldSellerIdentity(),
          },
          ETSY_ORIGIN
        );
        return;
      }

      if (data.type === 'PODSY_EXTRACT_PAGE_STATE') {
        var psReqId = String(data.requestId || '');
        window.postMessage(
          {
            source: 'PODSY_MAIN_INTERCEPTOR',
            type: 'PODSY_PAGE_STATE_RESULT',
            requestId: psReqId,
            state: extractLivePageState(),
          },
          ETSY_ORIGIN
        );
        return;
      }

      if (data.type === 'PODSY_CONTROLLED_FETCH') {
        var requestId = String(data.requestId || '');
        var relPath = String(data.path || '');
        if (!requestId || !relPath || relPath.charAt(0) !== '/') return;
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
                if (
                  !payload &&
                  (trimmed.indexOf('<html') !== -1 ||
                    trimmed.indexOf('<!doctype') !== -1 ||
                    trimmed.indexOf('<body') !== -1 ||
                    trimmed.indexOf('shop_id') !== -1)
                ) {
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
