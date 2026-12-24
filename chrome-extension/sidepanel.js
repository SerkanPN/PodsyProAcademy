// PodsyPro Etsy Analyzer — Side Panel Controller (XSS-Safe DOM Rendering)

(() => {
  const mainEl = document.getElementById('psp-main');
  const statusEl = document.getElementById('psp-conn-status');
  const settingsPanel = document.getElementById('psp-settings-panel');
  const toggleSettingsBtn = document.getElementById('psp-toggle-settings');
  const apiBaseInput = document.getElementById('psp-api-base');
  const tokenInput = document.getElementById('psp-token-input');
  const saveSettingsBtn = document.getElementById('psp-save-settings');
  const openTokenPageLink = document.getElementById('psp-open-token-page');
  const settingsFeedback = document.getElementById('psp-settings-feedback');

  let activeMode = null;
  let activeId = null;
  let cachedState = {};
  let apiBase = 'https://app.podsy.pro';
  let hasToken = false;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function safeHref(url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))) {
        return parsed.toString();
      }
    } catch {
      return '#';
    }
    return '#';
  }

  function createStatBox(label, value, deltaText) {
    const box = el('div', 'psp-stat');
    box.appendChild(el('div', 'psp-stat-label', label));
    box.appendChild(el('div', 'psp-stat-val', value));
    if (deltaText) {
      box.appendChild(el('div', 'psp-stat-delta', deltaText));
    }
    return box;
  }

  async function loadConfigAndToken() {
    let defaultBase = 'https://app.podsy.pro';
    try {
      const res = await fetch(chrome.runtime.getURL('config.json'));
      const cfg = await res.json();
      if (cfg && typeof cfg.apiBaseUrl === 'string' && cfg.apiBaseUrl.startsWith('http')) {
        defaultBase = cfg.apiBaseUrl.replace(/\/+$/, '');
      }
    } catch {
      // Keep fallback
    }

    const stored = await chrome.storage.local.get([
      'podsy_api_base',
      'podsy_ext_token',
      'scrapedListingData',
      'scrapedShopData',
      'scrapedSearchData',
      'scrapedDashboardData',
      'salesAnalysisState',
    ]);

    apiBase = (stored.podsy_api_base || defaultBase).replace(/\/+$/, '');
    hasToken = Boolean(stored.podsy_ext_token && String(stored.podsy_ext_token).trim().length > 10);
    cachedState = stored;

    apiBaseInput.value = apiBase;
    tokenInput.value = stored.podsy_ext_token || '';
    openTokenPageLink.href = safeHref(`${apiBase}/tr/etsy?view=chrome-extension`);

    if (hasToken) {
      statusEl.textContent = 'PodsyPro Bağlı';
      statusEl.className = 'psp-status psp-status--ok';
    } else {
      statusEl.textContent = 'Token gerekli (Ayarlar ⚙)';
      statusEl.className = 'psp-status psp-status--warn';
    }
  }

  toggleSettingsBtn.addEventListener('click', () => {
    settingsPanel.classList.toggle('psp-hidden');
  });

  saveSettingsBtn.addEventListener('click', async () => {
    const rawBase = apiBaseInput.value.trim().replace(/\/+$/, '');
    const rawTok = tokenInput.value.trim();
    const safeUrl = safeHref(rawBase);
    if (safeUrl === '#') {
      settingsFeedback.textContent = 'Geçerli bir HTTPS (veya localhost) URL girin.';
      return;
    }
    await chrome.storage.local.set({
      podsy_api_base: rawBase,
      podsy_ext_token: rawTok,
    });
    settingsFeedback.textContent = 'Ayarlar kaydedildi.';
    await loadConfigAndToken();
    render();
  });

  async function detectTab() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const url = tabs[0]?.url || '';
      if (url.includes('etsy.com/listing/')) {
        const m = url.match(/\/listing\/(\d+)/);
        activeMode = 'listing';
        activeId = m ? m[1] : null;
      } else if (url.includes('etsy.com/your/shops')) {
        activeMode = 'dashboard';
        activeId = 'me';
      } else if (url.includes('etsy.com/search')) {
        const parsed = new URL(url);
        activeMode = 'search';
        activeId = parsed.searchParams.get('q') || 'search';
      } else if (url.includes('etsy.com/shop/')) {
        const m = url.match(/\/shop\/([^/?#]+)/);
        activeMode = 'shop';
        activeId = m ? m[1] : null;
      } else {
        activeMode = null;
        activeId = null;
      }
    } catch {
      activeMode = null;
      activeId = null;
    }
  }

  async function render() {
    mainEl.replaceChildren();

    if (!activeMode || !activeId) {
      const card = el('div', 'psp-card');
      card.appendChild(el('h2', 'psp-heading', 'Etsy Sayfası Bekleniyor'));
      card.appendChild(
        el(
          'p',
          'psp-sub',
          'Herhangi bir Etsy ilan, mağaza, arama veya Satıcı Paneli sayfasına gidin ve PodsyPro butonuna tıklayın.'
        )
      );
      const linkBtn = el('a', 'psp-btn psp-btn--primary', 'PodsyPro Panelini Aç');
      linkBtn.href = safeHref(`${apiBase}/tr/etsy`);
      linkBtn.target = '_blank';
      linkBtn.rel = 'noreferrer';
      card.appendChild(linkBtn);
      mainEl.appendChild(card);
      return;
    }

    if (activeMode === 'listing') {
      await renderListingMode();
    } else if (activeMode === 'shop') {
      await renderShopMode();
    } else if (activeMode === 'search') {
      await renderSearchMode();
    } else if (activeMode === 'dashboard') {
      renderDashboardMode();
    }
  }

  async function renderListingMode() {
    const dom = cachedState.scrapedListingData || {};
    const matchesDom = String(dom.listingId || '') === String(activeId);
    const title = matchesDom && dom.title ? dom.title : `Etsy İlan #${activeId}`;

    const hero = el('div', 'psp-card');
    hero.appendChild(el('div', 'psp-card-title', 'İlan Analizi'));
    hero.appendChild(el('h2', 'psp-heading', title));
    if (matchesDom && dom.shopName) {
      hero.appendChild(el('p', 'psp-sub', `Mağaza: ${dom.shopName}`));
    }

    const stats = el('div', 'psp-grid-2');
    stats.appendChild(
      createStatBox('Canlı Fiyat', matchesDom && dom.priceStr ? `$${dom.priceStr}` : '—', matchesDom && dom.originalPriceStr ? `Eski: ${dom.originalPriceStr}` : '')
    );
    stats.appendChild(
      createStatBox(
        'Yorum / Puan',
        matchesDom && dom.totalReviews != null ? String(dom.totalReviews) : '—',
        matchesDom && dom.itemAverage != null ? `★ ${dom.itemAverage}` : ''
      )
    );
    hero.appendChild(stats);

    const actions = el('div', 'psp-row-gap');
    const syncBtn = el('button', 'psp-btn psp-btn--primary', 'Havuza Kaydet');
    const syncStatus = el('p', 'psp-hint', '');
    syncBtn.addEventListener('click', () => {
      syncBtn.disabled = true;
      syncStatus.textContent = 'Gönderiliyor...';
      chrome.runtime.sendMessage(
        {
          type: 'SYNC_SCRAPE_DATA',
          payload: {
            type: 'listing_scrape',
            listingId: activeId,
            title,
            price: dom.price || 0,
            totalReviews: dom.totalReviews,
            itemAverage: dom.itemAverage,
            shopName: dom.shopName || null,
            tags: dom.tags || [],
            imageUrl: dom.imageUrl || null,
            isDigital: Boolean(dom.isDigital),
            url: dom.url || `https://www.etsy.com/listing/${activeId}`,
          },
        },
        (res) => {
          syncBtn.disabled = false;
          syncStatus.textContent = res?.ok
            ? 'PodsyPro havuzuna ve cPanel ambarına kaydedildi.'
            : res?.error === 'NO_TOKEN'
              ? 'Önce ⚙ Ayarlardan PodsyPro tokenınızı girin.'
              : res?.error || 'Senkronizasyon hatası.';
        }
      );
    });

    const cloneLink = el('a', 'psp-btn psp-btn--secondary', 'PodsyPro AI Klonla');
    cloneLink.href = safeHref(`${apiBase}/tr/etsy?view=ai-clone&clone_listing_id=${encodeURIComponent(activeId)}`);
    cloneLink.target = '_blank';
    cloneLink.rel = 'noreferrer';

    const studioLink = el('a', 'psp-btn psp-btn--ghost', 'Stüdyoda Tasarla');
    studioLink.href = safeHref(`${apiBase}/tr/etsy?view=tools-studio&clone_listing_id=${encodeURIComponent(activeId)}`);
    studioLink.target = '_blank';
    studioLink.rel = 'noreferrer';

    actions.append(syncBtn, cloneLink, studioLink);
    hero.append(actions, syncStatus);
    mainEl.appendChild(hero);

    if (hasToken) {
      const poolCard = el('div', 'psp-card');
      poolCard.appendChild(el('div', 'psp-card-title', 'PodsyPro Havuz Verisi'));
      const loadingHint = el('p', 'psp-hint', 'Havuz kontrol ediliyor...');
      poolCard.appendChild(loadingHint);
      mainEl.appendChild(poolCard);

      chrome.runtime.sendMessage(
        { type: 'LOOKUP_PODSY', params: { listingId: activeId } },
        (res) => {
          loadingHint.remove();
          if (!res?.ok || !res.found || !res.listing) {
            poolCard.appendChild(
              el('p', 'psp-sub', 'Bu ilan henüz havuzda yok. "Havuza Kaydet" ile ekleyebilirsiniz.')
            );
            return;
          }
          const l = res.listing;
          const pGrid = el('div', 'psp-grid-2');
          pGrid.appendChild(
            createStatBox(
              'Görüntülenme',
              Number(l.views || 0).toLocaleString('tr-TR'),
              l.last_delta_views > 0 ? `+${l.last_delta_views} günlük` : ''
            )
          );
          pGrid.appendChild(
            createStatBox(
              'Favori',
              Number(l.num_favorers || 0).toLocaleString('tr-TR'),
              l.last_delta_favs > 0 ? `+${l.last_delta_favs} günlük` : ''
            )
          );
          poolCard.appendChild(pGrid);

          const badges = el('div', 'psp-badges');
          badges.appendChild(
            el(
              'span',
              `psp-badge ${l.tag_count >= 13 ? 'psp-badge--ok' : 'psp-badge--warn'}`,
              `${l.tag_count}/13 Etiket`
            )
          );
          badges.appendChild(
            el(
              'span',
              `psp-badge ${l.has_video ? 'psp-badge--ok' : 'psp-badge--warn'}`,
              l.has_video ? 'Video Var' : 'Video Yok'
            )
          );
          if (l.listing_age_days != null) {
            badges.appendChild(el('span', 'psp-badge', `${l.listing_age_days} günlük`));
          }
          poolCard.appendChild(badges);
        }
      );
    }
  }

  async function renderShopMode() {
    const dom = cachedState.scrapedShopData || {};
    const salesState = cachedState.salesAnalysisState || {};
    const isMatch = (dom.shopName || '').toLowerCase() === String(activeId).toLowerCase();

    const card = el('div', 'psp-card');
    card.appendChild(el('div', 'psp-card-title', 'Rakip Mağaza Analizi'));
    card.appendChild(el('h2', 'psp-heading', activeId));
    if (isMatch && dom.shopTitle && dom.shopTitle !== activeId) {
      card.appendChild(el('p', 'psp-sub', dom.shopTitle));
    }

    const stats = el('div', 'psp-grid-2');
    stats.appendChild(
      createStatBox('Toplam Satış', isMatch && dom.totalSales ? Number(dom.totalSales).toLocaleString('tr-TR') : '—')
    );
    stats.appendChild(
      createStatBox('Satış Geçmişi', isMatch && dom.isSalesPublic ? 'Açık (Taranabilir)' : 'Gizli / Kontrol Edin')
    );
    card.appendChild(stats);

    const feedback = el('p', 'psp-hint', '');
    const row = el('div', 'psp-row-gap');

    const syncShopBtn = el('button', 'psp-btn psp-btn--secondary', 'Mağazayı Havuza Kaydet');
    syncShopBtn.addEventListener('click', () => {
      syncShopBtn.disabled = true;
      chrome.runtime.sendMessage(
        {
          type: 'SYNC_SCRAPE_DATA',
          payload: {
            type: 'shop_scrape',
            shopName: activeId,
            shopTitle: dom.shopTitle || activeId,
            totalSales: dom.totalSales || 0,
            isSalesPublic: Boolean(dom.isSalesPublic),
            salesUrl: dom.salesUrl || null,
          },
        },
        (res) => {
          syncShopBtn.disabled = false;
          feedback.textContent = res?.ok ? 'Mağaza PodsyPro havuzuna kaydedildi.' : res?.error || 'Hata oluştu.';
        }
      );
    });

    const analyzeSalesBtn = el(
      'button',
      'psp-btn psp-btn--primary',
      salesState.running ? `Taranıyor (${salesState.page}/${salesState.maxPage})...` : 'Satış Geçmişini Tara (/sold)'
    );
    analyzeSalesBtn.disabled = Boolean(salesState.running) || !(isMatch && dom.salesUrl);
    analyzeSalesBtn.addEventListener('click', () => {
      analyzeSalesBtn.disabled = true;
      feedback.textContent = 'Etsy /sold sayfaları taranıyor...';
      chrome.runtime.sendMessage(
        {
          type: 'START_SALES_ANALYSIS',
          salesUrl: dom.salesUrl,
          shopName: activeId,
        },
        (res) => {
          analyzeSalesBtn.disabled = false;
          feedback.textContent = res?.ok
            ? `${res.results?.length || 0} ürünün satış dağılımı analiz edilip kaydedildi.`
            : res?.error || 'Satış analizi tamamlanamadı.';
          loadConfigAndToken().then(render);
        }
      );
    });

    row.append(analyzeSalesBtn, syncShopBtn);
    card.append(row, feedback);
    mainEl.appendChild(card);

    if (
      Array.isArray(salesState.results) &&
      salesState.results.length > 0 &&
      (salesState.shopName || '').toLowerCase() === String(activeId).toLowerCase()
    ) {
      const topCard = el('div', 'psp-card');
      topCard.appendChild(el('div', 'psp-card-title', 'Son Satılan En Çok Satan Ürünler'));
      const list = el('div', 'psp-list');
      for (const item of salesState.results.slice(0, 15)) {
        const rowItem = el('div', 'psp-list-item');
        const idLink = el('a', 'psp-link', `#${item.listingId}`);
        idLink.href = safeHref(`https://www.etsy.com/listing/${encodeURIComponent(item.listingId)}`);
        idLink.target = '_blank';
        idLink.rel = 'noreferrer';

        const rightBox = el('div', 'psp-row-gap');
        rightBox.appendChild(el('span', 'psp-badge psp-badge--ok', `${item.salesCount} satış görünümü`));
        const cloneBtn = el('a', 'psp-link', 'AI Klon');
        cloneBtn.href = safeHref(`${apiBase}/tr/etsy?view=ai-clone&clone_listing_id=${encodeURIComponent(item.listingId)}`);
        cloneBtn.target = '_blank';
        cloneBtn.rel = 'noreferrer';
        rightBox.appendChild(cloneBtn);

        rowItem.append(idLink, rightBox);
        list.appendChild(rowItem);
      }
      topCard.appendChild(list);
      mainEl.appendChild(topCard);
    }
  }

  async function renderSearchMode() {
    const dom = cachedState.scrapedSearchData || {};
    const keyword = dom.keyword || activeId || '';
    const listings = Array.isArray(dom.listings) ? dom.listings : [];

    const card = el('div', 'psp-card');
    card.appendChild(el('div', 'psp-card-title', 'Arama & Niş Yakalayıcı'));
    card.appendChild(el('h2', 'psp-heading', keyword || 'Etsy Arama'));
    card.appendChild(
      el('p', 'psp-sub', `Bu sayfadan ${listings.length} ürün kartı yakalandı.`)
    );

    const feedback = el('p', 'psp-hint', '');
    const row = el('div', 'psp-row-gap');

    const saveBtn = el('button', 'psp-btn psp-btn--primary', 'Havuza Kaydet & Takibe Al');
    saveBtn.addEventListener('click', () => {
      saveBtn.disabled = true;
      chrome.runtime.sendMessage(
        {
          type: 'SYNC_SCRAPE_DATA',
          payload: {
            type: 'search_scrape',
            keyword,
            listings,
            addToWatchlist: true,
          },
        },
        (res) => {
          saveBtn.disabled = false;
          feedback.textContent = res?.ok
            ? `${res.captured || 0} ilan havuza eklendi ve "${keyword}" takibe alındı.`
            : res?.error || 'Kaydetme hatası.';
        }
      );
    });

    const studioBtn = el('a', 'psp-btn psp-btn--secondary', 'Nişi Stüdyoda Tasarla');
    studioBtn.href = safeHref(`${apiBase}/tr/etsy?view=tools-studio&niche=${encodeURIComponent(keyword)}`);
    studioBtn.target = '_blank';
    studioBtn.rel = 'noreferrer';

    row.append(saveBtn, studioBtn);
    card.append(row, feedback);
    mainEl.appendChild(card);

    if (hasToken && keyword) {
      chrome.runtime.sendMessage(
        { type: 'LOOKUP_PODSY', params: { keyword } },
        (res) => {
          if (!res?.ok || !res.found || !res.keyword) return;
          const kw = res.keyword;
          const oppCard = el('div', 'psp-card');
          oppCard.appendChild(el('div', 'psp-card-title', 'PodsyPro Fırsat Skoru'));
          const grid = el('div', 'psp-grid-2');
          grid.appendChild(
            createStatBox('Fırsat Skoru', `${kw.opportunity?.score || 0}/100`, kw.opportunity?.label || '')
          );
          grid.appendChild(
            createStatBox('Ort. Fiyat', `$${Number(kw.avg_price || 0).toFixed(2)}`, `${Number(kw.etsy_total_count || 0).toLocaleString('tr-TR')} rakip`)
          );
          oppCard.appendChild(grid);
          mainEl.appendChild(oppCard);
        }
      );
    }
  }

  function renderDashboardMode() {
    const dom = cachedState.scrapedDashboardData || {};

    const card = el('div', 'psp-card');
    card.appendChild(el('div', 'psp-card-title', 'Satıcı Paneli & Etsy Ads Köprüsü'));
    card.appendChild(el('h2', 'psp-heading', dom.isAdsPage ? 'Etsy Ads Verileri' : 'Seller Dashboard'));
    card.appendChild(
      el('p', 'psp-sub', 'Reklam harcaması, tıklama ve ciro değerlerini PodsyPro & cPanel ambarına aktarın.')
    );

    const shopInput = el('input', 'psp-input');
    shopInput.placeholder = 'Mağaza Adı (örn. MyPodShop)';
    shopInput.value = 'My Shop';

    const spendInput = el('input', 'psp-input');
    spendInput.type = 'number';
    spendInput.step = '0.01';
    spendInput.value = String(dom.spend || 0);

    const revInput = el('input', 'psp-input');
    revInput.type = 'number';
    revInput.step = '0.01';
    revInput.value = String(dom.revenueFromAds || 0);

    const clicksInput = el('input', 'psp-input');
    clicksInput.type = 'number';
    clicksInput.value = String(dom.clicks || 0);

    const ordersInput = el('input', 'psp-input');
    ordersInput.type = 'number';
    ordersInput.value = String(dom.ordersFromAds || 0);

    const formGrid = el('div', 'psp-grid-2');
    const wrapField = (lbl, inp) => {
      const l = el('label', 'psp-label', lbl);
      l.appendChild(inp);
      return l;
    };
    formGrid.append(
      wrapField('Mağaza Adı', shopInput),
      wrapField('Reklam Harcaması ($)', spendInput),
      wrapField('Reklam Cirosu ($)', revInput),
      wrapField('Tıklama', clicksInput),
      wrapField('Reklam Siparişi', ordersInput)
    );

    const feedback = el('p', 'psp-hint', '');
    const syncAdsBtn = el('button', 'psp-btn psp-btn--primary', 'Etsy Ads Verisini Senkronize Et');
    syncAdsBtn.addEventListener('click', () => {
      syncAdsBtn.disabled = true;
      chrome.runtime.sendMessage(
        {
          type: 'SYNC_SCRAPE_DATA',
          payload: {
            type: 'ads_scrape',
            shopName: shopInput.value.trim() || 'My Shop',
            spend: Number(spendInput.value) || 0,
            revenueFromAds: Number(revInput.value) || 0,
            clicks: Number(clicksInput.value) || 0,
            views: dom.views || 0,
            ordersFromAds: Number(ordersInput.value) || 0,
            url: dom.url || '',
          },
        },
        (res) => {
          syncAdsBtn.disabled = false;
          feedback.textContent = res?.ok
            ? `Kaydedildi (ROAS: ${res.roas || 0}x).`
            : res?.error || 'Senkronizasyon hatası.';
        }
      );
    });

    const dashLink = el('a', 'psp-btn psp-btn--secondary', 'Mağazam & Kâr Hesapla');
    dashLink.href = safeHref(`${apiBase}/tr/etsy?view=my-shop`);
    dashLink.target = '_blank';
    dashLink.rel = 'noreferrer';

    const row = el('div', 'psp-row-gap');
    row.append(syncAdsBtn, dashLink);

    card.append(formGrid, row, feedback);
    mainEl.appendChild(card);
  }

  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local') return;
    await loadConfigAndToken();
    await detectTab();
    render();
  });

  chrome.tabs.onActivated.addListener(async () => {
    await detectTab();
    render();
  });

  chrome.tabs.onUpdated.addListener(async (_tabId, changeInfo) => {
    if (changeInfo.url || changeInfo.status === 'complete') {
      await loadConfigAndToken();
      await detectTab();
      render();
    }
  });

  (async () => {
    await loadConfigAndToken();
    await detectTab();
    await render();
  })();
})();
