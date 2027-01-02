/**
 * Podsy Pro v3.0.0 — ISOLATED World Content Script
 *
 * Responsibilities:
 * 1. Podsy Pro web panel bridge (PODSY_EXT_PING & PODSY_EXT_TOKEN_SYNC).
 * 2. Etsy SPA route + DOM observer building rich EtsyPageContext for Side Panel.
 * 3. Relay remote config & passive JSON captures between MAIN interceptor.js and background.js.
 * 4. Smart Message Reply Inserter (React-compatible native setter — NEVER clicks Send).
 * 5. Smart Listing Form Filler (title, description, up to 13 tags, price, qty, DataTransfer images — NEVER clicks Publish/Save).
 * 6. Compact floating side-edge toggle button on Etsy pages to open Chrome Side Panel.
 */
(function initPodsyContentScript() {
  'use strict';

  var host = (window.location.hostname || '').toLowerCase();
  var isEtsy = host === 'www.etsy.com' || host.endsWith('.etsy.com');
  var isPodsyWeb = !isEtsy;

  /* -------------------------------------------------------------------------- */
  /* 1. PODSY PRO WEB PANEL BRIDGE (Token Handshake)                            */
  /* -------------------------------------------------------------------------- */
  if (isPodsyWeb) {
    window.addEventListener('message', function (event) {
      if (event.source !== window || event.origin !== window.location.origin) return;
      var data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'PODSY_EXT_PING') {
        window.postMessage({ type: 'PODSY_EXT_PING_ACK', version: '3.1.0' }, window.location.origin);
      } else if (data.type === 'PODSY_EXT_TOKEN_SYNC' && typeof data.token === 'string' && data.token) {
        chrome.runtime.sendMessage(
          {
            type: 'SAVE_AUTH_TOKEN',
            token: data.token,
            apiBase: typeof data.apiBase === 'string' && data.apiBase ? data.apiBase : window.location.origin,
          },
          function () {
            window.postMessage({ type: 'PODSY_EXT_CONNECTED', version: '3.1.0' }, window.location.origin);
          }
        );
      } else if (data.type === 'PODSY_EXT_TRIGGER_SHOP_SYNC') {
        chrome.runtime.sendMessage({
          type: 'START_SHOP_SYNC',
          shopId: data.shopId || null,
          shopName: data.shopName || null,
        });
      }
    });

    chrome.runtime.onMessage.addListener(function (msg) {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'PODSY_SHOP_SYNC_COMPLETE') {
        window.postMessage(
          {
            type: 'PODSY_EXT_SYNC_COMPLETE',
            shopName: msg.shopName || null,
            totals: msg.totals || {},
          },
          window.location.origin
        );
      }
    });
    return;
  }

  if (!isEtsy) return;

  var ETSY_ORIGIN = 'https://www.etsy.com';
  var remoteConfig = null;
  var passiveEnabled = true;
  var pendingControlledFetches = new Map();
  var lastContextSignature = '';
  var contextDebounceTimer = null;

  var DEFAULT_SELECTORS = {
    messages: {
      thread_container: ['[data-conversation-id]', '[data-test-id="conversation-thread"]', 'main'],
      buyer_name: ['[data-test-id="conversation-header-name"]', '[data-testid="buyer-name"]', 'header h1', 'header h2', 'a[href*="/people/"]'],
      message_bubbles: ['[data-test-id="message-body"]', '[data-testid="message-content"]', '[data-message-id] p', '.message-body', 'article p'],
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
      order_id_links: ['a[href*="/your/orders/sold/"]', 'a[href*="order_id="]', 'a[href*="/receipt/"]'],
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
      tag_add_button: ['button#listing-tags-button', 'button[data-field="tags-add"]', 'button[data-testid="add-tag-button"]'],
      price_input: ['input[name="price"]', 'input#listing-price-input', 'input[data-field="price"]', 'input[aria-label*="Price" i]'],
      quantity_input: ['input[name="quantity"]', 'input#listing-quantity-input', 'input[data-field="quantity"]', 'input[aria-label*="Quantity" i]'],
      file_input: [
        'input[type="file"][name*="photo" i]',
        'input[type="file"][accept*="image"]',
        'input#listing-edit-image-upload',
        'input[type="file"]',
      ],
    },
    seller_header: {
      shop_link: ['a[href*="/shop/"]', 'a[data-shop-id]', '[data-shop-name]'],
      shop_id_attrs: ['data-shop-id', 'data-etsy-shop-id'],
    },
  };

  function getSelectors() {
    if (remoteConfig && remoteConfig.dom_selectors) {
      return remoteConfig.dom_selectors;
    }
    return DEFAULT_SELECTORS;
  }

  function queryFirst(selectors, root) {
    var base = root || document;
    if (!Array.isArray(selectors)) return null;
    for (var i = 0; i < selectors.length; i++) {
      try {
        var el = base.querySelector(selectors[i]);
        if (el) return el;
      } catch {
        // Ignore invalid CSS selector
      }
    }
    return null;
  }

  function queryAllFirstMatch(selectors, root) {
    var base = root || document;
    if (!Array.isArray(selectors)) return [];
    for (var i = 0; i < selectors.length; i++) {
      try {
        var list = base.querySelectorAll(selectors[i]);
        if (list && list.length > 0) return Array.from(list);
      } catch {
        // Ignore
      }
    }
    return [];
  }

  function parseNumber(raw) {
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

  function sleep(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  /* -------------------------------------------------------------------------- */
  /* 2. REACT-COMPATIBLE NATIVE VALUE SETTER (NEVER CLICKS SEND OR PUBLISH)     */
  /* -------------------------------------------------------------------------- */
  function setNativeInputValue(element, value) {
    if (!element) return false;
    try {
      var tag = element.tagName;
      var proto =
        tag === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : tag === 'INPUT'
            ? window.HTMLInputElement.prototype
            : null;

      element.focus();
      var descriptor = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
      if (descriptor && typeof descriptor.set === 'function') {
        descriptor.set.call(element, String(value));
      } else {
        element.value = String(value);
      }

      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      element.dispatchEvent(new Event('blur', { bubbles: true }));
      return true;
    } catch {
      return false;
    }
  }

  /* -------------------------------------------------------------------------- */
  /* 3. DETECT SELLER SHOP ID & NAME                                            */
  /* -------------------------------------------------------------------------- */
  var cachedSellerIdentity = { sellerShopId: null, sellerShopName: null, currencyCode: null, iconUrl: null };
  var pendingIdentityRequests = new Map();
  var pendingPageStateRequests = new Map();

  function cleanDetectedShopName(val) {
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

  function detectSellerShopIdentity() {
    var shopId = cachedSellerIdentity.sellerShopId || null;
    var shopName = cachedSellerIdentity.sellerShopName || null;

    try {
      var pathMatch = window.location.pathname.match(/\/your\/shops\/([^/]+)/i);
      if (pathMatch && pathMatch[1]) {
        var pn = cleanDetectedShopName(decodeURIComponent(pathMatch[1]));
        if (pn) shopName = pn;
      }

      // Check /your/shops/{ShopName}/... links in Seller Manager navigation
      if (!shopName) {
        var yourLinks = document.querySelectorAll('a[href*="/your/shops/"]');
        for (var y = 0; y < yourLinks.length; y++) {
          var yhref = yourLinks[y].getAttribute('href') || '';
          var ym = yhref.match(/\/your\/shops\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
          if (ym && ym[1]) {
            var yn = cleanDetectedShopName(decodeURIComponent(ym[1]));
            if (yn) {
              shopName = yn;
              break;
            }
          }
        }
      }

      var attrs = (getSelectors().seller_header && getSelectors().seller_header.shop_id_attrs) || ['data-shop-id'];
      for (var i = 0; i < attrs.length; i++) {
        var el = document.querySelector('[' + attrs[i] + ']');
        if (el) {
          var val = Number(el.getAttribute(attrs[i]));
          if (val > 1000) {
            shopId = val;
            break;
          }
        }
      }

      if (!shopName && window.location.pathname.indexOf('/your/') === 0) {
        var shopLinks = document.querySelectorAll('a[href*="/shop/"]');
        for (var j = 0; j < shopLinks.length; j++) {
          var href = shopLinks[j].getAttribute('href') || '';
          var m = href.match(/\/shop\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
          if (m && m[1]) {
            var sn = cleanDetectedShopName(m[1]);
            if (sn) {
              shopName = sn;
              break;
            }
          }
        }
      }

      // Scan ALL inline scripts (not just document.head) for shop_id and shop_name on Seller pages
      if ((!shopId || !shopName) && window.location.pathname.indexOf('/your/') === 0) {
        var scripts = document.scripts || [];
        for (var s = 0; s < scripts.length; s++) {
          var txt = scripts[s].textContent || '';
          if (!txt || txt.length > 400000) continue;
          if (!shopId && txt.indexOf('shop_id') !== -1) {
            var idMatch = txt.match(/"(?:user_shop_id|seller_shop_id|shop_id)"\s*:\s*"?(\d{4,12})"?/);
            if (idMatch && idMatch[1]) shopId = Number(idMatch[1]);
          }
          if (!shopName && txt.indexOf('shop_name') !== -1) {
            var nameMatch = txt.match(/"(?:user_shop_name|seller_shop_name|shop_name)"\s*:\s*"([A-Za-z0-9_.\- ]{2,80})"/);
            if (nameMatch && nameMatch[1]) {
              var cn = cleanDetectedShopName(nameMatch[1]);
              if (cn) shopName = cn;
            }
          }
          if (shopId && shopName) break;
        }
      }
    } catch {
      // Ignore
    }

    if (shopId) cachedSellerIdentity.sellerShopId = shopId;
    if (shopName) cachedSellerIdentity.sellerShopName = shopName;

    return {
      sellerShopId: shopId,
      sellerShopName: shopName,
      currencyCode: cachedSellerIdentity.currencyCode || null,
      iconUrl: cachedSellerIdentity.iconUrl || null,
    };
  }

  function queryMainWorldSellerIdentity() {
    return new Promise(function (resolve) {
      var domId = detectSellerShopIdentity();
      var reqId = 'sid_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      var timer = window.setTimeout(function () {
        if (pendingIdentityRequests.has(reqId)) {
          pendingIdentityRequests.delete(reqId);
          resolve(domId);
        }
      }, 1500);

      pendingIdentityRequests.set(reqId, function (mainId) {
        window.clearTimeout(timer);
        var merged = {
          sellerShopId: (mainId && mainId.shopId) || domId.sellerShopId || null,
          sellerShopName: cleanDetectedShopName(mainId && mainId.shopName) || domId.sellerShopName || null,
          currencyCode: (mainId && mainId.currencyCode) || domId.currencyCode || null,
          iconUrl: (mainId && mainId.iconUrl) || domId.iconUrl || null,
        };
        if (merged.sellerShopId) cachedSellerIdentity.sellerShopId = merged.sellerShopId;
        if (merged.sellerShopName) cachedSellerIdentity.sellerShopName = merged.sellerShopName;
        if (merged.currencyCode) cachedSellerIdentity.currencyCode = merged.currencyCode;
        if (merged.iconUrl) cachedSellerIdentity.iconUrl = merged.iconUrl;
        resolve(merged);
      });

      window.postMessage(
        {
          source: 'PODSY_ISOLATED_BRIDGE',
          type: 'PODSY_READ_SELLER_IDENTITY',
          requestId: reqId,
        },
        ETSY_ORIGIN
      );
    });
  }

  /* -------------------------------------------------------------------------- */
  /* 4. CONTEXT EXTRACTION FOR ALL ETSY PAGE KINDS                              */
  /* -------------------------------------------------------------------------- */
  function extractJsonLdObjects() {
    var scripts = document.querySelectorAll('script[type="application/ld+json"]');
    var out = [];
    for (var i = 0; i < scripts.length; i++) {
      try {
        var parsed = JSON.parse(scripts[i].textContent || '');
        if (Array.isArray(parsed)) {
          out = out.concat(parsed);
        } else if (parsed && typeof parsed === 'object') {
          out.push(parsed);
        }
      } catch {
        // Ignore malformed ld+json
      }
    }
    return out;
  }

  function detectPageKind(pathname) {
    var p = pathname.toLowerCase();
    if (p.indexOf('/messages') !== -1 || p.indexOf('/conversations') !== -1 || p.indexOf('/your/conversations') !== -1) {
      return 'messages';
    }
    if (
      (p.indexOf('/your/shops/') !== -1 && (p.indexOf('/listings/create') !== -1 || /\/listings\/\d+/.test(p) || p.indexOf('/tools/listings/create') !== -1)) ||
      p.indexOf('/listing-editor') !== -1
    ) {
      return 'listing_editor';
    }
    if (p.indexOf('/your/orders') !== -1) return 'seller_orders';
    if (p.indexOf('/your/shops/') !== -1 && (p.indexOf('/advertising') !== -1 || p.indexOf('/etsy-ads') !== -1)) {
      return 'seller_ads';
    }
    if (p.indexOf('/your/') === 0) return 'seller_dashboard';
    if (/\/listing\/\d+/.test(p)) return 'listing';
    if (/\/shop\/[^/]+/.test(p)) return 'shop';
    if (p.indexOf('/search') !== -1 || p.indexOf('/market/') !== -1) return 'search';
    return 'idle';
  }

  function extractListingContext(base) {
    var m = window.location.pathname.match(/\/listing\/(\d+)/);
    base.listingId = m ? Number(m[1]) : null;

    var ldList = extractJsonLdObjects();
    var product = ldList.find(function (obj) {
      return obj && (obj['@type'] === 'Product' || (Array.isArray(obj['@type']) && obj['@type'].indexOf('Product') !== -1));
    });

    var h1 = document.querySelector('h1');
    base.title = (product && product.name) || (h1 && h1.textContent ? h1.textContent.trim() : document.title);

    if (product && product.offers) {
      var offers = Array.isArray(product.offers) ? product.offers[0] : product.offers;
      base.price = parseNumber(offers && (offers.price || offers.lowPrice));
      base.currency = (offers && offers.priceCurrency) || 'USD';
    } else {
      var priceEl = document.querySelector('[data-buy-box-region="price"] p, .wt-text-title-03');
      if (priceEl) base.price = parseNumber(priceEl.textContent);
      base.currency = 'USD';
    }

    if (product && product.image) {
      base.imageUrl = Array.isArray(product.image) ? product.image[0] : typeof product.image === 'string' ? product.image : null;
    }

    if (product && product.aggregateRating) {
      base.totalReviews = Number(product.aggregateRating.reviewCount || product.aggregateRating.ratingCount) || null;
      base.itemAverage = Number(product.aggregateRating.ratingValue) || null;
    }

    if (product && product.brand && product.brand.name) {
      base.shopName = String(product.brand.name);
    } else {
      var shopAnchor = document.querySelector('a[href*="/shop/"]');
      if (shopAnchor) {
        var sm = (shopAnchor.getAttribute('href') || '').match(/\/shop\/([A-Za-z0-9_-]+)/);
        if (sm) base.shopName = sm[1];
      }
    }

    // Extract tags from listing tag links / meta keywords
    var tagSet = new Set();
    var tagAnchors = document.querySelectorAll('a[href*="/market/"], a[data-tag-name], ul.tag-cards-with-image a');
    for (var i = 0; i < tagAnchors.length; i++) {
      var txt = (tagAnchors[i].textContent || '').trim();
      if (txt && txt.length >= 2 && txt.length <= 28) {
        tagSet.add(txt);
      }
      if (tagSet.size >= 13) break;
    }
    base.tags = Array.from(tagSet).slice(0, 13);

    var bodyText = document.body ? document.body.innerText.slice(0, 12000) : '';
    var favMatch = bodyText.match(/([\d,]+)\s+(?:favorites|favori|likes)/i);
    if (favMatch) base.numFavorers = parseNumber(favMatch[1]);
    var viewMatch = bodyText.match(/([\d,]+)\s+(?:views|görüntülenme)/i);
    if (viewMatch) base.views = parseNumber(viewMatch[1]);

    base.isDigital = /instant download|digital download|dijital indirme/i.test(bodyText);
    return base;
  }

  function extractShopContext(base) {
    var m = window.location.pathname.match(/\/shop\/([A-Za-z0-9_-]+)/);
    base.shopName = m ? m[1] : '';
    var bodyText = document.body ? document.body.innerText.slice(0, 12000) : '';
    var salesMatch = bodyText.match(/([\d,]+)\s+(?:Sales|Satış)/i);
    base.totalSales = salesMatch ? parseNumber(salesMatch[1]) : 0;

    var soldLink = document.querySelector('a[href*="/sold"]');
    base.isSalesPublic = Boolean(soldLink);
    base.salesUrl = soldLink ? new URL(soldLink.getAttribute('href'), ETSY_ORIGIN).href : null;

    var activeMatch = bodyText.match(/All\s*\((\d+)\)/i);
    base.activeListings = activeMatch ? Number(activeMatch[1]) : 0;

    var iconImg = document.querySelector('img[alt*="' + base.shopName + '"], .shop-icon-external img');
    if (iconImg) base.iconUrl = iconImg.getAttribute('src');
    return base;
  }

  function extractSearchContext(base) {
    var urlObj = new URL(window.location.href);
    var q = urlObj.searchParams.get('q') || '';
    if (!q && window.location.pathname.indexOf('/market/') !== -1) {
      q = decodeURIComponent(window.location.pathname.split('/market/')[1] || '').replace(/_/g, ' ');
    }
    base.keyword = q.trim();

    var cards = document.querySelectorAll('[data-listing-id], a.listing-link[data-listing-id]');
    var items = [];
    var seen = new Set();
    for (var i = 0; i < cards.length && items.length < 24; i++) {
      var card = cards[i];
      var lid = Number(card.getAttribute('data-listing-id'));
      if (!lid || seen.has(lid)) continue;
      seen.add(lid);
      var titleEl = card.querySelector('h3, h2, .v2-listing-card__title');
      var priceEl = card.querySelector('.currency-value');
      var imgEl = card.querySelector('img');
      var linkEl = card.tagName === 'A' ? card : card.querySelector('a[href*="/listing/"]');
      items.push({
        listingId: lid,
        title: titleEl ? titleEl.textContent.trim().slice(0, 140) : 'Listing #' + lid,
        price: priceEl ? parseNumber(priceEl.textContent) : 0,
        currency: 'USD',
        imageUrl: imgEl ? imgEl.getAttribute('src') : null,
        url: linkEl ? linkEl.href : ETSY_ORIGIN + '/listing/' + lid,
      });
    }
    base.searchListings = items;
    return base;
  }

  function extractMessagesContext(base) {
    var sel = getSelectors().messages || DEFAULT_SELECTORS.messages;
    var convoMatch = window.location.pathname.match(/\/(?:messages|conversations)\/(\d+)/i);
    base.conversationId = convoMatch ? convoMatch[1] : undefined;

    var buyerEl = queryFirst(sel.buyer_name);
    base.buyerName = buyerEl && buyerEl.textContent ? buyerEl.textContent.trim().slice(0, 80) : '';

    var bubbles = queryAllFirstMatch(sel.message_bubbles);
    var thread = [];
    for (var i = Math.max(0, bubbles.length - 8); i < bubbles.length; i++) {
      var text = (bubbles[i].textContent || '').replace(/\s+/g, ' ').trim();
      if (!text || text.length < 2) continue;
      // Heuristic: messages aligned right / authored by seller vs buyer
      var parentClasses = (bubbles[i].parentElement && bubbles[i].parentElement.className) || '';
      var isSeller = /self|outgoing|sent|seller|right/i.test(String(parentClasses));
      thread.push({
        sender: isSeller ? 'seller' : 'buyer',
        text: text.slice(0, 1200),
      });
    }
    base.recentThread = thread;
    var lastBuyerMsg = null;
    for (var b = thread.length - 1; b >= 0; b--) {
      if (thread[b].sender === 'buyer') {
        lastBuyerMsg = thread[b].text;
        break;
      }
    }
    base.buyerMessage = lastBuyerMsg || (thread.length ? thread[thread.length - 1].text : '');

    var orderLink = queryFirst(sel.order_id_links);
    if (orderLink) {
      var om = (orderLink.getAttribute('href') || '').match(/(\d{7,14})/);
      if (om) base.linkedOrderId = om[1];
    }

    var listingLink = queryFirst(sel.listing_links);
    if (listingLink) {
      var lm = (listingLink.getAttribute('href') || '').match(/\/listing\/(\d+)/);
      if (lm) base.linkedListingId = Number(lm[1]);
      var ltxt = (listingLink.textContent || '').trim();
      if (ltxt) base.linkedListingTitle = ltxt.slice(0, 120);
    }

    base.hasReplyBox = Boolean(queryFirst(sel.reply_input));
    return base;
  }

  function extractListingEditorContext(base) {
    var sel = getSelectors().listing_editor || DEFAULT_SELECTORS.listing_editor;
    base.editorDetectedFields = {
      title: Boolean(queryFirst(sel.title_input)),
      description: Boolean(queryFirst(sel.description_input)),
      tags: Boolean(queryFirst(sel.tag_input)),
      price: Boolean(queryFirst(sel.price_input)),
      quantity: Boolean(queryFirst(sel.quantity_input)),
      fileInput: Boolean(queryFirst(sel.file_input)),
    };
    return base;
  }

  function extractAdsContext(base) {
    var text = document.body ? document.body.innerText.slice(0, 8000) : '';
    var spendM = text.match(/(?:Spend|Harcama)[^\d$€£]*[\$€£]?\s*([\d,.]+)/i);
    var revM = text.match(/(?:Revenue|Ciro)[^\d$€£]*[\$€£]?\s*([\d,.]+)/i);
    var clicksM = text.match(/(?:Clicks|Tıklama)[^\d]*([\d,]+)/i);
    var viewsM = text.match(/(?:Views|Görüntülenme)[^\d]*([\d,]+)/i);
    var ordersM = text.match(/(?:Orders|Sipariş)[^\d]*([\d,]+)/i);
    var spend = spendM ? parseNumber(spendM[1]) : 0;
    var revenue = revM ? parseNumber(revM[1]) : 0;
    base.adsMetrics = {
      spend: spend,
      revenueFromAds: revenue,
      clicks: clicksM ? parseNumber(clicksM[1]) : 0,
      views: viewsM ? parseNumber(viewsM[1]) : 0,
      ordersFromAds: ordersM ? parseNumber(ordersM[1]) : 0,
      roas: spend > 0 ? Number((revenue / spend).toFixed(2)) : 0,
      currency: 'USD',
    };
    return base;
  }

  function buildPageContext() {
    var kind = detectPageKind(window.location.pathname);
    var identity = detectSellerShopIdentity();
    var base = {
      pageKind: kind,
      url: window.location.href,
      pageTitle: document.title || '',
      sellerShopId: identity.sellerShopId,
      sellerShopName: identity.sellerShopName,
    };

    try {
      if (kind === 'listing') return extractListingContext(base);
      if (kind === 'shop') return extractShopContext(base);
      if (kind === 'search') return extractSearchContext(base);
      if (kind === 'messages') return extractMessagesContext(base);
      if (kind === 'listing_editor') return extractListingEditorContext(base);
      if (kind === 'seller_ads') return extractAdsContext(base);
    } catch {
      // Return partial safe context
    }
    return base;
  }

  function broadcastPageContext(force) {
    var ctx = buildPageContext();
    var sig = JSON.stringify([
      ctx.pageKind,
      ctx.url,
      ctx.listingId || '',
      ctx.shopName || '',
      ctx.buyerMessage ? ctx.buyerMessage.slice(0, 80) : '',
      ctx.hasReplyBox || false,
      ctx.editorDetectedFields ? JSON.stringify(ctx.editorDetectedFields) : '',
    ]);
    if (!force && sig === lastContextSignature) return;
    lastContextSignature = sig;
    try {
      chrome.runtime.sendMessage({ type: 'CONTEXT_UPDATED', context: ctx });
    } catch {
      // Ignore extension context invalidated
    }
  }

  function scheduleContextRefresh(delayMs) {
    if (contextDebounceTimer) window.clearTimeout(contextDebounceTimer);
    contextDebounceTimer = window.setTimeout(function () {
      broadcastPageContext(false);
    }, delayMs || 400);
  }

  /* -------------------------------------------------------------------------- */
  /* 5. MESSAGE REPLY INSERTER (NEVER CLICKS SEND)                              */
  /* -------------------------------------------------------------------------- */
  async function handleInsertMessageReply(text) {
    var cleanText = String(text || '').trim();
    if (!cleanText) return { ok: false, error: 'Empty reply text' };

    var sel = (getSelectors().messages && getSelectors().messages.reply_input) || DEFAULT_SELECTORS.messages.reply_input;
    var textarea = queryFirst(sel);
    if (textarea) {
      var ok = setNativeInputValue(textarea, cleanText);
      if (ok) {
        textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return { ok: true };
      }
    }

    // Fallback: copy to clipboard safely
    try {
      await navigator.clipboard.writeText(cleanText);
      return { ok: false, error: 'Reply box not found on page — copied to clipboard instead.' };
    } catch {
      return { ok: false, error: 'Reply box not found on page.' };
    }
  }

  /* -------------------------------------------------------------------------- */
  /* 6. SMART LISTING FORM FILLER (NEVER CLICKS PUBLISH OR SAVE)                */
  /* -------------------------------------------------------------------------- */
  function dataUrlToFile(dataUrl, filename) {
    var parts = String(dataUrl).split(',');
    var mimeMatch = parts[0].match(/:(.*?);/);
    var mime = (mimeMatch && mimeMatch[1]) || 'image/jpeg';
    var binary = atob(parts[1] || '');
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], filename, { type: mime });
  }

  async function fetchImageDataUrlViaBackground(url) {
    return new Promise(function (resolve) {
      chrome.runtime.sendMessage({ type: 'FETCH_IMAGE_AS_DATAURL', url: url }, function (resp) {
        if (chrome.runtime.lastError || !resp || !resp.ok || !resp.dataUrl) {
          resolve(null);
          return;
        }
        resolve(resp.dataUrl);
      });
    });
  }

  async function handleFillListingForm(draft) {
    var sel = getSelectors().listing_editor || DEFAULT_SELECTORS.listing_editor;
    var results = [];

    if (!draft || typeof draft !== 'object') {
      return { ok: false, results: [], error: 'Invalid listing draft' };
    }

    // 1. Title
    var titleEl = queryFirst(sel.title_input);
    if (titleEl && draft.title) {
      var titleOk = setNativeInputValue(titleEl, String(draft.title).slice(0, 100));
      results.push({ field: 'title', ok: titleOk, detail: titleOk ? 'Filled' : 'Failed' });
    } else {
      results.push({ field: 'title', ok: false, detail: 'Field not found' });
    }

    // 2. Description
    var descEl = queryFirst(sel.description_input);
    if (descEl && draft.description) {
      var descOk = setNativeInputValue(descEl, String(draft.description));
      results.push({ field: 'description', ok: descOk, detail: descOk ? 'Filled' : 'Failed' });
    } else {
      results.push({ field: 'description', ok: false, detail: 'Field not found' });
    }

    // 3. Price
    var priceEl = queryFirst(sel.price_input);
    if (priceEl && typeof draft.priceUsd === 'number' && draft.priceUsd > 0) {
      var priceOk = setNativeInputValue(priceEl, draft.priceUsd.toFixed(2));
      results.push({ field: 'price', ok: priceOk, detail: priceOk ? '$' + draft.priceUsd.toFixed(2) : 'Failed' });
    } else {
      results.push({ field: 'price', ok: false, detail: 'Skipped or not found' });
    }

    // 4. Quantity
    var qtyEl = queryFirst(sel.quantity_input);
    if (qtyEl && typeof draft.quantity === 'number' && draft.quantity >= 1) {
      var qtyOk = setNativeInputValue(qtyEl, String(Math.trunc(draft.quantity)));
      results.push({ field: 'quantity', ok: qtyOk, detail: qtyOk ? String(Math.trunc(draft.quantity)) : 'Failed' });
    } else {
      results.push({ field: 'quantity', ok: false, detail: 'Skipped or not found' });
    }

    // 5. Tags (up to 13, 120ms delay each, never clicks submit/publish)
    var tagInput = queryFirst(sel.tag_input);
    var tagAddBtn = queryFirst(sel.tag_add_button);
    var rawTags = Array.isArray(draft.tags) ? draft.tags.slice(0, 13) : [];
    if (tagInput && rawTags.length > 0) {
      var addedCount = 0;
      for (var tIdx = 0; tIdx < rawTags.length; tIdx++) {
        var cleanTag = String(rawTags[tIdx] || '').trim().slice(0, 20);
        if (!cleanTag) continue;
        setNativeInputValue(tagInput, cleanTag);
        await sleep(80);
        if (tagAddBtn && !tagAddBtn.disabled) {
          tagAddBtn.click();
        } else {
          tagInput.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })
          );
          tagInput.dispatchEvent(
            new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })
          );
        }
        addedCount++;
        await sleep(120);
      }
      results.push({ field: 'tags', ok: addedCount > 0, detail: addedCount + '/' + rawTags.length });
    } else {
      results.push({ field: 'tags', ok: false, detail: 'Tag input not found' });
    }

    // 6. Images via DataTransfer (up to 10 images from allowlisted domains)
    var fileInput = queryFirst(sel.file_input);
    var imageUrls = Array.isArray(draft.imageUrls) ? draft.imageUrls.filter(Boolean).slice(0, 10) : [];
    if (fileInput && imageUrls.length > 0) {
      try {
        var dt = new DataTransfer();
        var attached = 0;
        for (var imgIdx = 0; imgIdx < imageUrls.length; imgIdx++) {
          var dataUrl = await fetchImageDataUrlViaBackground(imageUrls[imgIdx]);
          if (dataUrl) {
            var file = dataUrlToFile(dataUrl, 'podsy-image-' + (imgIdx + 1) + '.jpg');
            dt.items.add(file);
            attached++;
          }
        }
        if (attached > 0) {
          fileInput.files = dt.files;
          fileInput.dispatchEvent(new Event('change', { bubbles: true }));
          results.push({ field: 'images', ok: true, detail: attached + ' attached' });
        } else {
          results.push({ field: 'images', ok: false, detail: 'Could not fetch images' });
        }
      } catch {
        results.push({ field: 'images', ok: false, detail: 'File input rejected transfer' });
      }
    } else if (imageUrls.length > 0) {
      results.push({ field: 'images', ok: false, detail: 'Upload input not found' });
    }

    var anyOk = results.some(function (r) {
      return r.ok;
    });
    // Explicitly NEVER click any save, draft, or publish button!
    return { ok: anyOk, results: results };
  }

  /* -------------------------------------------------------------------------- */
  /* 7. BRIDGE TO MAIN WORLD interceptor.js & BACKGROUND SERVICE WORKER         */
  /* -------------------------------------------------------------------------- */
  function pushConfigToInterceptor() {
    window.postMessage(
      {
        source: 'PODSY_ISOLATED_BRIDGE',
        type: 'PODSY_UPDATE_INTERCEPTOR_CONFIG',
        enabled: passiveEnabled,
        blocked_url_patterns: remoteConfig ? remoteConfig.blocked_url_patterns : null,
        passive_rules: remoteConfig ? remoteConfig.passive_rules : null,
      },
      ETSY_ORIGIN
    );
  }

  window.addEventListener('message', function (event) {
    if (event.source !== window || event.origin !== ETSY_ORIGIN) return;
    var data = event.data;
    if (!data || typeof data !== 'object' || data.source !== 'PODSY_MAIN_INTERCEPTOR') return;

    if (data.type === 'PODSY_PASSIVE_JSON') {
      var id = detectSellerShopIdentity();
      var resolvedShopId = data.shopId || id.sellerShopId || null;
      var resolvedShopName = cleanDetectedShopName(data.shopName) || id.sellerShopName || null;
      if (resolvedShopId) cachedSellerIdentity.sellerShopId = resolvedShopId;
      if (resolvedShopName) cachedSellerIdentity.sellerShopName = resolvedShopName;
      if (data.currencyCode) cachedSellerIdentity.currencyCode = data.currencyCode;

      chrome.runtime.sendMessage({
        type: 'PASSIVE_NETWORK_CAPTURE',
        category: data.category,
        url: data.url,
        payload: data.payload,
        shopId: resolvedShopId,
        shopName: resolvedShopName,
        currencyCode: data.currencyCode || id.currencyCode || null,
      });
    } else if (data.type === 'PODSY_SELLER_IDENTITY_RESULT') {
      var idResolver = pendingIdentityRequests.get(data.requestId);
      if (idResolver) {
        pendingIdentityRequests.delete(data.requestId);
        idResolver(data.identity || {});
      }
    } else if (data.type === 'PODSY_PAGE_STATE_RESULT') {
      var psResolver = pendingPageStateRequests.get(data.requestId);
      if (psResolver) {
        pendingPageStateRequests.delete(data.requestId);
        psResolver(data.state || { items: [] });
      }
    } else if (data.type === 'PODSY_CONTROLLED_FETCH_RESULT') {
      var resolver = pendingControlledFetches.get(data.requestId);
      if (resolver) {
        pendingControlledFetches.delete(data.requestId);
        resolver(data);
      }
    }
  });

  chrome.runtime.onMessage.addListener(function (msg, _sender, sendResponse) {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'GET_PAGE_CONTEXT') {
      sendResponse({ ok: true, context: buildPageContext() });
      return;
    }

    if (msg.type === 'GET_SELLER_IDENTITY') {
      queryMainWorldSellerIdentity().then(function (identity) {
        sendResponse({ ok: true, identity: identity });
      });
      return true;
    }

    if (msg.type === 'EXTRACT_PAGE_STATE') {
      var psReqId = 'ps_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      var psTimer = window.setTimeout(function () {
        if (pendingPageStateRequests.has(psReqId)) {
          pendingPageStateRequests.delete(psReqId);
          sendResponse({ ok: false, state: { items: [] } });
        }
      }, 3000);
      pendingPageStateRequests.set(psReqId, function (extracted) {
        window.clearTimeout(psTimer);
        sendResponse({ ok: true, state: extracted });
      });
      window.postMessage(
        {
          source: 'PODSY_ISOLATED_BRIDGE',
          type: 'PODSY_EXTRACT_PAGE_STATE',
          requestId: psReqId,
        },
        ETSY_ORIGIN
      );
      return true;
    }

    if (msg.type === 'UPDATE_REMOTE_CONFIG') {
      if (msg.config) remoteConfig = msg.config;
      if (typeof msg.passiveEnabled === 'boolean') passiveEnabled = msg.passiveEnabled;
      pushConfigToInterceptor();
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === 'INSERT_MESSAGE_REPLY') {
      handleInsertMessageReply(msg.text).then(sendResponse);
      return true;
    }

    if (msg.type === 'FILL_LISTING_FORM') {
      handleFillListingForm(msg.draft).then(sendResponse);
      return true;
    }

    if (msg.type === 'CONTROLLED_FETCH_PROXY') {
      var reqId = 'cf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      var timer = window.setTimeout(function () {
        if (pendingControlledFetches.has(reqId)) {
          pendingControlledFetches.delete(reqId);
          sendResponse({ ok: false, status: 408, rateLimited: false, payload: null });
        }
      }, 15000);

      pendingControlledFetches.set(reqId, function (result) {
        window.clearTimeout(timer);
        sendResponse(result);
      });

      window.postMessage(
        {
          source: 'PODSY_ISOLATED_BRIDGE',
          type: 'PODSY_CONTROLLED_FETCH',
          requestId: reqId,
          path: msg.path,
        },
        ETSY_ORIGIN
      );
      return true;
    }
  });

  /* -------------------------------------------------------------------------- */
  /* 8. COMPACT RIGHT-EDGE FLOATING SIDE PANEL BUTTON (DOM-SAFE, NO innerHTML)  */
  /* -------------------------------------------------------------------------- */
  function injectSidePanelFab() {
    if (document.getElementById('podsy-v3-fab')) return;
    var btn = document.createElement('button');
    btn.id = 'podsy-v3-fab';
    btn.type = 'button';
    btn.title = 'Open Podsy Pro Side Panel';
    btn.textContent = 'P';
    Object.assign(btn.style, {
      position: 'fixed',
      right: '0px',
      top: '44%',
      zIndex: '2147483000',
      width: '36px',
      height: '44px',
      borderRadius: '10px 0 0 10px',
      border: '1px solid rgba(255,255,255,0.2)',
      borderRight: 'none',
      background: '#F1641E',
      color: '#FFFFFF',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '15px',
      fontWeight: '900',
      cursor: 'pointer',
      boxShadow: '-2px 4px 14px rgba(0,0,0,0.22)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    });
    btn.addEventListener('click', function () {
      chrome.runtime.sendMessage({ type: 'OPEN_SIDE_PANEL' });
    });
    document.body.appendChild(btn);
  }

  /* -------------------------------------------------------------------------- */
  /* 9. INITIALIZE CONFIG, SPA ROUTE WATCHER & MUTATION OBSERVER                */
  /* -------------------------------------------------------------------------- */
  chrome.runtime.sendMessage({ type: 'GET_REMOTE_CONFIG' }, function (resp) {
    if (chrome.runtime.lastError || !resp) return;
    if (resp.config) remoteConfig = resp.config;
    if (typeof resp.passiveEnabled === 'boolean') passiveEnabled = resp.passiveEnabled;
    pushConfigToInterceptor();
  });

  if (document.body) {
    injectSidePanelFab();
  } else {
    document.addEventListener('DOMContentLoaded', injectSidePanelFab, { once: true });
  }

  // SPA navigation watcher
  var lastHref = window.location.href;
  window.setInterval(function () {
    if (window.location.href !== lastHref) {
      lastHref = window.location.href;
      scheduleContextRefresh(350);
    }
  }, 1200);

  window.addEventListener('popstate', function () {
    scheduleContextRefresh(300);
  });

  // Lightweight MutationObserver for Etsy Messages & Listing Editor dynamic loads
  var observer = new MutationObserver(function () {
    var kind = detectPageKind(window.location.pathname);
    if (kind === 'messages' || kind === 'listing_editor' || kind === 'seller_ads') {
      scheduleContextRefresh(500);
    }
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  scheduleContextRefresh(600);
})();
