// PodsyPro Etsy Analyzer — Content Script (Rich DOM Extractor + Web App Bridge)

(() => {
  const host = window.location.hostname.toLowerCase();
  const isPodsyHost =
    host.includes('podsy.pro') ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app');

  if (isPodsyHost) {
    window.addEventListener('message', (event) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'PODSY_EXT_PING') {
        window.postMessage(
          { type: 'PODSY_EXT_PING_ACK', version: '2.1.0' },
          window.location.origin
        );
        return;
      }

      if (data.type === 'PODSY_EXT_TOKEN_SYNC' && typeof data.token === 'string') {
        const update = { podsy_ext_token: data.token.trim() };
        if (typeof data.apiBase === 'string' && data.apiBase.startsWith('http')) {
          update.podsy_api_base = data.apiBase.replace(/\/+$/, '');
        }
        chrome.storage.local.set(update, () => {
          window.postMessage(
            { type: 'PODSY_EXT_CONNECTED', version: '2.1.0' },
            window.location.origin
          );
        });
      }
    });
    return;
  }

  if (!host.endsWith('etsy.com')) return;

  function detectPageMode() {
    const url = window.location.href;
    const pathname = window.location.pathname;
    if (pathname.startsWith('/listing/')) return 'listing';
    if (url.includes('etsy.com/your/shops')) return 'dashboard';
    if (pathname.startsWith('/search')) return 'search';
    if (pathname.startsWith('/shop/')) return 'shop';
    return null;
  }

  function createSparkleSvg() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.style.marginRight = '7px';
    const dPaths = [
      'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z',
      'M20 3v4',
      'M22 5h-4',
    ];
    for (const d of dPaths) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
    return svg;
  }

  function injectAnalyzerButton() {
    if (document.getElementById('podsypro-analyzer-fab')) return;
    if (!detectPageMode()) return;

    const btn = document.createElement('button');
    btn.id = 'podsypro-analyzer-fab';
    btn.type = 'button';
    btn.appendChild(createSparkleSvg());
    btn.appendChild(document.createTextNode('PodsyPro'));

    Object.assign(btn.style, {
      position: 'fixed',
      right: '20px',
      top: '108px',
      zIndex: '2147483640',
      backgroundColor: '#F1641E',
      color: '#FFFFFF',
      border: 'none',
      borderRadius: '999px',
      padding: '10px 18px',
      fontWeight: '700',
      fontSize: '13px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      cursor: 'pointer',
      boxShadow: '0 6px 20px rgba(0, 0, 0, 0.28)',
      display: 'flex',
      alignItems: 'center',
      transition: 'transform 0.18s ease',
    });

    btn.addEventListener('mouseenter', () => {
      btn.style.transform = 'scale(1.05)';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'scale(1)';
    });
    btn.addEventListener('click', () => {
      scrapeData();
      try {
        chrome.runtime.sendMessage({ type: 'OPEN_SIDEPANEL' });
      } catch {
        // Ignore invalidated context
      }
    });

    document.body.appendChild(btn);
  }

  function getVariationAwarePrice() {
    const selects = Array.from(
      document.querySelectorAll('select[data-variation-number]')
    );
    for (const select of selects) {
      if (select.selectedIndex > 0) {
        const optionText = select.options[select.selectedIndex]?.textContent || '';
        const match = optionText.match(/\([^0-9]*([0-9]+[.,][0-9]{2})[^)]*\)/);
        if (match) return match[1];
      }
    }

    const selectors = [
      'div[data-buy-box-region="price"] p:not(.wt-text-strikethrough)',
      'div[data-buy-box-region="price"]',
      '[data-buy-box-region="price"] p',
      '.wt-text-title-03',
      '.currency-value',
    ];
    for (const sel of selectors) {
      const elems = Array.from(document.querySelectorAll(sel));
      for (const el of elems) {
        if (
          el.closest('.wt-text-strikethrough') ||
          el.classList.contains('wt-text-strikethrough')
        ) {
          continue;
        }
        const clone = el.cloneNode(true);
        clone
          .querySelectorAll('.wt-text-strikethrough, .wt-screen-reader-only, .wt-badge')
          .forEach((s) => s.remove());
        const text = clone.textContent || '';
        const match = text.match(/([0-9]+[.,][0-9]{2})/);
        if (match) return match[1];
      }
    }
    return null;
  }

  function parseNumeric(raw) {
    if (!raw) return 0;
    const normalized = String(raw).replace(/[^0-9.,]/g, '').replace(/,/g, '.');
    const num = parseFloat(normalized);
    return Number.isFinite(num) ? num : 0;
  }

  function scrapeData() {
    const mode = detectPageMode();
    if (!mode) return;

    try {
      if (mode === 'listing') {
        const url = window.location.href;
        const idMatch = url.match(/\/listing\/(\d+)/);
        const listingId = idMatch ? idMatch[1] : null;
        if (!listingId) return;

        const bodyText = document.body.innerText || '';

        // 24h views signal ("16 views in the last 24 hours")
        const views24hMatch = bodyText.match(/([0-9,]+)\s+views?\s+in\s+the\s+last\s+24\s+hours/i);
        const views24h = views24hMatch ? parseInt(views24hMatch[1].replace(/,/g, ''), 10) : null;

        // Carts signal ("in 4 carts" / "4 people have this in their cart")
        const cartsMatch =
          bodyText.match(/in\s+([0-9,+]+)\s+carts?/i) ||
          bodyText.match(/([0-9,+]+)\s+people\s+have\s+this\s+in\s+their\s+cart/i);
        const inCarts = cartsMatch ? parseInt(cartsMatch[1].replace(/[^0-9]/g, ''), 10) : null;

        // Reviews count (both "591 reviews" and "(1,245)" next to rating stars)
        const totalReviewsMatch =
          bodyText.match(/([0-9,]+)\s+(?:reviews|shop reviews|yorum|ulasan)/i) ||
          bodyText.match(/(?:reviews|yorum)[^\d]{0,10}([0-9,]+)/i);
        let totalReviews = totalReviewsMatch
          ? parseInt(totalReviewsMatch[1].replace(/,/g, ''), 10)
          : null;

        const ratingHeaderEl = document.querySelector(
          'a[href*="#reviews"], [data-reviews-rating], .wt-display-inline-flex .wt-screen-reader-only'
        );
        const ratingHeaderText = ratingHeaderEl?.textContent || '';
        const starMatch =
          ratingHeaderText.match(/([0-9](?:\.[0-9])?)\s+out of 5 stars/i) ||
          bodyText.match(/Item average.*?([0-9]\.[0-9])/i);
        const itemAverage = starMatch ? parseFloat(starMatch[1]) : null;

        if (!totalReviews && ratingHeaderText) {
          const parenCount = ratingHeaderText.match(/\(([0-9,]+)\)/);
          if (parenCount) totalReviews = parseInt(parenCount[1].replace(/,/g, ''), 10);
        }

        // Discount percentage ("30% off")
        const discountMatch = bodyText.match(/(\d{1,2})%\s+off/i);
        const discountPct = discountMatch ? parseInt(discountMatch[1], 10) : null;

        const priceStr = getVariationAwarePrice();
        const origEl = document.querySelector(
          'div[data-buy-box-region="price"] p.wt-text-strikethrough, p.wt-text-strikethrough'
        );
        const originalPriceStr = origEl ? origEl.textContent?.trim() || null : null;

        const title =
          document.querySelector('h1[data-buy-box-listing-title]')?.textContent?.trim() ||
          document.querySelector('h1')?.textContent?.trim() ||
          document.title.replace(/\s*-\s*Etsy.*$/i, '').trim();

        const shopLink = document.querySelector(
          '[data-buy-box-region="shop"] a[href*="/shop/"], a[href*="/shop/"]'
        );
        const shopHref = shopLink?.getAttribute('href') || '';
        const shopNameMatch = shopHref.match(/\/shop\/([^/?#]+)/);
        const shopName = shopNameMatch ? shopNameMatch[1] : null;

        const imgEl =
          document.querySelector('ul.carousel-pane-list img') ||
          document.querySelector('img[data-listing-card-listing-image]') ||
          document.querySelector('img[src*="etsystatic.com"]');
        const imageUrl = imgEl ? imgEl.getAttribute('src') : null;

        const hasVideoDom = Boolean(
          document.querySelector('[data-carousel-video], video, [aria-label*="video" i]')
        );

        const tags = Array.from(
          document.querySelectorAll('#wt-content-toggle-tags-read-more a, a[href*="/market/"], a[href*="/search?q="]')
        )
          .map((a) => (a.textContent || '').trim())
          .filter((t, idx, arr) => t.length >= 2 && t.length <= 40 && arr.indexOf(t) === idx)
          .slice(0, 13);

        const isDigital = /instant download|digital download/i.test(bodyText);

        chrome.storage.local.set({
          currentMode: 'listing',
          currentId: listingId,
          scrapedListingData: {
            listingId,
            title,
            shopName,
            priceStr,
            price: parseNumeric(priceStr),
            originalPriceStr,
            discountPct,
            views24h,
            inCarts,
            totalReviews,
            itemAverage,
            tags,
            imageUrl,
            hasVideoDom,
            isDigital,
            url,
            scrapedAt: Date.now(),
          },
        });
        return;
      }

      if (mode === 'shop') {
        const shopNameMatch = window.location.pathname.match(/\/shop\/([^/?#]+)/);
        const shopName = shopNameMatch ? shopNameMatch[1] : null;
        if (!shopName) return;

        const bodyText = document.body.innerText || '';
        const shopTitle =
          document.querySelector('h1')?.textContent?.trim() || shopName;
        let isSalesPublic = false;
        let salesUrl = null;
        let totalSales = 0;

        const soldLink = document.querySelector(`a[href*="/shop/${shopName}/sold"]`);
        if (soldLink) {
          isSalesPublic = true;
          salesUrl = soldLink.href;
          totalSales = parseInt((soldLink.textContent || '').replace(/[^0-9]/g, ''), 10) || 0;
        } else {
          const salesMatch = bodyText.match(/([0-9,]+)\s+(?:Sales|satış|penjualan)/i);
          if (salesMatch) {
            totalSales = parseInt(salesMatch[1].replace(/,/g, ''), 10) || 0;
          }
        }

        const revMatch = bodyText.match(/\(([0-9,]+)\s*(?:reviews|yorum)?\)/i);
        const reviewCountDom = revMatch ? parseInt(revMatch[1].replace(/,/g, ''), 10) : null;

        chrome.storage.local.set({
          currentMode: 'shop',
          currentId: shopName,
          scrapedShopData: {
            shopName,
            shopTitle,
            isSalesPublic,
            salesUrl,
            totalSales,
            reviewCountDom,
            scrapedAt: Date.now(),
          },
        });
        return;
      }

      if (mode === 'search') {
        const params = new URLSearchParams(window.location.search);
        const keyword =
          params.get('q') ||
          document.querySelector('input[name="search_query"]')?.value ||
          '';
        const cards = Array.from(
          document.querySelectorAll('[data-listing-id], li.wt-list-unstyled')
        );
        const listings = [];
        const seen = new Set();

        for (const card of cards) {
          const anchor = card.querySelector('a[href*="/listing/"]');
          const href = anchor?.getAttribute('href') || '';
          const m = href.match(/\/listing\/(\d+)/);
          if (!m) continue;
          const lid = m[1];
          if (seen.has(lid)) continue;
          seen.add(lid);

          const titleEl = card.querySelector('h3, .v2-listing-card__title');
          const priceEl = card.querySelector('.currency-value');
          const shopEl = card.querySelector('.v2-listing-card__shop p, [data-shop-name]');
          const imgEl = card.querySelector('img');
          const cardText = (card.textContent || '').toLowerCase();

          listings.push({
            listingId: lid,
            title: (titleEl?.textContent || '').trim().slice(0, 220),
            price: parseNumeric(priceEl?.textContent || ''),
            shopName: (shopEl?.textContent || '').trim().slice(0, 120) || null,
            imageUrl: imgEl?.getAttribute('src') || null,
            url: `https://www.etsy.com/listing/${lid}`,
            isDigital: cardText.includes('digital download'),
            bestseller: cardText.includes('bestseller'),
          });
          if (listings.length >= 48) break;
        }

        chrome.storage.local.set({
          currentMode: 'search',
          currentId: keyword || 'search',
          scrapedSearchData: {
            keyword: keyword.trim(),
            listings,
            scrapedAt: Date.now(),
          },
        });
        return;
      }

      if (mode === 'dashboard') {
        const bodyText = document.body.innerText || '';
        const url = window.location.href;
        const spendMatch = bodyText.match(/(?:Ad spend|Total spend|Spend)[^\d$€£]*([$€£]?\s*[0-9,]+(?:\.[0-9]{1,2})?)/i);
        const revMatch = bodyText.match(/(?:Revenue from ads|Revenue)[^\d$€£]*([$€£]?\s*[0-9,]+(?:\.[0-9]{1,2})?)/i);
        const clicksMatch = bodyText.match(/([0-9,]+)\s*(?:Clicks|ad clicks)/i);
        const viewsMatch = bodyText.match(/([0-9,]+)\s*(?:Views|Ad views|Impressions)/i);
        const ordersMatch = bodyText.match(/([0-9,]+)\s*(?:Orders from ads|Orders)/i);

        const spend = parseNumeric(spendMatch?.[1] || '');
        const revenueFromAds = parseNumeric(revMatch?.[1] || '');
        const clicks = parseInt((clicksMatch?.[1] || '0').replace(/,/g, ''), 10) || 0;
        const views = parseInt((viewsMatch?.[1] || '0').replace(/,/g, ''), 10) || 0;
        const ordersFromAds = parseInt((ordersMatch?.[1] || '0').replace(/,/g, ''), 10) || 0;
        const roas = spend > 0 ? Math.round((revenueFromAds / spend) * 100) / 100 : 0;

        chrome.storage.local.set({
          currentMode: 'dashboard',
          currentId: 'me',
          scrapedDashboardData: {
            url,
            isAdsPage: url.includes('advertising'),
            spend,
            revenueFromAds,
            clicks,
            views,
            ordersFromAds,
            roas,
            scrapedAt: Date.now(),
          },
        });
      }
    } catch {
      // Ignore invalidated extension context after reload
    }
  }

  let lastScrapedPriceStr = null;
  let priceInterval = null;

  function observePriceChanges() {
    if (priceInterval) clearInterval(priceInterval);
    if (!window.location.pathname.startsWith('/listing/')) return;
    priceInterval = setInterval(() => {
      const priceStr = getVariationAwarePrice();
      if (priceStr && priceStr !== lastScrapedPriceStr) {
        lastScrapedPriceStr = priceStr;
        scrapeData();
      }
    }, 600);
  }

  document.addEventListener('change', (e) => {
    const target = e.target;
    if (target && target.tagName === 'SELECT') {
      setTimeout(scrapeData, 250);
    }
  });

  let lastUrl = window.location.href;
  const observer = new MutationObserver(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      setTimeout(() => {
        scrapeData();
        observePriceChanges();
      }, 900);
    }
    injectAnalyzerButton();
  });

  observer.observe(document.body, { childList: true, subtree: true });
  injectAnalyzerButton();
  scrapeData();
  observePriceChanges();
})();
