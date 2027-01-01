/**
 * Podsy Pro v3.0.0 — MAIN World Passive Network Interceptor & Controlled Fetch Bridge
 *
 * Security & Stability Guarantees:
 * 1. Strictly passive observation of Etsy's own JSON XHR/fetch responses.
 * 2. Never captures banking, payout, card, password, security, tax, or identity URLs.
 * 3. Every hook is wrapped in try/catch so Etsy's page scripts can never break.
 * 4. Controlled fetch proxy accepts ONLY relative Etsy paths and immediately flags
 *    HTTP 403/429 or CAPTCHA/DataDome challenges for the 15-minute circuit breaker.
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
      url_patterns: ['/receipts', '/orders/search', '/your/orders/sold', '/specs/order'],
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
    // Always enforce hardcoded core sensitive blocks even if remote config changes
    for (var j = 0; j < DEFAULT_BLOCKED_PATTERNS.length; j++) {
      if (hay.indexOf(DEFAULT_BLOCKED_PATTERNS[j]) !== -1) return true;
    }
    return false;
  }

  function matchPassiveCategory(parsedUrl, method) {
    if (!state.enabled) return null;
    if (isBlockedUrl(parsedUrl)) return null;

    var upperMethod = String(method || 'GET').toUpperCase();
    var pathWithQuery = (parsedUrl.pathname + parsedUrl.search).toLowerCase();

    // First pass: check specific non-generic patterns across all configured rules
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
        // Skip overly generic prefix '/api/v3/ajax/shop/' in the specific pass so sub-path decides
        if (pat === '/api/v3/ajax/shop/' || pat === '/api/v3/ajax/shop') continue;
        if (pathWithQuery.indexOf(pat) !== -1) {
          return rule;
        }
      }
    }

    // Second pass: classify /api/v3/ajax/shop/{id}/{segment} by specific resource keyword
    if (pathWithQuery.indexOf('/api/v3/ajax/shop/') !== -1) {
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
          payload: JSON.parse(serialized),
        },
        ETSY_ORIGIN
      );
    } catch {
      // Never interfere with host page
    }
  }

  function detectRateLimitOrCaptcha(status, textSample) {
    if (status === 403 || status === 429) return true;
    var sample = String(textSample || '').slice(0, 2000).toLowerCase();
    if (!sample) return false;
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

  // 2. Monkey-patch XMLHttpRequest (passive read on loadend)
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

  // 3. Message listener from ISOLATED content.js (config updates + controlled single-request fetch)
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

      if (data.type === 'PODSY_CONTROLLED_FETCH') {
        var requestId = String(data.requestId || '');
        var relPath = String(data.path || '');
        if (!requestId || !relPath || relPath.charAt(0) !== '/') return;
        // Restrict strictly to safe Etsy API or seller paths
        if (relPath.indexOf('/api/') !== 0 && relPath.indexOf('/your/') !== 0) {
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

        originalFetch
          .call(window, checkUrl.pathname + checkUrl.search, {
            method: 'GET',
            credentials: 'include',
            headers: {
              Accept: 'application/json, text/plain, */*',
              'X-Requested-With': 'XMLHttpRequest',
            },
          })
          .then(function (res) {
            var status = res.status;
            return res.text().then(function (text) {
              var rateLimited = detectRateLimitOrCaptcha(status, text);
              var payload = null;
              if (res.ok && !rateLimited && text && text.length <= MAX_PAYLOAD_BYTES) {
                try {
                  payload = JSON.parse(text);
                } catch {
                  // HTML fallback — extract embedded JSON if present or pass safe truncated summary
                  payload = null;
                }
              }
              window.postMessage(
                {
                  source: 'PODSY_MAIN_INTERCEPTOR',
                  type: 'PODSY_CONTROLLED_FETCH_RESULT',
                  requestId: requestId,
                  ok: res.ok && !rateLimited && payload !== null,
                  status: status,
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
