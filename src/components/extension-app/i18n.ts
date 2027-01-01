import type { EtsyPageKind, ExtensionLocale } from './types';

export interface CockpitCopy {
  tabs: {
    assistant: string;
    myShop: string;
    discover: string;
    plan365: string;
  };
  pageKindLabel: Record<EtsyPageKind, string>;
  header: {
    syncTooltip: string;
    syncing: string;
    settings: string;
    passiveSync: string;
    passiveSyncHint: string;
    sessionCaptures: string;
    disconnect: string;
    openWebPanel: string;
  };
  auth: {
    title: string;
    subtitle: string;
    emailLabel: string;
    passwordLabel: string;
    loginBtn: string;
    loggingIn: string;
    oneClickBtn: string;
    oneClickHint: string;
    manualToggle: string;
    tokenPlaceholder: string;
    connectTokenBtn: string;
    errorInvalid: string;
  };
  messages: {
    title: string;
    buyerLabel: string;
    analyzeBtn: string;
    analyzing: string;
    translationTitle: string;
    orderContextTitle: string;
    suggestionsTitle: string;
    pasteBtn: string;
    pasted: string;
    copyBtn: string;
    copied: string;
    draftTitle: string;
    draftPlaceholder: string;
    toneWarm: string;
    tonePro: string;
    toneFirm: string;
    translateBtn: string;
    translating: string;
    backTranslation: string;
    policyTip: string;
    safetyNotice: string;
    emptyNotice: string;
    pasteManualFallback: string;
    intents: Record<string, string>;
  };
  filler: {
    title: string;
    sub: string;
    savedDraftsTab: string;
    quickAiTab: string;
    searchPlaceholder: string;
    refreshBtn: string;
    noDrafts: string;
    checklistTitle: string;
    fillBtn: string;
    filling: string;
    safetyNotice: string;
    studioLink: string;
    mockupLink: string;
    aiPromptPlaceholder: string;
    aiGenerateBtn: string;
    aiGenerating: string;
    reportTitle: string;
    fields: {
      title: string;
      description: string;
      tags: string;
      price: string;
      quantity: string;
      images: string;
    };
  };
  research: {
    listingTitle: string;
    shopTitle: string;
    searchTitle: string;
    views: string;
    favorites: string;
    favRate: string;
    seoScore: string;
    estMonthly: string;
    price: string;
    tagsTitle: string;
    profitCalcTitle: string;
    costLabel: string;
    shipLabel: string;
    netProfit: string;
    margin: string;
    saveListing: string;
    saveShop: string;
    saveKeyword: string;
    saved: string;
    scanSoldBtn: string;
    scanningSold: string;
    topSoldTitle: string;
    openInStudio: string;
    opportunityScore: string;
    avgPrice: string;
    sampleCount: string;
    clickTagHint: string;
  };
  syncCard: {
    title: string;
    sub: string;
    startBtn: string;
    running: string;
    cooldownTitle: string;
    passiveTitle: string;
    adsTitle: string;
    syncAdsBtn: string;
    idleTitle: string;
    idleSub: string;
    goSeller: string;
    goMessages: string;
    goListing: string;
  };
  myShop: {
    title: string;
    notConnected: string;
    notConnectedSub: string;
    sales: string;
    activeListings: string;
    rating: string;
    revenue: string;
    recentOrders: string;
    noOrders: string;
    snapshotsTitle: string;
    podTitle: string;
    noPod: string;
    syncNow: string;
    openFull: string;
    sourceExtension: string;
    sourceOauth: string;
  };
  discover: {
    favs: string;
    radar: string;
    aiStudio: string;
    quickSearch: string;
    favKeywords: string;
    favListings: string;
    favShops: string;
    noFavs: string;
    openCached: string;
    radarEmpty: string;
    searchPlaceholder: string;
    searchBtn: string;
    aiPromptPlaceholder: string;
    aiRunBtn: string;
    studioBridgesTitle: string;
    designStudio: string;
    mockupStudio: string;
    modes: Record<'keyword' | 'listing' | 'shop' | 'idea' | 'clone' | 'report', string>;
  };
  plan365: {
    title: string;
    streak: string;
    completed: string;
    dayLabel: string;
    markDone: string;
    markedDone: string;
    checklistTitle: string;
    notesTitle: string;
    notesPlaceholder: string;
    saveNote: string;
    savedNote: string;
    recommendedDay: string;
  };
}

