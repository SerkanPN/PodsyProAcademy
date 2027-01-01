// PodsyPro Etsy Analyzer — Full Intelligence Side Panel (EN / TR / ID, XSS-Safe DOM)

(() => {
  const I18N = {
    en: {
      connected: 'Connected to PodsyPro',
      needToken: 'Connect account (⚙)',
      settingsTitle: 'Connection Settings',
      lblApi: 'Workspace URL',
      lblToken: 'Extension Token',
      save: 'Save',
      getToken: 'Get Token',
      invalidUrl: 'Enter a valid HTTPS (or localhost) URL.',
      settingsSaved: 'Settings saved.',
      idleTitle: 'Open Any Etsy Page',
      idleDesc:
        'Visit any Etsy listing, shop, search page, or Seller Dashboard and click PodsyPro to view live insights.',
      openWorkspace: 'Open PodsyPro Workspace',
      listingBadge: 'Listing Intelligence',
      shopLabel: 'Shop',
      livePrice: 'Current Price',
      wasPrice: 'Original',
      reviewsRating: 'Reviews & Rating',
      totalViews: 'Total Views',
      favorites: 'Favorites',
      favRate: 'Fav Rate',
      estSales: 'Est. Sales',
      estRevenue: 'Est. Revenue',
      listingAge: 'Listing Age',
      daysUnit: 'days',
      dailyPace: '/day',
      views24h: 'views (24h)',
      inCarts: 'in carts',
      seoTitle: 'SEO & Listing Audit',
      seoScore: 'SEO Score',
      tagsCount: 'Tags',
      hasVideo: 'Video Present',
      noVideo: 'No Video',
      titleLen: 'Title',
      stockLeft: 'Stock',
      tagsTitle: 'SEO Tags',
      copyTags: 'Copy All Tags',
      copiedTags: 'Copied!',
      profitTitle: 'Quick Profit Calculator',
      salePrice: 'Sale Price ($)',
      costUsd: 'Product / POD Cost ($)',
      etsyFees: 'Est. Etsy Fees',
      netProfit: 'Est. Net Profit',
      saveListing: 'Save Listing',
      saving: 'Saving...',
      savedListing: 'Listing saved to your PodsyPro workspace.',
      cloneAi: 'Clone with AI',
      studioBtn: 'Design Studio',
      loadingMetrics: 'Loading live market metrics...',
      noDataYet: 'Connect your PodsyPro token in ⚙ Settings to load full marketplace views, favorites, tags, and sales estimates.',
      shopBadge: 'Shop Intelligence',
      totalSales: 'Total Sales',
      activeListings: 'Active Listings',
      salesPublic: 'Sales History',
      publicYes: 'Public (Scannable)',
      publicNo: 'Private',
      saveShop: 'Save Shop',
      savedShop: 'Shop saved to your workspace.',
      scanSold: 'Scan Sold History',
      scanningSold: 'Scanning',
      soldDone: 'products analyzed & synced to your workspace.',
      scanningMsg: 'Scanning sold history pages...',
      topProductsTitle: 'Top Selling & Popular Products',
      searchBadge: 'Niche & Keyword Intelligence',
      capturedCards: 'listings captured from this search page.',
      saveKeyword: 'Save & Track Keyword',
      savedKeyword: 'Saved to your tracked keywords.',
      studioNiche: 'Open in Studio',
      oppScore: 'Opportunity Score',
      competitors: 'Competitors',
      avgPrice: 'Avg Price',
      avgViews: 'Avg Views',
      avgFavs: 'Avg Favs',
      digitalShare: 'Digital',
      adsBadge: 'Seller Dashboard & Etsy Ads',
      adsSub: 'Sync your Etsy Ads spend, clicks, and revenue into your PodsyPro profit analytics.',
      shopNameField: 'Shop Name',
      spendField: 'Ad Spend ($)',
      revField: 'Ad Revenue ($)',
      clicksField: 'Clicks',
      ordersField: 'Ad Orders',
      syncAdsBtn: 'Sync Etsy Ads',
      adsSynced: 'Etsy Ads metrics synced',
      openMyShop: 'My Shop & Profit',
      syncError: 'Could not sync. Check your token in Settings.',
    },
    tr: {
      connected: 'PodsyPro Bağlı',
      needToken: 'Hesap bağlayın (⚙)',
      settingsTitle: 'Bağlantı Ayarları',
      lblApi: 'Panel Adresi',
      lblToken: 'Uzantı Anahtarı',
      save: 'Kaydet',
      getToken: 'Anahtar Al',
      invalidUrl: 'Geçerli bir HTTPS (veya localhost) adresi girin.',
      settingsSaved: 'Ayarlar kaydedildi.',
      idleTitle: 'Bir Etsy Sayfası Açın',
      idleDesc:
        'Herhangi bir Etsy ilan, mağaza, arama veya Satıcı Paneli sayfasını açıp PodsyPro butonuna tıklayın; tüm analizler burada otomatik görünür.',
      openWorkspace: 'PodsyPro Panelini Aç',
      listingBadge: 'İlan Analizi',
      shopLabel: 'Mağaza',
      livePrice: 'Satış Fiyatı',
      wasPrice: 'İndirim Öncesi',
      reviewsRating: 'Yorum & Puan',
      totalViews: 'Görüntülenme',
      favorites: 'Favori',
      favRate: 'Favori Oranı',
      estSales: 'Tahmini Satış',
      estRevenue: 'Tahmini Ciro',
      listingAge: 'İlan Yaşı',
      daysUnit: 'gün',
      dailyPace: '/gün',
      views24h: 'görüntülenme (24s)',
      inCarts: 'kişinin sepetinde',
      seoTitle: 'SEO ve İlan Denetimi',
      seoScore: 'SEO Puanı',
      tagsCount: 'Etiket',
      hasVideo: 'Video Var',
      noVideo: 'Video Yok',
      titleLen: 'Başlık',
      stockLeft: 'Stok',
      tagsTitle: 'SEO Etiketleri',
      copyTags: 'Tümünü Kopyala',
      copiedTags: 'Kopyalandı!',
      profitTitle: 'Hızlı Kâr Hesaplayıcı',
      salePrice: 'Satış Fiyatı ($)',
      costUsd: 'Ürün / Baskı Maliyeti ($)',
      etsyFees: 'Tahmini Etsy Kesintisi',
      netProfit: 'Tahmini Net Kâr',
      saveListing: 'İlanı Kaydet',
      saving: 'Kaydediliyor...',
      savedListing: 'İlan PodsyPro hesabınıza kaydedildi.',
      cloneAi: 'PodsyPro AI Klonla',
      studioBtn: 'Stüdyoda Tasarla',
      loadingMetrics: 'Canlı pazar verileri yükleniyor...',
      noDataYet: 'Tüm görüntülenme, favori, etiket ve satış tahminlerini görmek için ⚙ Ayarlardan bağlantı anahtarınızı ekleyin.',
      shopBadge: 'Mağaza Analizi',
      totalSales: 'Toplam Satış',
      activeListings: 'Aktif İlan',
      salesPublic: 'Satış Geçmişi',
      publicYes: 'Açık (Taranabilir)',
      publicNo: 'Gizli',
      saveShop: 'Mağazayı Kaydet',
      savedShop: 'Mağaza PodsyPro hesabınıza kaydedildi.',
      scanSold: 'Satış Geçmişini Tara',
      scanningSold: 'Taranıyor',
      soldDone: 'ürünün satış dağılımı analiz edilip kaydedildi.',
      scanningMsg: 'Mağaza satış sayfaları taranıyor...',
      topProductsTitle: 'En Çok Satan & Popüler Ürünler',
      searchBadge: 'Niş & Kelime Analizi',
      capturedCards: 'ilan kartı bu arama sayfasından analiz edildi.',
      saveKeyword: 'Kaydet & Takibe Al',
      savedKeyword: 'Anahtar kelime ve ilanlar hesabınıza kaydedildi.',
      studioNiche: 'Stüdyoda Tasarla',
      oppScore: 'Fırsat Skoru',
      competitors: 'Rakip İlan',
      avgPrice: 'Ort. Fiyat',
      avgViews: 'Ort. Görüntülenme',
      avgFavs: 'Ort. Favori',
      digitalShare: 'Dijital Oranı',
      adsBadge: 'Satıcı Paneli & Etsy Ads',
      adsSub: 'Etsy Ads harcama, tıklama ve ciro verilerinizi PodsyPro kâr analizlerinize aktarın.',
      shopNameField: 'Mağaza Adı',
      spendField: 'Reklam Harcaması ($)',
      revField: 'Reklam Cirosu ($)',
      clicksField: 'Tıklama',
      ordersField: 'Reklam Siparişi',
      syncAdsBtn: 'Etsy Ads Verisini Aktar',
      adsSynced: 'Etsy Ads verileri hesabınıza aktarıldı',
      openMyShop: 'Mağazam & Kâr',
      syncError: 'İşlem tamamlanamadı. Ayarlardan bağlantı anahtarınızı kontrol edin.',
    },
    id: {
      connected: 'Terhubung ke PodsyPro',
      needToken: 'Hubungkan akun (⚙)',
      settingsTitle: 'Pengaturan Koneksi',
      lblApi: 'URL Workspace',
      lblToken: 'Token Ekstensi',
      save: 'Simpan',
      getToken: 'Ambil Token',
      invalidUrl: 'Masukkan URL HTTPS (atau localhost) yang valid.',
      settingsSaved: 'Pengaturan disimpan.',
      idleTitle: 'Buka Halaman Etsy',
      idleDesc:
        'Buka halaman produk, toko, pencarian, atau Dasbor Penjual Etsy lalu klik PodsyPro untuk melihat analisis lengkap.',
      openWorkspace: 'Buka Workspace PodsyPro',
      listingBadge: 'Analisis Produk',
      shopLabel: 'Toko',
      livePrice: 'Harga Saat Ini',
      wasPrice: 'Harga Awal',
      reviewsRating: 'Ulasan & Rating',
      totalViews: 'Total Dilihat',
      favorites: 'Favorit',
      favRate: 'Rasio Favorit',
      estSales: 'Est. Penjualan',
      estRevenue: 'Est. Omzet',
      listingAge: 'Usia Listing',
      daysUnit: 'hari',
      dailyPace: '/hari',
      views24h: 'dilihat (24j)',
      inCarts: 'di keranjang',
      seoTitle: 'Audit SEO & Listing',
      seoScore: 'Skor SEO',
      tagsCount: 'Tag',
      hasVideo: 'Ada Video',
      noVideo: 'Tanpa Video',
      titleLen: 'Judul',
      stockLeft: 'Stok',
      tagsTitle: 'Tag SEO',
      copyTags: 'Salin Semua Tag',
      copiedTags: 'Disalin!',
      profitTitle: 'Kalkulator Profit Cepat',
      salePrice: 'Harga Jual ($)',
      costUsd: 'Biaya Produk / POD ($)',
      etsyFees: 'Est. Biaya Etsy',
      netProfit: 'Est. Profit Bersih',
      saveListing: 'Simpan Produk',
      saving: 'Menyimpan...',
      savedListing: 'Produk disimpan ke akun PodsyPro Anda.',
      cloneAi: 'Kloning AI',
      studioBtn: 'Desain di Studio',
      loadingMetrics: 'Memuat data pasar langsung...',
      noDataYet: 'Masukkan token PodsyPro di ⚙ Pengaturan untuk melihat tayangan, favorit, tag, dan estimasi penjualan lengkap.',
      shopBadge: 'Analisis Toko',
      totalSales: 'Total Penjualan',
      activeListings: 'Produk Aktif',
      salesPublic: 'Riwayat Penjualan',
      publicYes: 'Publik (Dapat Dipindai)',
      publicNo: 'Privat',
      saveShop: 'Simpan Toko',
      savedShop: 'Toko disimpan ke akun Anda.',
      scanSold: 'Pindai Riwayat Terjual',
      scanningSold: 'Memindai',
      soldDone: 'produk dianalisis dan disimpan.',
      scanningMsg: 'Memindai halaman penjualan...',
      topProductsTitle: 'Produk Terlaris & Populer',
      searchBadge: 'Analisis Niche & Kata Kunci',
      capturedCards: 'produk diambil dari halaman pencarian ini.',
      saveKeyword: 'Simpan & Lacak Kata Kunci',
      savedKeyword: 'Kata kunci & produk disimpan ke akun Anda.',
      studioNiche: 'Buka di Studio',
      oppScore: 'Skor Peluang',
      competitors: 'Kompetitor',
      avgPrice: 'Harga Rata-rata',
      avgViews: 'Rata-rata Dilihat',
      avgFavs: 'Rata-rata Favorit',
      digitalShare: 'Digital',
      adsBadge: 'Dasbor Penjual & Etsy Ads',
      adsSub: 'Sinkronkan belanja, klik, dan omzet Etsy Ads ke analitik profit PodsyPro Anda.',
      shopNameField: 'Nama Toko',
      spendField: 'Belanja Iklan ($)',
      revField: 'Omzet Iklan ($)',
      clicksField: 'Klik',
      ordersField: 'Pesanan Iklan',
      syncAdsBtn: 'Sinkronkan Etsy Ads',
      adsSynced: 'Metrik Etsy Ads berhasil disinkronkan',
      openMyShop: 'Toko & Profit',
      syncError: 'Gagal menyinkronkan. Periksa token di Pengaturan.',
    },
  };

  const mainEl = document.getElementById('psp-main');
  const statusEl = document.getElementById('psp-conn-status');
  const settingsPanel = document.getElementById('psp-settings-panel');
  const toggleSettingsBtn = document.getElementById('psp-toggle-settings');
  const apiBaseInput = document.getElementById('psp-api-base');
  const tokenInput = document.getElementById('psp-token-input');
  const saveSettingsBtn = document.getElementById('psp-save-settings');
  const openTokenPageLink = document.getElementById('psp-open-token-page');
  const settingsFeedback = document.getElementById('psp-settings-feedback');
  const settingsTitleEl = document.getElementById('psp-settings-title');
  const lblApiEl = document.getElementById('psp-lbl-api');
  const lblTokenEl = document.getElementById('psp-lbl-token');
  const langButtons = Array.from(document.querySelectorAll('.psp-lang-btn'));

  let activeMode = null;
  let activeId = null;
  let cachedState = {};
  let apiBase = 'https://podsy.pro';
  let hasToken = false;
  let lang = 'en';
  let lastLookupCache = { key: '', data: null };

  function t() {
    return I18N[lang] || I18N.en;
  }

  function localePathPrefix() {
    return lang === 'en' ? '' : `/${lang}`;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function safeHref(url) {
    try {
      const parsed = new URL(url);
      if (
        parsed.protocol === 'https:' ||
        (parsed.protocol === 'http:' &&
          (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
      ) {
        return parsed.toString();
      }
    } catch {
      return '#';
    }
    return '#';
  }

  function formatNum(n) {
    const num = Number(n || 0);
    const intl = lang === 'tr' ? 'tr-TR' : lang === 'id' ? 'id-ID' : 'en-US';
    return num.toLocaleString(intl);
  }

  function createStatBox(label, value, subText) {
    const box = el('div', 'psp-stat');
    box.appendChild(el('div', 'psp-stat-label', label));
    box.appendChild(el('div', 'psp-stat-val', value));
    if (subText) box.appendChild(el('div', 'psp-stat-delta', subText));
    return box;
  }

  function detectBrowserLang() {
    const nav = (navigator.language || 'en').toLowerCase();
    if (nav.startsWith('tr')) return 'tr';
    if (nav.startsWith('id')) return 'id';
    return 'en';
  }

  function applyStaticCopy() {
    const copy = t();
    settingsTitleEl.textContent = copy.settingsTitle;
    lblApiEl.textContent = copy.lblApi;
    lblTokenEl.textContent = copy.lblToken;
    saveSettingsBtn.textContent = copy.save;
    openTokenPageLink.textContent = copy.getToken;
    openTokenPageLink.href = safeHref(`${apiBase}${localePathPrefix()}/etsy?view=chrome-extension`);

    langButtons.forEach((btn) => {
      const code = btn.getAttribute('data-lang');
      btn.classList.toggle('psp-lang-btn--active', code === lang);
    });

    if (hasToken) {
      statusEl.textContent = copy.connected;
      statusEl.className = 'psp-status psp-status--ok';
    } else {
      statusEl.textContent = copy.needToken;
      statusEl.className = 'psp-status psp-status--warn';
    }
  }

  async function loadConfigAndToken() {
    let defaultBase = 'https://podsy.pro';
    try {
      const res = await fetch(chrome.runtime.getURL('config.json'));
      const cfg = await res.json();
      if (cfg && typeof cfg.apiBaseUrl === 'string' && cfg.apiBaseUrl.startsWith('http')) {
        const cleanedCfg = cfg.apiBaseUrl.replace(/\/+$/, '');
        defaultBase = cleanedCfg === 'https://app.podsy.pro' ? 'https://podsy.pro' : cleanedCfg;
      }
    } catch {
      // Keep default
    }

    const stored = await chrome.storage.local.get([
      'podsy_api_base',
      'podsy_ext_token',
      'podsy_ext_lang',
      'scrapedListingData',
      'scrapedShopData',
      'scrapedSearchData',
      'scrapedDashboardData',
      'salesAnalysisState',
    ]);

    lang = stored.podsy_ext_lang && I18N[stored.podsy_ext_lang] ? stored.podsy_ext_lang : detectBrowserLang();
    const rawStoredBase = (stored.podsy_api_base || '').replace(/\/+$/, '');
    apiBase =
      rawStoredBase && rawStoredBase !== 'https://app.podsy.pro'
        ? rawStoredBase
        : defaultBase;
    if (rawStoredBase === 'https://app.podsy.pro') {
      chrome.storage.local.set({ podsy_api_base: apiBase }).catch(() => {});
    }
    hasToken = Boolean(stored.podsy_ext_token && String(stored.podsy_ext_token).trim().length > 10);
    cachedState = stored;

    apiBaseInput.value = apiBase;
    tokenInput.value = stored.podsy_ext_token || '';
    applyStaticCopy();
  }

  langButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextLang = btn.getAttribute('data-lang');
      if (!nextLang || !I18N[nextLang]) return;
      lang = nextLang;
      await chrome.storage.local.set({ podsy_ext_lang: nextLang });
      applyStaticCopy();
      render();
    });
  });

  toggleSettingsBtn.addEventListener('click', () => {
    settingsPanel.classList.toggle('psp-hidden');
  });

  saveSettingsBtn.addEventListener('click', async () => {
    const rawBase = apiBaseInput.value.trim().replace(/\/+$/, '');
    const rawTok = tokenInput.value.trim();
    const safeUrl = safeHref(rawBase);
    if (safeUrl === '#') {
      settingsFeedback.textContent = t().invalidUrl;
      return;
    }
    await chrome.storage.local.set({
      podsy_api_base: rawBase,
      podsy_ext_token: rawTok,
    });
    settingsFeedback.textContent = t().settingsSaved;
    lastLookupCache = { key: '', data: null };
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

  function lookupAsync(params) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'LOOKUP_PODSY', params }, (res) => {
        resolve(res || { ok: false });
      });
    });
  }

  async function render() {
    const copy = t();
    mainEl.replaceChildren();

    if (!activeMode || !activeId) {
      const card = el('div', 'psp-card');
      card.appendChild(el('h2', 'psp-heading', copy.idleTitle));
      card.appendChild(el('p', 'psp-sub', copy.idleDesc));
      const linkBtn = el('a', 'psp-btn psp-btn--primary', copy.openWorkspace);
      linkBtn.href = safeHref(`${apiBase}${localePathPrefix()}/etsy`);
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
    const copy = t();
    const dom = cachedState.scrapedListingData || {};
    const matchesDom = String(dom.listingId || '') === String(activeId);

    const cacheKey = `listing:${activeId}`;
    let apiData = lastLookupCache.key === cacheKey ? lastLookupCache.data : null;

    if (!apiData && hasToken) {
      const loadingCard = el('div', 'psp-card');
      loadingCard.appendChild(el('div', 'psp-card-title', copy.listingBadge));
      loadingCard.appendChild(el('p', 'psp-hint', copy.loadingMetrics));
      mainEl.appendChild(loadingCard);

      const res = await lookupAsync({ listingId: activeId });
      if (res?.ok && res.found && res.listing) {
        apiData = res.listing;
        lastLookupCache = { key: cacheKey, data: apiData };
      }
      loadingCard.remove();
    }

    const title = apiData?.title || (matchesDom && dom.title) || `Etsy Listing #${activeId}`;
    const shopName = apiData?.shop_name || (matchesDom && dom.shopName) || null;
    const priceNum =
      matchesDom && dom.price > 0
        ? Number(dom.price)
        : Number(apiData?.price || 0);
    const priceDisplay =
      matchesDom && dom.priceStr
        ? `$${dom.priceStr}`
        : priceNum > 0
          ? `$${priceNum.toFixed(2)}`
          : '—';
    const imageUrl = apiData?.image_url || (matchesDom ? dom.imageUrl : null);
    const reviewCount =
      apiData?.shop_review_count ?? (matchesDom ? dom.totalReviews : null);
    const reviewAvg =
      apiData?.shop_review_average ?? (matchesDom ? dom.itemAverage : null);
    const tags =
      Array.isArray(apiData?.tags) && apiData.tags.length > 0
        ? apiData.tags
        : matchesDom && Array.isArray(dom.tags)
          ? dom.tags
          : [];
    const hasVideo = Boolean(apiData?.has_video || (matchesDom && dom.hasVideoDom));

    // Hero Summary Card
    const hero = el('div', 'psp-card');
    const headRow = el('div', 'psp-card-head');
    headRow.appendChild(el('div', 'psp-card-title', copy.listingBadge));
    if (apiData?.seo_score != null) {
      headRow.appendChild(
        el(
          'span',
          `psp-badge ${apiData.seo_score >= 80 ? 'psp-badge--ok' : 'psp-badge--warn'}`,
          `${copy.seoScore}: ${apiData.seo_score}/100`
        )
      );
    }
    hero.appendChild(headRow);

    const heroBody = el('div', 'psp-hero-row');
    if (imageUrl && safeHref(imageUrl) !== '#') {
      const img = el('img', 'psp-thumb');
      img.src = safeHref(imageUrl);
      img.alt = title;
      heroBody.appendChild(img);
    }
    const titleBox = el('div');
    titleBox.style.minWidth = '0';
    titleBox.appendChild(el('h2', 'psp-heading', title));
    if (shopName) {
      const shopLink = el('a', 'psp-link', `${copy.shopLabel}: ${shopName}`);
      shopLink.href = safeHref(`https://www.etsy.com/shop/${encodeURIComponent(shopName)}`);
      shopLink.target = '_blank';
      shopLink.rel = 'noreferrer';
      titleBox.appendChild(shopLink);
    }
    heroBody.appendChild(titleBox);
    hero.appendChild(heroBody);

    // Live DOM urgency signals
    const livePills = el('div', 'psp-badges');
    if (matchesDom && dom.discountPct) {
      livePills.appendChild(el('span', 'psp-badge psp-badge--hot', `-${dom.discountPct}% OFF`));
    }
    if (matchesDom && dom.views24h) {
      livePills.appendChild(el('span', 'psp-badge psp-badge--hot', `${dom.views24h} ${copy.views24h}`));
    }
    if (matchesDom && dom.inCarts) {
      livePills.appendChild(el('span', 'psp-badge psp-badge--warn', `${dom.inCarts}+ ${copy.inCarts}`));
    }
    if (livePills.children.length > 0) hero.appendChild(livePills);

    // Top 2 Price + Review Boxes
    const topGrid = el('div', 'psp-grid-2');
    topGrid.appendChild(
      createStatBox(
        copy.livePrice,
        priceDisplay,
        matchesDom && dom.originalPriceStr ? `${copy.wasPrice}: ${dom.originalPriceStr}` : ''
      )
    );
    topGrid.appendChild(
      createStatBox(
        copy.reviewsRating,
        reviewCount != null ? formatNum(reviewCount) : '—',
        reviewAvg != null ? `★ ${Number(reviewAvg).toFixed(1)}` : ''
      )
    );
    hero.appendChild(topGrid);

    // Full Marketplace KPI Grid (when lookup returned data)
    if (apiData) {
      const kpiGrid = el('div', 'psp-grid-2');
      kpiGrid.appendChild(
        createStatBox(
          copy.totalViews,
          formatNum(apiData.views),
          apiData.views_per_day != null
            ? `${apiData.views_per_day}${copy.dailyPace}`
            : apiData.last_delta_views > 0
              ? `+${formatNum(apiData.last_delta_views)}`
              : ''
        )
      );
      kpiGrid.appendChild(
        createStatBox(
          copy.favorites,
          formatNum(apiData.num_favorers),
          apiData.fav_rate ? `${copy.favRate}: %${apiData.fav_rate}` : ''
        )
      );
      kpiGrid.appendChild(
        createStatBox(
          copy.estSales,
          `${formatNum(apiData.estimated_sales_min)}–${formatNum(apiData.estimated_sales_max)}`,
          apiData.estimated_monthly_sales ? `~${formatNum(apiData.estimated_monthly_sales)}/mo` : ''
        )
      );
      kpiGrid.appendChild(
        createStatBox(
          copy.estRevenue,
          `$${formatNum(Math.round(apiData.estimated_revenue || 0))}`,
          apiData.listing_age_days ? `${copy.listingAge}: ${apiData.listing_age_days} ${copy.daysUnit}` : ''
        )
      );
      hero.appendChild(kpiGrid);
    } else if (!hasToken) {
      hero.appendChild(el('p', 'psp-hint', copy.noDataYet));
    }

    // Actions Row
    const actions = el('div', 'psp-row-gap');
    const syncBtn = el('button', 'psp-btn psp-btn--primary', copy.saveListing);
    const syncStatus = el('p', 'psp-hint', '');
    syncBtn.addEventListener('click', () => {
      syncBtn.disabled = true;
      syncBtn.textContent = copy.saving;
      chrome.runtime.sendMessage(
        {
          type: 'SYNC_SCRAPE_DATA',
          payload: {
            type: 'listing_scrape',
            listingId: activeId,
            title,
            price: priceNum,
            currency: apiData?.currency_code || 'USD',
            views: apiData?.views || 0,
            numFavorers: apiData?.num_favorers || 0,
            quantity: apiData?.quantity || 1,
            totalReviews: reviewCount,
            itemAverage: reviewAvg,
            shopId: apiData?.shop_id || null,
            shopName,
            tags,
            imageUrl,
            isDigital: Boolean(apiData?.is_digital ?? (matchesDom && dom.isDigital)),
            creationTimestamp: apiData?.creation_timestamp || null,
            listingAgeDays: apiData?.listing_age_days || null,
            url: `https://www.etsy.com/listing/${activeId}`,
          },
        },
        (res) => {
          syncBtn.disabled = false;
          syncBtn.textContent = copy.saveListing;
          syncStatus.textContent = res?.ok ? copy.savedListing : copy.syncError;
        }
      );
    });

    const cloneLink = el('a', 'psp-btn psp-btn--secondary', copy.cloneAi);
    cloneLink.href = safeHref(
      `${apiBase}${localePathPrefix()}/etsy?view=ai-clone&clone_listing_id=${encodeURIComponent(activeId)}`
    );
    cloneLink.target = '_blank';
    cloneLink.rel = 'noreferrer';

    const studioLink = el('a', 'psp-btn psp-btn--ghost', copy.studioBtn);
    studioLink.href = safeHref(
      `${apiBase}${localePathPrefix()}/etsy?view=tools-studio&clone_listing_id=${encodeURIComponent(activeId)}`
    );
    studioLink.target = '_blank';
    studioLink.rel = 'noreferrer';

    actions.append(syncBtn, cloneLink, studioLink);
    hero.append(actions, syncStatus);
    mainEl.appendChild(hero);

    // SEO Checklist & Tags Card
    const seoCard = el('div', 'psp-card');
    seoCard.appendChild(el('div', 'psp-card-title', copy.seoTitle));
    const badges = el('div', 'psp-badges');
    badges.appendChild(
      el(
        'span',
        `psp-badge ${tags.length >= 13 ? 'psp-badge--ok' : 'psp-badge--warn'}`,
        `${copy.tagsCount}: ${tags.length}/13`
      )
    );
    badges.appendChild(
      el(
        'span',
        `psp-badge ${hasVideo ? 'psp-badge--ok' : 'psp-badge--warn'}`,
        hasVideo ? copy.hasVideo : copy.noVideo
      )
    );
    badges.appendChild(
      el(
        'span',
        `psp-badge ${title.length >= 60 ? 'psp-badge--ok' : 'psp-badge--warn'}`,
        `${copy.titleLen}: ${title.length}/140`
      )
    );
    if (apiData?.quantity != null) {
      badges.appendChild(el('span', 'psp-badge', `${copy.stockLeft}: ${apiData.quantity}`));
    }
    seoCard.appendChild(badges);

    if (tags.length > 0) {
      const tagsHead = el('div', 'psp-card-head');
      tagsHead.appendChild(el('div', 'psp-card-title', `${copy.tagsTitle} (${tags.length})`));
      const copyTagsBtn = el('button', 'psp-btn psp-btn--ghost psp-btn--xs', copy.copyTags);
      copyTagsBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(tags.join(', '));
          copyTagsBtn.textContent = copy.copiedTags;
          setTimeout(() => {
            copyTagsBtn.textContent = copy.copyTags;
          }, 1800);
        } catch {
          // Ignore clipboard error
        }
      });
      tagsHead.appendChild(copyTagsBtn);
      seoCard.appendChild(tagsHead);

      const chipWrap = el('div', 'psp-badges');
      for (const tg of tags) {
        const tagLink = el('a', 'psp-tag-chip', tg);
        tagLink.href = safeHref(`https://www.etsy.com/search?q=${encodeURIComponent(tg)}`);
        tagLink.target = '_blank';
        tagLink.rel = 'noreferrer';
        tagLink.title =
          lang === 'tr'
            ? `Etsy'de ara: ${tg}`
            : lang === 'id'
              ? `Cari di Etsy: ${tg}`
              : `Search on Etsy: ${tg}`;
        chipWrap.appendChild(tagLink);
      }
      seoCard.appendChild(chipWrap);
    }
    mainEl.appendChild(seoCard);

    // Quick Profit Calculator Card
    const profitCard = el('div', 'psp-card');
    profitCard.appendChild(el('div', 'psp-card-title', copy.profitTitle));

    const calcGrid = el('div', 'psp-grid-2');
    const saleInput = el('input', 'psp-input');
    saleInput.type = 'number';
    saleInput.step = '0.01';
    saleInput.value = priceNum > 0 ? priceNum.toFixed(2) : '14.99';

    const costInput = el('input', 'psp-input');
    costInput.type = 'number';
    costInput.step = '0.01';
    costInput.value = apiData?.is_digital || (matchesDom && dom.isDigital) ? '0.00' : '4.50';

    const wrapInp = (lbl, inp) => {
      const l = el('label', 'psp-label', lbl);
      l.appendChild(inp);
      return l;
    };
    calcGrid.append(wrapInp(copy.salePrice, saleInput), wrapInp(copy.costUsd, costInput));

    const profitOut = el('div', 'psp-grid-2');
    const feeBox = createStatBox(copy.etsyFees, '$0.00');
    const netBox = createStatBox(copy.netProfit, '$0.00');
    profitOut.append(feeBox, netBox);

    function recalcProfit() {
      const s = Math.max(0, parseFloat(saleInput.value) || 0);
      const c = Math.max(0, parseFloat(costInput.value) || 0);
      // Standard Etsy Transaction (6.5%) + Payment Processing (~3% + $0.25) + Listing ($0.20)
      const fees = s > 0 ? s * 0.095 + 0.45 : 0;
      const net = s - fees - c;
      const margin = s > 0 ? Math.round((net / s) * 100) : 0;
      feeBox.querySelector('.psp-stat-val').textContent = `$${fees.toFixed(2)}`;
      netBox.querySelector('.psp-stat-val').textContent = `$${net.toFixed(2)}`;
      let deltaEl = netBox.querySelector('.psp-stat-delta');
      if (!deltaEl) {
        deltaEl = el('div', 'psp-stat-delta', '');
        netBox.appendChild(deltaEl);
      }
      deltaEl.textContent = `${margin}%`;
      deltaEl.style.color = net >= 0 ? '#34d399' : '#f87171';
    }

    saleInput.addEventListener('input', recalcProfit);
    costInput.addEventListener('input', recalcProfit);
    recalcProfit();

    profitCard.append(calcGrid, profitOut);
    mainEl.appendChild(profitCard);
  }

  async function renderShopMode() {
    const copy = t();
    const dom = cachedState.scrapedShopData || {};
    const salesState = cachedState.salesAnalysisState || {};
    const isDomMatch = (dom.shopName || '').toLowerCase() === String(activeId).toLowerCase();

    const cacheKey = `shop:${activeId.toLowerCase()}`;
    let apiShop = lastLookupCache.key === cacheKey ? lastLookupCache.data : null;

    if (!apiShop && hasToken) {
      const loadingCard = el('div', 'psp-card');
      loadingCard.appendChild(el('div', 'psp-card-title', copy.shopBadge));
      loadingCard.appendChild(el('p', 'psp-hint', copy.loadingMetrics));
      mainEl.appendChild(loadingCard);

      const res = await lookupAsync({ shopName: activeId });
      if (res?.ok && res.found && res.shop) {
        apiShop = res.shop;
        lastLookupCache = { key: cacheKey, data: apiShop };
      }
      loadingCard.remove();
    }

    const card = el('div', 'psp-card');
    card.appendChild(el('div', 'psp-card-title', copy.shopBadge));

    const headerRow = el('div', 'psp-hero-row');
    if (apiShop?.icon_url && safeHref(apiShop.icon_url) !== '#') {
      const av = el('img', 'psp-shop-avatar');
      av.src = safeHref(apiShop.icon_url);
      av.alt = activeId;
      headerRow.appendChild(av);
    }
    const shopText = el('div');
    shopText.appendChild(el('h2', 'psp-heading', apiShop?.shop_name || activeId));
    const subTitle = apiShop?.title || (isDomMatch ? dom.shopTitle : '');
    if (subTitle && subTitle !== activeId) {
      shopText.appendChild(el('p', 'psp-sub', subTitle));
    }
    headerRow.appendChild(shopText);
    card.appendChild(headerRow);

    const totalSalesVal =
      apiShop?.transaction_sold_count || (isDomMatch && dom.totalSales) || 0;
    const activeCountVal = apiShop?.listing_active_count ?? '—';
    const reviewsVal =
      apiShop?.review_count ?? (isDomMatch && dom.reviewCountDom ? dom.reviewCountDom : '—');
    const ratingVal = apiShop?.review_average ? `★ ${Number(apiShop.review_average).toFixed(1)}` : '';

    const stats = el('div', 'psp-grid-2');
    stats.appendChild(
      createStatBox(
        copy.totalSales,
        totalSalesVal ? formatNum(totalSalesVal) : '—',
        apiShop?.last_delta_sales > 0 ? `+${formatNum(apiShop.last_delta_sales)}` : ''
      )
    );
    stats.appendChild(createStatBox(copy.activeListings, String(activeCountVal)));
    stats.appendChild(
      createStatBox(copy.reviewsRating, String(reviewsVal), ratingVal)
    );
    stats.appendChild(
      createStatBox(
        copy.salesPublic,
        isDomMatch && dom.isSalesPublic ? copy.publicYes : copy.publicNo
      )
    );
    card.appendChild(stats);

    const feedback = el('p', 'psp-hint', '');
    const row = el('div', 'psp-row-gap');

    const analyzeSalesBtn = el(
      'button',
      'psp-btn psp-btn--primary',
      salesState.running
        ? `${copy.scanningSold} (${salesState.page}/${salesState.maxPage})...`
        : copy.scanSold
    );
    analyzeSalesBtn.disabled = Boolean(salesState.running) || !(isDomMatch && dom.salesUrl);
    analyzeSalesBtn.addEventListener('click', () => {
      analyzeSalesBtn.disabled = true;
      feedback.textContent = copy.scanningMsg;
      chrome.runtime.sendMessage(
        {
          type: 'START_SALES_ANALYSIS',
          salesUrl: dom.salesUrl,
          shopName: activeId,
          shopId: apiShop?.shop_id || null,
        },
        (res) => {
          analyzeSalesBtn.disabled = false;
          feedback.textContent = res?.ok
            ? `${res.results?.length || 0} ${copy.soldDone}`
            : copy.syncError;
          loadConfigAndToken().then(render);
        }
      );
    });

    const syncShopBtn = el('button', 'psp-btn psp-btn--secondary', copy.saveShop);
    syncShopBtn.addEventListener('click', () => {
      syncShopBtn.disabled = true;
      chrome.runtime.sendMessage(
        {
          type: 'SYNC_SCRAPE_DATA',
          payload: {
            type: 'shop_scrape',
            shopName: activeId,
            shopId: apiShop?.shop_id || null,
            shopTitle: subTitle || activeId,
            url: apiShop?.url || `https://www.etsy.com/shop/${encodeURIComponent(activeId)}`,
            iconUrl: apiShop?.icon_url || null,
            totalSales: totalSalesVal,
            activeListings: Number(apiShop?.listing_active_count || 0),
            reviewCount:
              apiShop?.review_count ?? (isDomMatch && dom.reviewCountDom ? dom.reviewCountDom : 0),
            reviewAverage: apiShop?.review_average ?? null,
            createdTimestamp: apiShop?.created_timestamp || null,
            isSalesPublic: Boolean(isDomMatch && dom.isSalesPublic),
            salesUrl: isDomMatch ? dom.salesUrl : null,
          },
        },
        (res) => {
          syncShopBtn.disabled = false;
          feedback.textContent = res?.ok ? copy.savedShop : copy.syncError;
        }
      );
    });

    row.append(analyzeSalesBtn, syncShopBtn);
    card.append(row, feedback);
    mainEl.appendChild(card);

    // Combine /sold scan hits and live top listings
    const soldCounts = new Map();
    if (
      Array.isArray(salesState.results) &&
      (salesState.shopName || '').toLowerCase() === String(activeId).toLowerCase()
    ) {
      for (const s of salesState.results) {
        soldCounts.set(String(s.listingId), Number(s.salesCount || 0));
      }
    }

    const topApiListings = Array.isArray(apiShop?.top_listings) ? apiShop.top_listings : [];
    if (topApiListings.length > 0 || soldCounts.size > 0) {
      const topCard = el('div', 'psp-card');
      topCard.appendChild(el('div', 'psp-card-title', copy.topProductsTitle));
      const list = el('div', 'psp-list');

      const itemsToShow =
        topApiListings.length > 0
          ? topApiListings.slice(0, 12)
          : (salesState.results || []).slice(0, 12).map((s) => ({
              listing_id: s.listingId,
              title: `#${s.listingId}`,
              price: 0,
              views: 0,
              num_favorers: 0,
            }));

      for (const item of itemsToShow) {
        const lid = String(item.listing_id);
        const rowItem = el('div', 'psp-list-item');
        const left = el('div', 'psp-list-left');
        if (item.image_url && safeHref(item.image_url) !== '#') {
          const tImg = el('img', 'psp-list-thumb');
          tImg.src = safeHref(item.image_url);
          left.appendChild(tImg);
        }
        const meta = el('div');
        meta.style.minWidth = '0';
        const titleLink = el('a', 'psp-truncate psp-link', item.title || `#${lid}`);
        titleLink.style.display = 'block';
        titleLink.href = safeHref(`https://www.etsy.com/listing/${encodeURIComponent(lid)}`);
        titleLink.target = '_blank';
        titleLink.rel = 'noreferrer';
        meta.appendChild(titleLink);

        const soldHit = soldCounts.get(lid);
        const statsLine = [
          item.price > 0 ? `$${Number(item.price).toFixed(2)}` : null,
          item.views > 0 ? `${formatNum(item.views)} views` : null,
          item.num_favorers > 0 ? `${formatNum(item.num_favorers)} fav` : null,
          soldHit ? `${soldHit}x sold` : null,
        ]
          .filter(Boolean)
          .join(' • ');
        if (statsLine) meta.appendChild(el('div', 'psp-hint', statsLine));
        left.appendChild(meta);

        const cloneBtn = el('a', 'psp-btn psp-btn--ghost psp-btn--xs', copy.cloneAi);
        cloneBtn.href = safeHref(
          `${apiBase}${localePathPrefix()}/etsy?view=ai-clone&clone_listing_id=${encodeURIComponent(lid)}`
        );
        cloneBtn.target = '_blank';
        cloneBtn.rel = 'noreferrer';

        rowItem.append(left, cloneBtn);
        list.appendChild(rowItem);
      }

      topCard.appendChild(list);
      mainEl.appendChild(topCard);
    }
  }

  async function renderSearchMode() {
    const copy = t();
    const dom = cachedState.scrapedSearchData || {};
    const keyword = dom.keyword || activeId || '';
    const listings = Array.isArray(dom.listings) ? dom.listings : [];

    const cacheKey = `kw:${keyword.toLowerCase()}`;
    let apiKw = lastLookupCache.key === cacheKey ? lastLookupCache.data : null;

    if (!apiKw && hasToken && keyword) {
      const loadingCard = el('div', 'psp-card');
      loadingCard.appendChild(el('div', 'psp-card-title', copy.searchBadge));
      loadingCard.appendChild(el('p', 'psp-hint', copy.loadingMetrics));
      mainEl.appendChild(loadingCard);

      const res = await lookupAsync({ keyword });
      if (res?.ok && res.found && res.keyword) {
        apiKw = res.keyword;
        lastLookupCache = { key: cacheKey, data: apiKw };
      }
      loadingCard.remove();
    }

    const card = el('div', 'psp-card');
    const head = el('div', 'psp-card-head');
    head.appendChild(el('div', 'psp-card-title', copy.searchBadge));
    if (apiKw?.opportunity) {
      head.appendChild(
        el(
          'span',
          `psp-badge ${apiKw.opportunity.score >= 65 ? 'psp-badge--ok' : 'psp-badge--warn'}`,
          `${copy.oppScore}: ${apiKw.opportunity.score}/100`
        )
      );
    }
    card.appendChild(head);
    card.appendChild(el('h2', 'psp-heading', keyword || 'Etsy Search'));
    card.appendChild(el('p', 'psp-sub', `${listings.length} ${copy.capturedCards}`));

    if (apiKw) {
      const grid = el('div', 'psp-grid-3');
      grid.appendChild(createStatBox(copy.competitors, formatNum(apiKw.etsy_total_count)));
      grid.appendChild(createStatBox(copy.avgPrice, `$${Number(apiKw.avg_price || 0).toFixed(2)}`));
      grid.appendChild(createStatBox(copy.digitalShare, `%${Math.round(apiKw.digital_ratio || 0)}`));
      card.appendChild(grid);

      const grid2 = el('div', 'psp-grid-2');
      grid2.appendChild(createStatBox(copy.avgViews, formatNum(apiKw.avg_views)));
      grid2.appendChild(createStatBox(copy.avgFavs, formatNum(apiKw.avg_favorers)));
      card.appendChild(grid2);
    }

    const feedback = el('p', 'psp-hint', '');
    const row = el('div', 'psp-row-gap');

    const saveBtn = el('button', 'psp-btn psp-btn--primary', copy.saveKeyword);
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
          feedback.textContent = res?.ok ? copy.savedKeyword : copy.syncError;
        }
      );
    });

    const studioBtn = el('a', 'psp-btn psp-btn--secondary', copy.studioNiche);
    studioBtn.href = safeHref(
      `${apiBase}${localePathPrefix()}/etsy?view=tools-studio&niche=${encodeURIComponent(keyword)}`
    );
    studioBtn.target = '_blank';
    studioBtn.rel = 'noreferrer';

    row.append(saveBtn, studioBtn);
    card.append(row, feedback);
    mainEl.appendChild(card);

    if (Array.isArray(apiKw?.related_tags) && apiKw.related_tags.length > 0) {
      const tagsCard = el('div', 'psp-card');
      const tHead = el('div', 'psp-card-head');
      tHead.appendChild(el('div', 'psp-card-title', copy.tagsTitle));
      const cpBtn = el('button', 'psp-btn psp-btn--ghost psp-btn--xs', copy.copyTags);
      cpBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(apiKw.related_tags.slice(0, 13).join(', '));
          cpBtn.textContent = copy.copiedTags;
          setTimeout(() => {
            cpBtn.textContent = copy.copyTags;
          }, 1800);
        } catch {
          // Ignore
        }
      });
      tHead.appendChild(cpBtn);
      tagsCard.appendChild(tHead);

      const chipWrap = el('div', 'psp-badges');
      for (const tg of apiKw.related_tags.slice(0, 13)) {
        const tagLink = el('a', 'psp-tag-chip', tg);
        tagLink.href = safeHref(`https://www.etsy.com/search?q=${encodeURIComponent(tg)}`);
        tagLink.target = '_blank';
        tagLink.rel = 'noreferrer';
        tagLink.title =
          lang === 'tr'
            ? `Etsy'de ara: ${tg}`
            : lang === 'id'
              ? `Cari di Etsy: ${tg}`
              : `Search on Etsy: ${tg}`;
        chipWrap.appendChild(tagLink);
      }
      tagsCard.appendChild(chipWrap);
      mainEl.appendChild(tagsCard);
    }
  }

  function renderDashboardMode() {
    const copy = t();
    const dom = cachedState.scrapedDashboardData || {};

    const card = el('div', 'psp-card');
    card.appendChild(el('div', 'psp-card-title', copy.adsBadge));
    card.appendChild(el('p', 'psp-sub', copy.adsSub));

    const shopInput = el('input', 'psp-input');
    shopInput.placeholder = 'MyShop';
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
      wrapField(copy.shopNameField, shopInput),
      wrapField(copy.spendField, spendInput),
      wrapField(copy.revField, revInput),
      wrapField(copy.clicksField, clicksInput),
      wrapField(copy.ordersField, ordersInput)
    );

    const feedback = el('p', 'psp-hint', '');
    const syncAdsBtn = el('button', 'psp-btn psp-btn--primary', copy.syncAdsBtn);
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
            ? `${copy.adsSynced} (ROAS: ${res.roas || 0}x).`
            : copy.syncError;
        }
      );
    });

    const dashLink = el('a', 'psp-btn psp-btn--secondary', copy.openMyShop);
    dashLink.href = safeHref(`${apiBase}${localePathPrefix()}/etsy?view=my-shop`);
    dashLink.target = '_blank';
    dashLink.rel = 'noreferrer';

    const row = el('div', 'psp-row-gap');
    row.append(syncAdsBtn, dashLink);

    card.append(formGrid, row, feedback);
    mainEl.appendChild(card);
  }

  chrome.storage.onChanged.addListener(async (_changes, area) => {
    if (area !== 'local') return;
    await loadConfigAndToken();
    await detectTab();
    render();
  });

  chrome.tabs.onActivated.addListener(async () => {
    lastLookupCache = { key: '', data: null };
    await detectTab();
    render();
  });

  chrome.tabs.onUpdated.addListener(async (_tabId, changeInfo) => {
    if (changeInfo.url || changeInfo.status === 'complete') {
      lastLookupCache = { key: '', data: null };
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