export const COCKPIT_COPY: Record<ExtensionLocale, CockpitCopy> = {
  tr: {
    tabs: {
      assistant: 'Asistan',
      myShop: 'Mağazam',
      discover: 'Keşfet & AI',
      plan365: '365 Gün',
    },
    pageKindLabel: {
      messages: 'Etsy Mesajlar',
      listing_editor: 'Ürün Editörü',
      listing: 'İlan Analizi',
      shop: 'Rakip Mağaza',
      search: 'Arama Radarı',
      seller_orders: 'Siparişler',
      seller_ads: 'Etsy Ads',
      seller_dashboard: 'Satıcı Paneli',
      idle: 'Etsy Bekleniyor',
    },
    header: {
      syncTooltip: 'Mağazayı güvenli modda senkron et',
      syncing: 'Senkron ediliyor...',
      settings: 'Ayarlar',
      passiveSync: 'Pasif Senkronizasyon',
      passiveSyncHint: 'Etsy satıcı panelinde gezerken verileri otomatik yakalar',
      sessionCaptures: 'Bu oturumda yakalanan',
      disconnect: 'Bağlantıyı Kes',
      openWebPanel: 'Tam Web Panelini Aç',
    },
    auth: {
      title: 'PodsyPro Satıcı Kokpiti',
      subtitle: 'Etsy yan panelinde mesaj çevirisi, akıllı ilan doldurma ve mağaza analizini başlatmak için giriş yapın.',
      emailLabel: 'E-posta',
      passwordLabel: 'Şifre',
      loginBtn: 'Giriş Yap ve Bağla',
      loggingIn: 'Bağlanıyor...',
      oneClickBtn: 'Aktif Web Oturumuyla Tek Tıkla Bağlan',
      oneClickHint: 'podsy.pro üzerinde açıksanız şifre girmeden bağlanabilirsiniz.',
      manualToggle: 'Bağlantı anahtarı ile manuel bağlan',
      tokenPlaceholder: 'psp_ext_...',
      connectTokenBtn: 'Anahtarı Kaydet',
      errorInvalid: 'Giriş başarısız. Bilgilerinizi kontrol edin.',
    },
    messages: {
      title: 'AI Mesaj Çeviri & Yanıt Asistanı',
      buyerLabel: 'Alıcı',
      analyzeBtn: 'Mesajı Çevir ve 3 Yanıt Öner',
      analyzing: 'Analiz ediliyor...',
      translationTitle: 'Türkçe Çeviri',
      orderContextTitle: 'Sipariş & Bağlam İçgörüsü',
      suggestionsTitle: 'Önerilen İngilizce Yanıtlar',
      pasteBtn: 'Kutuya Yapıştır',
      pasted: 'Yapıştırıldı',
      copyBtn: 'Kopyala',
      copied: 'Kopyalandı',
      draftTitle: 'Türkçe Yaz → Doğal Etsy İngilizcesine Çevir',
      draftPlaceholder: 'Örn: Merhaba, siparişiniz baskıda, yarın kargoya verip takip numarasını paylaşacağım...',
      toneWarm: 'Samimi',
      tonePro: 'Profesyonel',
      toneFirm: 'Kibar & Net',
      translateBtn: 'İngilizceye Çevir',
      translating: 'Çevriliyor...',
      backTranslation: 'Geri Çeviri Kontrolü',
      policyTip: 'Etsy Politika İpucu',
      safetyNotice: 'Güvenlik: Yanıt yalnızca metin kutusuna yapıştırılır, "Send" tuşuna asla otomatik basılmaz.',
      emptyNotice: 'Etsy Mesajlar sayfasında bir alıcı sohbeti açın veya aşağıya metni yapıştırın.',
      pasteManualFallback: 'Yanıt kutusu bulunamadı, metin panoya kopyalandı.',
      intents: {
        shipping_delay: 'Kargo Gecikmesi',
        customization: 'Kişiselleştirme',
        refund_or_cancel: 'İade / İptal',
        digital_download_help: 'Dijital İndirme',
        sizing_or_product_question: 'Ürün / Beden Sorusu',
        bulk_or_discount: 'Toplu Alım / İndirim',
        damaged_or_wrong_item: 'Hasarlı / Yanlış Ürün',
        positive_feedback: 'Olumlu Geri Bildirim',
        general_question: 'Genel Soru',
      },
    },
    filler: {
      title: 'Akıllı Listing Form Doldurucu',
      sub: 'PodsyPro taslağınızı veya AI SEO çıktısını Etsy formuna tek tıkla aktarın.',
      savedDraftsTab: 'Kayıtlı Taslaklarım',
      quickAiTab: 'Hızlı AI SEO',
      searchPlaceholder: 'Taslak ara...',
      refreshBtn: 'Yenile',
      noDrafts: 'Henüz kayıtlı taslağınız yok. Tasarım Stüdyosu veya Hızlı AI SEO ile oluşturabilirsiniz.',
      checklistTitle: 'Etsy SEO Uyum Kontrolü',
      fillBtn: 'Etsy Formunu Doldur',
      filling: 'Form dolduruluyor...',
      safetyNotice: 'Güvenlik: PodsyPro formu doldurur, "Publish / Save" tuşuna asla otomatik basmaz.',
      studioLink: 'Tasarım Stüdyosu',
      mockupLink: 'Mockup Stüdyosu',
      aiPromptPlaceholder: 'Ürün nişini yazın (örn: minimalist botanical line art printable)...',
      aiGenerateBtn: 'SEO Taslağı Üret',
      aiGenerating: 'Üretiliyor...',
      reportTitle: 'Doldurma Raporu',
      fields: {
        title: 'Başlık',
        description: 'Açıklama',
        tags: '13 Etiket',
        price: 'Fiyat',
        quantity: 'Stok',
        images: 'Görseller',
      },
    },
    research: {
      listingTitle: 'Canlı İlan İstihbaratı',
      shopTitle: 'Rakip Mağaza Analizi',
      searchTitle: 'Etsy Arama Radarı',
      views: 'Görüntülenme',
      favorites: 'Favori',
      favRate: 'Favori %',
      seoScore: 'SEO Puanı',
      estMonthly: 'Tah. Aylık',
      price: 'Fiyat',
      tagsTitle: 'Etiketler (Tıklanabilir)',
      profitCalcTitle: 'Hızlı Net Kâr Hesaplayıcı',
      costLabel: 'Üretim ($)',
      shipLabel: 'Kargo ($)',
      netProfit: 'Net Kâr',
      margin: 'Marj',
      saveListing: 'PodsyPro’ya Kaydet',
      saveShop: 'Mağazayı Kaydet',
      saveKeyword: 'Kelimeyi Kaydet & Takip Et',
      saved: 'Kaydedildi',
      scanSoldBtn: '/sold En Çok Satanları Tara',
      scanningSold: 'Taranıyor...',
      topSoldTitle: 'En Çok Satan İlanlar',
      openInStudio: 'AI ile Klonla',
      opportunityScore: 'Fırsat Skoru',
      avgPrice: 'Ort. Fiyat',
      sampleCount: 'İncelenen İlan',
      clickTagHint: 'Aramak veya kaydetmek için etikete tıklayın',
    },
    syncCard: {
      title: 'Mağaza Veri Senkronizasyonu',
      sub: 'Sipariş, ilan, istatistik, finans ve yorumlarınız kendi tarayıcı oturumunuz üzerinden güvenle PodsyPro’ya aktarılır.',
      startBtn: 'Mağazayı Senkron Et',
      running: 'Güvenli sırada senkron ediliyor...',
      cooldownTitle: 'Koruma Modu Aktif',
      passiveTitle: 'Pasif Yakalama Durumu',
      adsTitle: 'Etsy Ads Verisi Algılandı',
      syncAdsBtn: 'Ads Verisini Kaydet',
      idleTitle: 'Etsy’de Hazır Bekliyor',
      idleSub: 'Bir Etsy ilanı, mağaza, arama, mesaj sohbeti, ürün editörü veya Satıcı Paneli açtığınızda kokpit otomatik uyum sağlar.',
      goSeller: 'Satıcı Paneli',
      goMessages: 'Mesajlar',
      goListing: 'Yeni İlan',
    },
    myShop: {
      title: 'Mağaza Özeti',
      notConnected: 'Henüz senkronize mağaza yok',
      notConnectedSub: 'Etsy Satıcı Panelinizi açıp üstteki "Senkron Et" butonuna basın; siparişleriniz ve metrikleriniz anında buraya akar.',
      sales: 'Toplam Satış',
      activeListings: 'Aktif İlan',
      rating: 'Puan',
      revenue: 'Senkron Ciro',
      recentOrders: 'Son Siparişler',
      noOrders: 'Henüz senkronize sipariş bulunmuyor.',
      snapshotsTitle: 'Son Günlük Kayıtlar',
      podTitle: 'POD Sağlayıcıları',
      noPod: 'Henüz bağlı POD sağlayıcı yok.',
      syncNow: 'Şimdi Senkron Et',
      openFull: 'Tam Paneli Aç',
      sourceExtension: 'Uzantı Senkron',
      sourceOauth: 'API Bağlı',
    },
    discover: {
      favs: 'Favorilerim',
      radar: 'Kazanan Radarı',
      aiStudio: 'AI Studio',
      quickSearch: 'Hızlı Arama',
      favKeywords: 'Kelimeler',
      favListings: 'İlanlar',
      favShops: 'Mağazalar',
      noFavs: 'Henüz kayıtlı favoriniz yok.',
      openCached: 'Önbellekten Aç',
      radarEmpty: 'Radar verisi henüz hazırlanıyor.',
      searchPlaceholder: 'Anahtar kelime, ilan ID veya mağaza adı...',
      searchBtn: 'Ara',
      aiPromptPlaceholder: 'Niş, ürün fikri veya ilan başlığı yazın...',
      aiRunBtn: 'AI Analiz Çalıştır',
      studioBridgesTitle: 'Geniş Ekran Stüdyoları',
      designStudio: '28+ Tasarım Stüdyosu',
      mockupStudio: 'AI Mockup Composer',
      modes: {
        keyword: 'Kelime',
        listing: 'Listing SEO',
        shop: 'Mağaza',
        idea: 'Ürün Fikri',
        clone: 'Klonlama',
        report: 'Rapor',
      },
    },
    plan365: {
      title: '365 Gün Satıcı Asistanı',
      streak: 'Seri',
      completed: 'Tamamlanan',
      dayLabel: 'Gün',
      markDone: 'Günü Tamamla',
      markedDone: 'Tamamlandı',
      checklistTitle: 'Bugünün Görevleri',
      notesTitle: 'Gün Notum',
      notesPlaceholder: 'Bugünkü mağaza notlarınızı yazın...',
      saveNote: 'Notu Kaydet',
      savedNote: 'Kaydedildi',
      recommendedDay: 'Önerilen Gün',
    },
  },
  en: {
    tabs: {
      assistant: 'Assistant',
      myShop: 'My Shop',
      discover: 'Discover & AI',
      plan365: '365-Day',
    },
    pageKindLabel: {
      messages: 'Etsy Messages',
      listing_editor: 'Listing Editor',
      listing: 'Listing Intel',
      shop: 'Competitor Shop',
      search: 'Search Radar',
      seller_orders: 'Seller Orders',
      seller_ads: 'Etsy Ads',
      seller_dashboard: 'Seller Hub',
      idle: 'Waiting for Etsy',
    },
    header: {
      syncTooltip: 'Sync shop safely via browser session',
      syncing: 'Syncing...',
      settings: 'Settings',
      passiveSync: 'Passive Sync',
      passiveSyncHint: 'Automatically captures seller data while browsing Shop Manager',
      sessionCaptures: 'Captured this session',
      disconnect: 'Disconnect',
      openWebPanel: 'Open Full Web Panel',
    },
    auth: {
      title: 'PodsyPro Seller Cockpit',
      subtitle: 'Sign in to unlock AI message translation, smart listing auto-fill, and live shop sync inside your Etsy Side Panel.',
      emailLabel: 'Email',
      passwordLabel: 'Password',
      loginBtn: 'Sign In & Connect',
      loggingIn: 'Connecting...',
      oneClickBtn: '1-Click Connect via Active Web Session',
      oneClickHint: 'Already signed into podsy.pro? Connect instantly without typing credentials.',
      manualToggle: 'Connect manually with access key',
      tokenPlaceholder: 'psp_ext_...',
      connectTokenBtn: 'Save Key',
      errorInvalid: 'Sign in failed. Please check your credentials.',
    },
    messages: {
      title: 'AI Message Translation & Reply Assistant',
      buyerLabel: 'Buyer',
      analyzeBtn: 'Translate & Suggest 3 Replies',
      analyzing: 'Analyzing...',
      translationTitle: 'Message Summary',
      orderContextTitle: 'Order & Context Insight',
      suggestionsTitle: 'Suggested Replies',
      pasteBtn: 'Paste in Box',
      pasted: 'Pasted',
      copyBtn: 'Copy',
      copied: 'Copied',
      draftTitle: 'Write Draft → Natural Etsy English',
      draftPlaceholder: 'e.g. Hi, your order is in production and will ship tomorrow with tracking...',
      toneWarm: 'Warm',
      tonePro: 'Professional',
      toneFirm: 'Polite & Firm',
      translateBtn: 'Polish to Etsy English',
      translating: 'Translating...',
      backTranslation: 'Meaning Check',
      policyTip: 'Etsy Policy Tip',
      safetyNotice: 'Safety: Replies are only pasted into the reply box. PodsyPro NEVER clicks Send.',
      emptyNotice: 'Open a buyer thread in Etsy Messages or paste the buyer message below.',
      pasteManualFallback: 'Reply box not found — copied reply to clipboard instead.',
      intents: {
        shipping_delay: 'Shipping Delay',
        customization: 'Customization',
        refund_or_cancel: 'Refund / Cancel',
        digital_download_help: 'Digital Download',
        sizing_or_product_question: 'Product / Sizing',
        bulk_or_discount: 'Bulk / Discount',
        damaged_or_wrong_item: 'Damaged / Wrong Item',
        positive_feedback: 'Positive Feedback',
        general_question: 'General Question',
      },
    },
    filler: {
      title: 'Smart Listing Form Filler',
      sub: 'Fill Etsy Add/Edit Listing fields in one click from your PodsyPro drafts or AI SEO output.',
      savedDraftsTab: 'My Saved Drafts',
      quickAiTab: 'Quick AI SEO',
      searchPlaceholder: 'Search drafts...',
      refreshBtn: 'Refresh',
      noDrafts: 'No saved drafts yet. Create one in Design Studio or Quick AI SEO.',
      checklistTitle: 'Etsy SEO Readiness Check',
      fillBtn: 'Fill Etsy Form',
      filling: 'Filling form...',
      safetyNotice: 'Safety: PodsyPro fills form fields only and NEVER clicks Publish or Save.',
      studioLink: 'Design Studio',
      mockupLink: 'Mockup Studio',
      aiPromptPlaceholder: 'Enter product niche (e.g. minimalist botanical line art printable)...',
      aiGenerateBtn: 'Generate SEO Draft',
      aiGenerating: 'Generating...',
      reportTitle: 'Form Fill Report',
      fields: {
        title: 'Title',
        description: 'Description',
        tags: '13 Tags',
        price: 'Price',
        quantity: 'Quantity',
        images: 'Images',
      },
    },
    research: {
      listingTitle: 'Live Listing Intelligence',
      shopTitle: 'Competitor Shop Intel',
      searchTitle: 'Etsy Search Radar',
      views: 'Views',
      favorites: 'Favorites',
      favRate: 'Fav Rate',
      seoScore: 'SEO Score',
      estMonthly: 'Est. Monthly',
      price: 'Price',
      tagsTitle: 'SEO Tags (Clickable)',
      profitCalcTitle: 'Quick Net Profit Calculator',
      costLabel: 'Cost ($)',
      shipLabel: 'Ship ($)',
      netProfit: 'Net Profit',
      margin: 'Margin',
      saveListing: 'Save to PodsyPro',
      saveShop: 'Save Shop',
      saveKeyword: 'Save & Track Keyword',
      saved: 'Saved',
      scanSoldBtn: 'Scan /sold Best Sellers',
      scanningSold: 'Scanning...',
      topSoldTitle: 'Top Selling Listings',
      openInStudio: 'AI Clone',
      opportunityScore: 'Opportunity',
      avgPrice: 'Avg Price',
      sampleCount: 'Sampled',
      clickTagHint: 'Click any tag to search or save',
    },
    syncCard: {
      title: 'Shop Data Sync',
      sub: 'Sync orders, listings, traffic stats, finances, and reviews securely through your active browser session.',
      startBtn: 'Sync Shop Now',
      running: 'Syncing in safe single-thread queue...',
      cooldownTitle: 'Protection Cooldown Active',
      passiveTitle: 'Passive Capture Status',
      adsTitle: 'Etsy Ads Data Detected',
      syncAdsBtn: 'Save Ads Metrics',
      idleTitle: 'Ready on Etsy',
      idleSub: 'Open any Etsy listing, shop, search page, Messages thread, Listing Editor, or Shop Manager to activate context tools.',
      goSeller: 'Shop Manager',
      goMessages: 'Messages',
      goListing: 'Add Listing',
    },
    myShop: {
      title: 'Shop Overview',
      notConnected: 'No synced shop yet',
      notConnectedSub: 'Open Etsy Shop Manager and click "Sync" above to populate your orders, revenue, and daily snapshots.',
      sales: 'Total Sales',
      activeListings: 'Active Listings',
      rating: 'Rating',
      revenue: 'Synced Revenue',
      recentOrders: 'Recent Orders',
      noOrders: 'No synced orders yet.',
      snapshotsTitle: 'Recent Daily Snapshots',
      podTitle: 'POD Providers',
      noPod: 'No POD providers connected yet.',
      syncNow: 'Sync Now',
      openFull: 'Open Full Panel',
      sourceExtension: 'Extension Sync',
      sourceOauth: 'API Connected',
    },
    discover: {
      favs: 'Favorites',
      radar: 'Winner Radar',
      aiStudio: 'AI Studio',
      quickSearch: 'Quick Search',
      favKeywords: 'Keywords',
      favListings: 'Listings',
      favShops: 'Shops',
      noFavs: 'No saved favorites yet.',
      openCached: 'Open Cached',
      radarEmpty: 'Radar insights are warming up.',
      searchPlaceholder: 'Keyword, listing ID, or shop name...',
      searchBtn: 'Search',
      aiPromptPlaceholder: 'Enter niche, product idea, or listing title...',
      aiRunBtn: 'Run AI Analysis',
      studioBridgesTitle: 'Wide-Screen Studios',
      designStudio: '28+ Design Studios',
      mockupStudio: 'AI Mockup Composer',
      modes: {
        keyword: 'Keyword',
        listing: 'Listing SEO',
        shop: 'Shop',
        idea: 'Ideas',
        clone: 'Clone',
        report: 'Report',
      },
    },
    plan365: {
      title: '365-Day Seller Assistant',
      streak: 'Streak',
      completed: 'Completed',
      dayLabel: 'Day',
      markDone: 'Complete Day',
      markedDone: 'Completed',
      checklistTitle: "Today's Checklist",
      notesTitle: 'Day Note',
      notesPlaceholder: 'Jot down notes for today...',
      saveNote: 'Save Note',
      savedNote: 'Saved',
      recommendedDay: 'Recommended',
    },
  },
  id: {
    tabs: {
      assistant: 'Asisten',
      myShop: 'Tokoku',
      discover: 'Jelajah & AI',
      plan365: '365 Hari',
    },
    pageKindLabel: {
      messages: 'Pesan Etsy',
      listing_editor: 'Editor Produk',
      listing: 'Analisa Produk',
      shop: 'Toko Kompetitor',
      search: 'Radar Pencarian',
      seller_orders: 'Pesanan',
      seller_ads: 'Etsy Ads',
      seller_dashboard: 'Dasbor Penjual',
      idle: 'Menunggu Etsy',
    },
    header: {
      syncTooltip: 'Sinkronisasi toko dengan aman',
      syncing: 'Menyinkronkan...',
      settings: 'Pengaturan',
      passiveSync: 'Sinkronisasi Pasif',
      passiveSyncHint: 'Otomatis menangkap data saat Anda membuka Shop Manager Etsy',
      sessionCaptures: 'Tertangkap sesi ini',
      disconnect: 'Putuskan Koneksi',
      openWebPanel: 'Buka Panel Web Penuh',
    },
    auth: {
      title: 'Kokpit Penjual PodsyPro',
      subtitle: 'Masuk untuk mengaktifkan terjemahan pesan AI, pengisi form produk otomatis, dan sinkronisasi toko di Side Panel Etsy.',
      emailLabel: 'Email',
      passwordLabel: 'Kata Sandi',
      loginBtn: 'Masuk & Hubungkan',
      loggingIn: 'Menghubungkan...',
      oneClickBtn: 'Hubungkan 1-Klik via Sesi Web Aktif',
      oneClickHint: 'Sudah masuk di podsy.pro? Hubungkan langsung tanpa kata sandi.',
      manualToggle: 'Hubungkan manual dengan kunci akses',
      tokenPlaceholder: 'psp_ext_...',
      connectTokenBtn: 'Simpan Kunci',
      errorInvalid: 'Gagal masuk. Periksa kembali email dan kata sandi Anda.',
    },
    messages: {
      title: 'Asisten Terjemahan & Balasan Pesan AI',
      buyerLabel: 'Pembeli',
      analyzeBtn: 'Terjemahkan & Sarankan 3 Balasan',
      analyzing: 'Menganalisa...',
      translationTitle: 'Terjemahan Bahasa Indonesia',
      orderContextTitle: 'Wawasan Pesanan & Konteks',
      suggestionsTitle: 'Saran Balasan Bahasa Inggris',
      pasteBtn: 'Tempel ke Kotak',
      pasted: 'Tertempel',
      copyBtn: 'Salin',
      copied: 'Disalin',
      draftTitle: 'Tulis Bahasa Indonesia → Inggris Etsy Natural',
      draftPlaceholder: 'Cth: Halo, pesanan Anda sedang dicetak dan akan dikirim besok dengan nomor resi...',
      toneWarm: 'Ramah',
      tonePro: 'Profesional',
      toneFirm: 'Sopan & Tegas',
      translateBtn: 'Terjemahkan ke Inggris',
      translating: 'Menerjemahkan...',
      backTranslation: 'Cek Terjemahan Balik',
      policyTip: 'Tips Kebijakan Etsy',
      safetyNotice: 'Keamanan: Balasan hanya ditempel ke kotak teks, tidak pernah menekan tombol Send otomatis.',
      emptyNotice: 'Buka percakapan pembeli di Pesan Etsy atau tempel pesan pembeli di bawah.',
      pasteManualFallback: 'Kotak balasan tidak ditemukan — teks disalin ke clipboard.',
      intents: {
        shipping_delay: 'Keterlambatan Kirim',
        customization: 'Kustomisasi',
        refund_or_cancel: 'Refund / Batal',
        digital_download_help: 'Unduhan Digital',
        sizing_or_product_question: 'Pertanyaan Produk',
        bulk_or_discount: 'Grosir / Diskon',
        damaged_or_wrong_item: 'Barang Rusak / Salah',
        positive_feedback: 'Ulasan Positif',
        general_question: 'Pertanyaan Umum',
      },
    },
    filler: {
      title: 'Pengisi Form Listing Pintar',
      sub: 'Isi form Tambah/Edit Listing Etsy dalam satu klik dari draf PodsyPro atau AI SEO.',
      savedDraftsTab: 'Draf Tersimpan',
      quickAiTab: 'AI SEO Cepat',
      searchPlaceholder: 'Cari draf...',
      refreshBtn: 'Segarkan',
      noDrafts: 'Belum ada draf tersimpan. Buat di Studio Desain atau AI SEO Cepat.',
      checklistTitle: 'Cek Kesiapan SEO Etsy',
      fillBtn: 'Isi Form Etsy',
      filling: 'Mengisi form...',
      safetyNotice: 'Keamanan: PodsyPro hanya mengisi kolom form dan TIDAK PERNAH menekan Publish/Save.',
      studioLink: 'Studio Desain',
      mockupLink: 'Studio Mockup',
      aiPromptPlaceholder: 'Tulis niche produk (cth: minimalist botanical line art printable)...',
      aiGenerateBtn: 'Buat Draf SEO',
      aiGenerating: 'Membuat...',
      reportTitle: 'Laporan Pengisian Form',
      fields: {
        title: 'Judul',
        description: 'Deskripsi',
        tags: '13 Tag',
        price: 'Harga',
        quantity: 'Stok',
        images: 'Gambar',
      },
    },
    research: {
      listingTitle: 'Intelijen Produk Langsung',
      shopTitle: 'Analisa Toko Kompetitor',
      searchTitle: 'Radar Pencarian Etsy',
      views: 'Tayangan',
      favorites: 'Favorit',
      favRate: 'Rasio Fav',
      seoScore: 'Skor SEO',
      estMonthly: 'Est. Bulanan',
      price: 'Harga',
      tagsTitle: 'Tag SEO (Dapat Diklik)',
      profitCalcTitle: 'Kalkulator Profit Bersih',
      costLabel: 'Modal ($)',
      shipLabel: 'Ongkir ($)',
      netProfit: 'Profit Bersih',
      margin: 'Margin',
      saveListing: 'Simpan ke PodsyPro',
      saveShop: 'Simpan Toko',
      saveKeyword: 'Simpan & Pantau Kata Kunci',
      saved: 'Tersimpan',
      scanSoldBtn: 'Pindai Terlaris /sold',
      scanningSold: 'Memindai...',
      topSoldTitle: 'Produk Terlaris',
      openInStudio: 'Klon AI',
      opportunityScore: 'Skor Peluang',
      avgPrice: 'Rata-rata Harga',
      sampleCount: 'Sampel',
      clickTagHint: 'Klik tag untuk mencari atau menyimpan',
    },
    syncCard: {
      title: 'Sinkronisasi Data Toko',
      sub: 'Sinkronkan pesanan, produk, statistik, keuangan, dan ulasan melalui sesi browser Anda dengan aman.',
      startBtn: 'Sinkronkan Toko',
      running: 'Menyinkronkan dalam antrean aman...',
      cooldownTitle: 'Mode Perlindungan Aktif',
      passiveTitle: 'Status Tangkapan Pasif',
      adsTitle: 'Data Etsy Ads Terdeteksi',
      syncAdsBtn: 'Simpan Metrik Ads',
      idleTitle: 'Siap di Etsy',
      idleSub: 'Buka produk, toko, pencarian, Pesan, Editor Listing, atau Shop Manager Etsy untuk mengaktifkan alat kontekstual.',
      goSeller: 'Shop Manager',
      goMessages: 'Pesan',
      goListing: 'Tambah Produk',
    },
    myShop: {
      title: 'Ringkasan Toko',
      notConnected: 'Belum ada toko tersinkron',
      notConnectedSub: 'Buka Shop Manager Etsy dan klik "Sinkronkan" di atas untuk mengisi pesanan dan omzet Anda.',
      sales: 'Total Penjualan',
      activeListings: 'Produk Aktif',
      rating: 'Rating',
      revenue: 'Omzet Sinkron',
      recentOrders: 'Pesanan Terbaru',
      noOrders: 'Belum ada pesanan tersinkron.',
      snapshotsTitle: 'Rekam Harian Terbaru',
      podTitle: 'Penyedia POD',
      noPod: 'Belum ada penyedia POD terhubung.',
      syncNow: 'Sinkronkan Sekarang',
      openFull: 'Buka Panel Penuh',
      sourceExtension: 'Sinkron Ekstensi',
      sourceOauth: 'API Terhubung',
    },
    discover: {
      favs: 'Favoritku',
      radar: 'Radar Pemenang',
      aiStudio: 'AI Studio',
      quickSearch: 'Cari Cepat',
      favKeywords: 'Kata Kunci',
      favListings: 'Produk',
      favShops: 'Toko',
      noFavs: 'Belum ada favorit tersimpan.',
      openCached: 'Buka Cache',
      radarEmpty: 'Data radar sedang disiapkan.',
      searchPlaceholder: 'Kata kunci, ID produk, atau nama toko...',
      searchBtn: 'Cari',
      aiPromptPlaceholder: 'Tulis niche, ide produk, atau judul listing...',
      aiRunBtn: 'Jalankan Analisa AI',
      studioBridgesTitle: 'Studio Layar Lebar',
      designStudio: '28+ Studio Desain',
      mockupStudio: 'AI Mockup Composer',
      modes: {
        keyword: 'Kata Kunci',
        listing: 'Listing SEO',
        shop: 'Toko',
        idea: 'Ide Produk',
        clone: 'Klon',
        report: 'Laporan',
      },
    },
    plan365: {
      title: 'Asisten Penjual 365 Hari',
      streak: 'Streak',
      completed: 'Selesai',
      dayLabel: 'Hari',
      markDone: 'Tandai Selesai',
      markedDone: 'Selesai',
      checklistTitle: 'Checklist Hari Ini',
      notesTitle: 'Catatan Hari Ini',
      notesPlaceholder: 'Tulis catatan toko Anda hari ini...',
      saveNote: 'Simpan Catatan',
      savedNote: 'Tersimpan',
      recommendedDay: 'Disarankan',
    },
  },
};
