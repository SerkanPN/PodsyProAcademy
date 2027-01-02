'use client';

import { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileJson,
  Gift,
  Heart,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Megaphone,
  MessageSquare,
  Package,
  Puzzle,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Tag,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import type { EtsySuiteWorkspaceData } from '@/lib/etsy/server';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyShopDailySnapshotItem } from '@/components/etsy/EtsyShellTypes';
import type {
  EtsyRawSyncArchiveItem,
  EtsyReceiptItem,
  EtsyShopListingItem,
} from '@/lib/types';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { EtsyDailySnapshotsCard } from '@/components/etsy/EtsyShopIntelPanels';

type ShopSubTab =
  | 'overview'
  | 'orders'
  | 'listings'
  | 'finances'
  | 'ads'
  | 'messages'
  | 'reviews'
  | 'archive';

interface EtsyMyShopFullViewProps {
  locale: EtsyCopyLocale;
  workspace: EtsySuiteWorkspaceData;
  snapshots: EtsyShopDailySnapshotItem[];
  syncing: boolean;
  onSyncShop: () => void;
  onAnalyzeListing: (listingId: string) => void;
  onOpenExtension: () => void;
}

const LABELS = {
  tr: {
    connectTitle: 'Etsy Mağazanızı Chrome Uzantısı ile Senkronize Edin',
    connectDesc:
      'PodsyPro Chrome Uzantısı v3.1.0, Etsy Satıcı Panelinizdeki tüm sipariş detaylarını, aktif/taslak/pasif ilanları, trafik istatistiklerini, finans muhasebesini, Etsy Ads performansını, müşteri mesajlarını, yorumları ve ham JSON verilerini tek tıkla aktarır.',
    connectBtn: 'Chrome Uzantısını Kur ve Bağla',
    connected: 'Bağlı',
    needsReauth: 'Yeniden Senkron Gerekli',
    vacation: 'Tatil Modu',
    lastSynced: 'Son Senkron',
    syncNow: 'Şimdi Senkronize Et',
    syncing: 'Senkronize Ediliyor...',
    extensionBtn: 'Uzantı v3.1',
    kpiSales: 'Toplam Satış',
    kpiListings: 'Aktif İlanlar',
    kpiRevenue: 'Senkronize Ciro',
    kpiRating: 'Puan & Yorum',
    kpiTraffic: 'Görüntülenme / Ziyaret',
    kpiAdsMsg: 'Etsy Ads / Mesaj',
    tabs: {
      overview: 'Genel Bakış & İstatistikler',
      orders: 'Siparişler & Kargo',
      listings: 'Tüm İlanlar',
      finances: 'Finans & Muhasebe',
      ads: 'Etsy Ads',
      messages: 'Mesajlar',
      reviews: 'Yorumlar',
      archive: 'Ham JSON Arşivi',
    },
    periods: {
      last_7_days: 'Son 7 Gün',
      last_30_days: 'Son 30 Gün',
      this_year: 'Bu Yıl',
      all_time: 'Tüm Zamanlar',
      today: 'Bugün',
      yesterday: 'Dün',
    } as Record<string, string>,
    noDataSync:
      'Bu bölüm için henüz veri yakalanmadı. Etsy Satıcı Paneliniz açıkken "Şimdi Senkronize Et" butonuna basın veya ilgili Etsy sayfasını bir kez ziyaret edin.',
    searchPlaceholder: 'Ara...',
    exportCsv: 'CSV İndir',
    exportJson: 'JSON İndir',
    details: 'Detay',
    hide: 'Gizle',
    analyze: 'Analiz Et',
    all: 'Tümü',
    paid: 'Ödendi',
    shipped: 'Kargolandı',
    unshipped: 'Kargolanmadı',
    gift: 'Hediye',
    buyerNote: 'Alıcı Notu',
    sellerNote: 'Satıcı Notu',
    giftNote: 'Hediye Notu',
    address: 'Teslimat Adresi',
    tracking: 'Kargo & Takip',
    payment: 'Ödeme & Vergi',
    refunds: 'İadeler',
    showMore: 'Daha Fazla Göster',
    previewJson: 'JSON Önizle',
    downloadJson: 'İndir',
    copyJson: 'Kopyala',
    copied: 'Kopyalandı',
    openOnEtsy: "Etsy'de Aç",
    unread: 'Okunmamış',
    buyerWaiting: 'Alıcı Bekliyor',
    buyer: 'Alıcı',
    seller: 'Satıcı',
  },
  en: {
    connectTitle: 'Sync Your Etsy Shop with Chrome Extension',
    connectDesc:
      'PodsyPro Chrome Extension v3.1.0 captures full order details, active/draft/inactive listings, traffic stats, financial ledger, Etsy Ads performance, buyer messages, reviews, and lossless raw JSON payloads in one click.',
    connectBtn: 'Install & Connect Chrome Extension',
    connected: 'Connected',
    needsReauth: 'Re-sync Needed',
    vacation: 'Vacation Mode',
    lastSynced: 'Last Synced',
    syncNow: 'Sync Shop Now',
    syncing: 'Syncing...',
    extensionBtn: 'Extension v3.1',
    kpiSales: 'Total Sales',
    kpiListings: 'Active Listings',
    kpiRevenue: 'Synced Revenue',
    kpiRating: 'Rating & Reviews',
    kpiTraffic: 'Views / Visits',
    kpiAdsMsg: 'Etsy Ads / Messages',
    tabs: {
      overview: 'Overview & Stats',
      orders: 'Orders & Shipping',
      listings: 'All Listings',
      finances: 'Finances & Ledger',
      ads: 'Etsy Ads',
      messages: 'Messages',
      reviews: 'Reviews',
      archive: 'Raw JSON Archive',
    },
    periods: {
      last_7_days: 'Last 7 Days',
      last_30_days: 'Last 30 Days',
      this_year: 'This Year',
      all_time: 'All Time',
      today: 'Today',
      yesterday: 'Yesterday',
    } as Record<string, string>,
    noDataSync:
      'No data captured for this section yet. Click "Sync Shop Now" while Etsy Seller Manager is open, or visit that section once on Etsy for passive capture.',
    searchPlaceholder: 'Search...',
    exportCsv: 'Export CSV',
    exportJson: 'Export JSON',
    details: 'Details',
    hide: 'Hide',
    analyze: 'Analyze',
    all: 'All',
    paid: 'Paid',
    shipped: 'Shipped',
    unshipped: 'Unshipped',
    gift: 'Gift',
    buyerNote: 'Buyer Note',
    sellerNote: 'Seller Note',
    giftNote: 'Gift Note',
    address: 'Shipping Address',
    tracking: 'Shipments & Tracking',
    payment: 'Payment & Taxes',
    refunds: 'Refunds',
    showMore: 'Show More',
    previewJson: 'Inspect JSON',
    downloadJson: 'Download',
    copyJson: 'Copy',
    copied: 'Copied',
    openOnEtsy: 'Open on Etsy',
    unread: 'Unread',
    buyerWaiting: 'Buyer Waiting',
    buyer: 'Buyer',
    seller: 'Seller',
  },
  id: {
    connectTitle: 'Sinkronkan Toko Etsy dengan Ekstensi Chrome',
    connectDesc:
      'Ekstensi Chrome PodsyPro v3.1.0 menangkap detail pesanan lengkap, listing aktif/draf/nonaktif, statistik trafik, buku besar keuangan, Etsy Ads, pesan pembeli, ulasan, dan arsip JSON mentah dalam satu klik.',
    connectBtn: 'Pasang & Hubungkan Ekstensi Chrome',
    connected: 'Terhubung',
    needsReauth: 'Perlu Sinkron Ulang',
    vacation: 'Mode Liburan',
    lastSynced: 'Sinkron Terakhir',
    syncNow: 'Sinkronkan Sekarang',
    syncing: 'Menyinkronkan...',
    extensionBtn: 'Ekstensi v3.1',
    kpiSales: 'Total Penjualan',
    kpiListings: 'Listing Aktif',
    kpiRevenue: 'Omzet Tersinkron',
    kpiRating: 'Rating & Ulasan',
    kpiTraffic: 'Views / Kunjungan',
    kpiAdsMsg: 'Etsy Ads / Pesan',
    tabs: {
      overview: 'Ringkasan & Statistik',
      orders: 'Pesanan & Pengiriman',
      listings: 'Semua Listing',
      finances: 'Keuangan & Buku Besar',
      ads: 'Etsy Ads',
      messages: 'Pesan',
      reviews: 'Ulasan',
      archive: 'Arsip JSON Mentah',
    },
    periods: {
      last_7_days: '7 Hari Terakhir',
      last_30_days: '30 Hari Terakhir',
      this_year: 'Tahun Ini',
      all_time: 'Sepanjang Waktu',
      today: 'Hari Ini',
      yesterday: 'Kemarin',
    } as Record<string, string>,
    noDataSync:
      'Belum ada data untuk bagian ini. Klik "Sinkronkan Sekarang" saat Seller Manager Etsy terbuka, atau kunjungi halaman tersebut di Etsy.',
    searchPlaceholder: 'Cari...',
    exportCsv: 'Ekspor CSV',
    exportJson: 'Ekspor JSON',
    details: 'Detail',
    hide: 'Tutup',
    analyze: 'Analisis',
    all: 'Semua',
    paid: 'Dibayar',
    shipped: 'Dikirim',
    unshipped: 'Belum Dikirim',
    gift: 'Hadiah',
    buyerNote: 'Catatan Pembeli',
    sellerNote: 'Catatan Penjual',
    giftNote: 'Pesan Hadiah',
    address: 'Alamat Pengiriman',
    tracking: 'Pengiriman & Resi',
    payment: 'Pembayaran & Pajak',
    refunds: 'Pengembalian Dana',
    showMore: 'Tampilkan Lebih',
    previewJson: 'Lihat JSON',
    downloadJson: 'Unduh',
    copyJson: 'Salin',
    copied: 'Disalin',
    openOnEtsy: 'Buka di Etsy',
    unread: 'Belum Dibaca',
    buyerWaiting: 'Pembeli Menunggu',
    buyer: 'Pembeli',
    seller: 'Penjual',
  },
} as const;

function fmtCurrency(amount: number, currencyCode?: string | null, intlLocale = 'en-US'): string {
  const code = (currencyCode || 'USD').trim().toUpperCase();
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: code === 'IDR' || code === 'JPY' || code === 'KRW' ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${code} ${safeAmount.toFixed(2)}`;
  }
}

function fmtInt(n: number, intlLocale = 'en-US'): string {
  return new Intl.NumberFormat(intlLocale).format(Math.round(Number(n) || 0));
}

function fmtDate(iso?: string | null, intlLocale = 'en-US'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(intlLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtShortDate(iso?: string | null, intlLocale = 'en-US'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString(intlLocale, { day: '2-digit', month: 'short', year: 'numeric' });
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : {};
}

function toNum(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.-]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  }
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (typeof obj.amount === 'number' && typeof obj.divisor === 'number' && obj.divisor > 0) {
      return obj.amount / obj.divisor;
    }
    if (typeof obj.value === 'number') return obj.value;
  }
  return 0;
}

function normalizeTrafficSources(raw: Record<string, unknown>): Array<{ label: string; visits: number; share?: number }> {
  const out: Array<{ label: string; visits: number; share?: number }> = [];
  if (!raw || typeof raw !== 'object') return out;

  const listCandidate =
    (Array.isArray(raw.sources) && raw.sources) ||
    (Array.isArray(raw.items) && raw.items) ||
    (Array.isArray(raw.traffic_sources) && raw.traffic_sources) ||
    null;

  if (listCandidate) {
    for (const item of listCandidate) {
      const rec = safeRecord(item);
      const label = String(rec.name || rec.source || rec.channel || rec.label || '').trim();
      const visits = toNum(rec.visits ?? rec.views ?? rec.count ?? rec.value);
      const share = rec.percentage != null ? toNum(rec.percentage) : rec.share != null ? toNum(rec.share) : undefined;
      if (label && (visits > 0 || (share != null && share > 0))) {
        out.push({ label, visits, share });
      }
    }
  } else {
    for (const [k, v] of Object.entries(raw)) {
      if (k.startsWith('_')) continue;
      if (typeof v === 'number' && v > 0) {
        out.push({ label: k.replace(/_/g, ' '), visits: v });
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        const sub = v as Record<string, unknown>;
        const visits = toNum(sub.visits ?? sub.views ?? sub.count ?? sub.value);
        const share = sub.percentage != null ? toNum(sub.percentage) : sub.share != null ? toNum(sub.share) : undefined;
        if (visits > 0 || (share != null && share > 0)) {
          out.push({ label: String(sub.label || sub.name || k.replace(/_/g, ' ')), visits, share });
        }
      }
    }
  }

  return out.sort((a, b) => b.visits - a.visits).slice(0, 12);
}

function normalizeSearchTerms(raw: unknown[]): Array<{ term: string; visits: number; views: number; orders: number }> {
  const out: Array<{ term: string; visits: number; views: number; orders: number }> = [];
  if (!Array.isArray(raw)) return out;
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      out.push({ term: item.trim(), visits: 0, views: 0, orders: 0 });
    } else if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      const term = String(rec.query || rec.term || rec.keyword || rec.search_term || rec.name || '').trim();
      if (!term) continue;
      out.push({
        term,
        visits: toNum(rec.visits ?? rec.count),
        views: toNum(rec.views ?? rec.impressions),
        orders: toNum(rec.orders ?? rec.conversions),
      });
    }
  }
  return out.slice(0, 25);
}

interface AdListingPerfRow {
  listingId: string | null;
  title: string;
  views: number;
  clicks: number;
  orders: number;
  spend: number;
  revenue: number;
  roas: number;
}

function extractPerListingAds(shopAds: EtsySuiteWorkspaceData['shopAds']): AdListingPerfRow[] {
  const map = new Map<string, AdListingPerfRow>();
  for (const snap of shopAds) {
    const raw = safeRecord(snap.raw_json);
    const candidates = [
      raw.per_listing,
      raw.per_listing_json,
      raw.promoted_listings,
      raw.listings,
      raw.campaigns,
    ];
    for (const cand of candidates) {
      if (!Array.isArray(cand)) continue;
      for (const entry of cand) {
        const rec = safeRecord(entry);
        const lid = rec.listing_id || rec.listingId || rec.id ? String(rec.listing_id || rec.listingId || rec.id) : null;
        const title = String(rec.title || rec.listing_title || rec.name || (lid ? `Listing #${lid}` : '')).trim();
        if (!title) continue;
        const key = lid || title;
        const spend = toNum(rec.spend ?? rec.cost ?? rec.ad_spend);
        const revenue = toNum(rec.revenue ?? rec.revenue_from_ads ?? rec.sales_revenue);
        const clicks = toNum(rec.clicks);
        const views = toNum(rec.views ?? rec.impressions);
        const orders = toNum(rec.orders ?? rec.orders_from_ads);
        const existing = map.get(key);
        if (!existing || spend >= existing.spend) {
          map.set(key, {
            listingId: lid,
            title,
            views,
            clicks,
            orders,
            spend,
            revenue,
            roas: spend > 0 ? revenue / spend : toNum(rec.roas),
          });
        }
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.spend - a.spend || b.clicks - a.clicks);
}

export function EtsyMyShopFullView({
  locale,
  workspace,
  snapshots,
  syncing,
  onSyncShop,
  onAnalyzeListing,
  onOpenExtension,
}: EtsyMyShopFullViewProps) {
  const t = LABELS[locale];
  const intlLocale = locale === 'tr' ? 'tr-TR' : locale === 'id' ? 'id-ID' : 'en-US';
  const conn = workspace.connection;
  const shopCurr = (conn?.currency_code || 'USD').toUpperCase();
  const profile = workspace.shopProfile;
  const receipts = workspace.receipts || [];
  const shopListings = workspace.shopListings || [];
  const shopReviews = workspace.shopReviews || [];
  const shopStats = workspace.shopStats || [];
  const shopFinances = workspace.shopFinances || [];
  const shopAds = workspace.shopAds || [];
  const shopMessages = workspace.shopMessages || [];
  const rawArchive = workspace.rawSyncArchive || [];

  const [subTab, setSubTab] = useState<ShopSubTab>('overview');

  // Overview stats period selector
  const availablePeriods = useMemo(() => {
    const seen = new Map<string, (typeof shopStats)[number]>();
    for (const s of shopStats) {
      if (!seen.has(s.period_key)) seen.set(s.period_key, s);
    }
    return Array.from(seen.values());
  }, [shopStats]);
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<string>('');
  const activeStat = useMemo(() => {
    if (availablePeriods.length === 0) return null;
    if (selectedPeriodKey) {
      const hit = availablePeriods.find((p) => p.period_key === selectedPeriodKey);
      if (hit) return hit;
    }
    return (
      availablePeriods.find((p) => p.period_key === 'last_30_days') ||
      availablePeriods[0]
    );
  }, [availablePeriods, selectedPeriodKey]);

  // Orders filters & expansion
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<'all' | 'paid' | 'shipped' | 'unshipped' | 'gift'>('all');
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});

  // Listings filters
  const [listingStateFilter, setListingStateFilter] = useState<string>('all');
  const [listingSearch, setListingSearch] = useState('');
  const [listingSort, setListingSort] = useState<'views' | 'favs' | 'fav_rate' | 'price_desc' | 'price_asc' | 'stock'>('views');
  const [listingLimit, setListingLimit] = useState(48);
  const [expandedTags, setExpandedTags] = useState<Record<number, boolean>>({});

  // Finances filters
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<string>('all');
  const [ledgerSearch, setLedgerSearch] = useState('');

  // Messages filters
  const [msgFilter, setMsgFilter] = useState<'all' | 'unread' | 'buyer'>('all');
  const [msgSearch, setMsgSearch] = useState('');

  // Reviews filter
  const [starFilter, setStarFilter] = useState<number>(0);

  // Archive filters & inspector modal
  const [archiveCatFilter, setArchiveCatFilter] = useState<string>('all');
  const [inspectItem, setInspectItem] = useState<EtsyRawSyncArchiveItem | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectJson, setInspectJson] = useState<string | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [jsonCopied, setJsonCopied] = useState(false);

  // Derived KPI metrics
  const nativeRevenue = useMemo(() => {
    const paidNative = receipts
      .filter((r) => r.is_paid !== false && (r.currency || shopCurr).toUpperCase() === shopCurr)
      .reduce((sum, r) => sum + Number(r.grandtotal_amount || 0), 0);
    if (paidNative > 0) return { amount: paidNative, currency: shopCurr };
    if (activeStat && activeStat.revenue > 0) {
      return { amount: activeStat.revenue, currency: activeStat.currency || shopCurr };
    }
    return { amount: Number(conn?.total_synced_revenue_usd || 0), currency: 'USD' };
  }, [receipts, shopCurr, activeStat, conn?.total_synced_revenue_usd]);

  const unreadMessagesTotal = useMemo(
    () => shopMessages.reduce((sum, m) => sum + Math.max(0, Number(m.unread_count || 0)), 0),
    [shopMessages]
  );

  const adsTotals = useMemo(() => {
    const spend = shopAds.reduce((s, a) => s + Number(a.spend || 0), 0);
    const revenue = shopAds.reduce((s, a) => s + Number(a.revenue_from_ads || 0), 0);
    const clicks = shopAds.reduce((s, a) => s + Number(a.clicks || 0), 0);
    const views = shopAds.reduce((s, a) => s + Number(a.views || 0), 0);
    const orders = shopAds.reduce((s, a) => s + Number(a.orders_from_ads || 0), 0);
    const roas = spend > 0 ? revenue / spend : 0;
    const latestCurr = shopAds[0]?.currency || shopCurr;
    let dailyBudget = 0;
    for (const a of shopAds) {
      const b = toNum(safeRecord(a.raw_json).daily_budget ?? safeRecord(a.raw_json).budget);
      if (b > 0) {
        dailyBudget = b;
        break;
      }
    }
    return { spend, revenue, clicks, views, orders, roas, currency: latestCurr, dailyBudget };
  }, [shopAds, shopCurr]);

  const perListingAds = useMemo(() => extractPerListingAds(shopAds), [shopAds]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return receipts.filter((rec) => {
      if (orderFilter === 'paid' && !rec.is_paid) return false;
      if (orderFilter === 'shipped' && !rec.is_shipped) return false;
      if (orderFilter === 'unshipped' && rec.is_shipped) return false;
      if (orderFilter === 'gift' && !rec.is_gift) return false;
      if (!q) return true;
      const itemsText = (rec.items_json || [])
        .map((it) => `${it.title || ''} ${it.sku || ''} ${it.listing_id || ''}`)
        .join(' ');
      const shipText = (rec.shipments_json || [])
        .map((s) => `${s.tracking_code || ''} ${s.carrier_name || ''}`)
        .join(' ');
      const hay = `${rec.etsy_receipt_id} ${rec.buyer_name || ''} ${rec.buyer_email || ''} ${rec.city || ''} ${rec.buyer_country_iso || ''} ${itemsText} ${shipText}`.toLowerCase();
      return hay.includes(q);
    });
  }, [receipts, orderFilter, orderSearch]);

  // Listing state counts & filtered list
  const listingStateCounts = useMemo(() => {
    const counts: Record<string, number> = { all: shopListings.length };
    for (const item of shopListings) {
      const st = (item.state || 'active').toLowerCase();
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }, [shopListings]);

  const filteredListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    const list = shopListings.filter((item) => {
      const st = (item.state || 'active').toLowerCase();
      if (listingStateFilter !== 'all' && st !== listingStateFilter) return false;
      if (!q) return true;
      const tagsText = Array.isArray(item.tags) ? item.tags.join(' ') : '';
      return (
        item.title.toLowerCase().includes(q) ||
        String(item.listing_id).includes(q) ||
        tagsText.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (listingSort === 'views') return (b.views || 0) - (a.views || 0);
      if (listingSort === 'favs') return (b.num_favorers || 0) - (a.num_favorers || 0);
      if (listingSort === 'fav_rate') {
        const ra = a.views > 0 ? a.num_favorers / a.views : 0;
        const rb = b.views > 0 ? b.num_favorers / b.views : 0;
        return rb - ra;
      }
      if (listingSort === 'price_desc') return Number(b.price || 0) - Number(a.price || 0);
      if (listingSort === 'price_asc') return Number(a.price || 0) - Number(b.price || 0);
      return (b.quantity || 0) - (a.quantity || 0);
    });
  }, [shopListings, listingStateFilter, listingSearch, listingSort]);

  // Ledger summaries & filtering
  const ledgerTypes = useMemo(() => {
    const set = new Set<string>();
    for (const e of shopFinances) {
      if (e.ledger_type) set.add(e.ledger_type);
    }
    return Array.from(set);
  }, [shopFinances]);

  const filteredFinances = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return shopFinances.filter((e) => {
      if (ledgerTypeFilter !== 'all' && (e.ledger_type || '') !== ledgerTypeFilter) return false;
      if (!q) return true;
      const hay = `${e.entry_id} ${e.ledger_type || ''} ${e.reference_type || ''} ${e.reference_id || ''} ${e.description || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [shopFinances, ledgerTypeFilter, ledgerSearch]);

  const ledgerComputed = useMemo(() => {
    let credits = 0;
    let debits = 0;
    for (const e of shopFinances) {
      const amt = Number(e.amount || 0);
      if (amt >= 0) credits += amt;
      else debits += Math.abs(amt);
    }
    return {
      credits,
      debits,
      net: credits - debits,
      latestBalance: shopFinances[0]?.balance ?? null,
      currency: shopFinances[0]?.currency || shopCurr,
    };
  }, [shopFinances, shopCurr]);

  // Messages filter
  const filteredMessages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase();
    return shopMessages.filter((m) => {
      if (msgFilter === 'unread' && Number(m.unread_count || 0) <= 0) return false;
      if (msgFilter === 'buyer' && m.last_message_from !== 'buyer') return false;
      if (!q) return true;
      const hay = `${m.buyer_name || ''} ${m.buyer_username || ''} ${m.last_message_snippet || ''} ${m.linked_receipt_id || ''} ${m.conversation_id}`.toLowerCase();
      return hay.includes(q);
    });
  }, [shopMessages, msgFilter, msgSearch]);

  // Reviews distribution & filter
  const reviewDistribution = useMemo(() => {
    const dist = [0, 0, 0, 0, 0, 0];
    for (const r of shopReviews) {
      const idx = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 5)));
      dist[idx] += 1;
    }
    return dist;
  }, [shopReviews]);

  const filteredReviews = useMemo(
    () => (starFilter === 0 ? shopReviews : shopReviews.filter((r) => Math.round(r.rating) === starFilter)),
    [shopReviews, starFilter]
  );

  // Archive categories & filter
  const archiveCategories = useMemo(() => {
    const set = new Set<string>();
    for (const a of rawArchive) set.add(a.category);
    return Array.from(set);
  }, [rawArchive]);

  const filteredArchive = useMemo(
    () => (archiveCatFilter === 'all' ? rawArchive : rawArchive.filter((a) => a.category === archiveCatFilter)),
    [rawArchive, archiveCatFilter]
  );

  // Export Orders CSV / JSON
  function handleExportOrdersCsv() {
    const header = [
      'Receipt ID',
      'Date',
      'Status',
      'Paid',
      'Shipped',
      'Buyer Name',
      'Buyer Email',
      'City',
      'State',
      'Country',
      'Currency',
      'Subtotal',
      'Shipping',
      'Tax',
      'VAT',
      'Discount',
      'Grand Total',
      'Items',
      'Tracking',
    ];
    const escapeCsv = (val: unknown) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = filteredOrders.map((r) => [
      r.etsy_receipt_id,
      r.receipt_created_at,
      r.status,
      r.is_paid ? 'Yes' : 'No',
      r.is_shipped ? 'Yes' : 'No',
      r.buyer_name || '',
      r.buyer_email || '',
      r.city || '',
      r.state || '',
      r.buyer_country_iso || '',
      r.currency || shopCurr,
      r.subtotal_amount ?? '',
      r.total_shipping_cost ?? '',
      r.total_tax_cost ?? '',
      r.total_vat_cost ?? '',
      r.discount_amount ?? '',
      r.grandtotal_amount ?? 0,
      (r.items_json || []).map((i) => `${i.quantity || 1}x ${i.title || i.listing_id || ''}`).join(' | '),
      (r.shipments_json || []).map((s) => `${s.carrier_name || ''} ${s.tracking_code || ''}`.trim()).join(' | '),
    ]);
    const csv = [header.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    triggerFileDownload(
      `${conn?.shop_name || 'etsy'}-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  }

  function handleExportOrdersJson() {
    triggerFileDownload(
      `${conn?.shop_name || 'etsy'}-orders-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(filteredOrders, null, 2),
      'application/json;charset=utf-8'
    );
  }

  async function handleInspectRawPayload(item: EtsyRawSyncArchiveItem, autoDownload = false) {
    setInspectItem(item);
    setInspectLoading(true);
    setInspectJson(null);
    setInspectError(null);
    setJsonCopied(false);
    try {
      const storage = item.storage || 'archive';
      const res = await fetch(
        `/api/etsy/raw-sync?id=${encodeURIComponent(item.id)}&storage=${encodeURIComponent(storage)}`,
        { cache: 'no-store' }
      );
      const data = (await res.json()) as { ok?: boolean; payload?: { raw_json?: unknown }; error?: string };
      if (!res.ok || !data.ok) {
        setInspectError(data.error || 'Could not load raw payload.');
        return;
      }
      const pretty = JSON.stringify(data.payload?.raw_json ?? {}, null, 2);
      setInspectJson(pretty);
      if (autoDownload) {
        triggerFileDownload(
          `etsy-raw-${item.category}-${item.id.slice(0, 8)}.json`,
          pretty,
          'application/json;charset=utf-8'
        );
        setInspectItem(null);
      }
    } catch {
      setInspectError('Network error while loading JSON payload.');
    } finally {
      setInspectLoading(false);
    }
  }

  async function handleCopyInspectJson() {
    if (!inspectJson) return;
    try {
      await navigator.clipboard.writeText(inspectJson);
      setJsonCopied(true);
      setTimeout(() => setJsonCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  }

  if (!conn) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1EB] px-3 py-1 text-[11px] font-bold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
              <Puzzle className="h-3.5 w-3.5" />
              PodsyPro Chrome Extension v3.1.0
            </span>
            <h2 className="mt-3 font-display text-xl font-bold text-[#212121] dark:text-white">
              {t.connectTitle}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              {t.connectDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenExtension}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#F1641E] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#D95314]"
          >
            <Store className="h-4 w-4" />
            <span>{t.connectBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  const nonActiveSummary = [
    profile?.draft_listing_count ? `${profile.draft_listing_count} draft` : null,
    profile?.inactive_listing_count ? `${profile.inactive_listing_count} inactive` : null,
    profile?.expired_listing_count ? `${profile.expired_listing_count} expired` : null,
    profile?.sold_out_listing_count ? `${profile.sold_out_listing_count} sold out` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const subTabsConfig: Array<{
    key: ShopSubTab;
    label: string;
    icon: typeof BarChart3;
    count?: number;
    badge?: number;
  }> = [
    { key: 'overview', label: t.tabs.overview, icon: BarChart3 },
    { key: 'orders', label: t.tabs.orders, icon: ShoppingBag, count: receipts.length },
    { key: 'listings', label: t.tabs.listings, icon: Tag, count: shopListings.length },
    { key: 'finances', label: t.tabs.finances, icon: Wallet, count: shopFinances.length },
    { key: 'ads', label: t.tabs.ads, icon: Megaphone, count: shopAds.length },
    {
      key: 'messages',
      label: t.tabs.messages,
      icon: MessageSquare,
      count: shopMessages.length,
      badge: unreadMessagesTotal,
    },
    { key: 'reviews', label: t.tabs.reviews, icon: Star, count: shopReviews.length },
    { key: 'archive', label: t.tabs.archive, icon: Database, count: rawArchive.length },
  ];

  const ledgerSummaryEntries = Object.entries(safeRecord(profile?.ledger_summary)).filter(
    ([, val]) => val !== null && val !== undefined && val !== '' && typeof val !== 'object'
  );

  return (
    <div className="space-y-5">
      {/* 1. Shop Identity & Actions Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-center gap-3.5">
          {conn.icon_url ? (
            <img
              src={conn.icon_url}
              alt={conn.shop_name}
              className="h-14 w-14 rounded-xl border border-neutral-200 object-cover dark:border-white/10"
            />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
              <Store className="h-6 w-6" />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-extrabold tracking-tight text-[#212121] dark:text-white">
                {conn.shop_name}
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  conn.etsy_connection_status === 'CONNECTED'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {conn.etsy_connection_status === 'CONNECTED' ? t.connected : t.needsReauth}
              </span>
              <span className="rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 font-mono text-[11px] font-bold text-neutral-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200">
                {shopCurr}
              </span>
              {profile?.is_vacation && (
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                  {t.vacation}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {t.lastSynced}: {fmtDate(conn.last_synced_at, intlLocale)}
              {profile?.num_favorers ? ` · ${fmtInt(profile.num_favorers, intlLocale)} fav` : ''}
              {conn.etsy_shop_id ? ` · Shop #${conn.etsy_shop_id}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {conn.shop_url && (
            <a
              href={conn.shop_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Etsy</span>
            </a>
          )}
          <button
            type="button"
            onClick={onOpenExtension}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/10"
          >
            <Puzzle className="h-3.5 w-3.5 text-[#F1641E]" />
            <span>{t.extensionBtn}</span>
          </button>
          <button
            type="button"
            onClick={onSyncShop}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#D95314] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? t.syncing : t.syncNow}</span>
          </button>
        </div>
      </div>

      {/* 2. Top 6 KPI Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            <span>{t.kpiSales}</span>
            <ShoppingBag className="h-3.5 w-3.5 text-neutral-400" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#212121] tabular-nums dark:text-white">
            <AnimatedCounter value={conn.transaction_sold_count} format={(n) => fmtInt(n, intlLocale)} />
          </p>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            {receipts.length} {locale === 'tr' ? 'detaylı sipariş' : 'detailed orders'}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            <span>{t.kpiListings}</span>
            <Tag className="h-3.5 w-3.5 text-neutral-400" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#212121] tabular-nums dark:text-white">
            <AnimatedCounter value={conn.listing_active_count} format={(n) => fmtInt(n, intlLocale)} />
          </p>
          <p className="mt-0.5 truncate text-[10px] text-neutral-500">
            {nonActiveSummary || `${shopListings.length} ${locale === 'tr' ? 'kayıtlı ilan' : 'synced'}`}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            <span>{t.kpiRevenue}</span>
            <Wallet className="h-3.5 w-3.5 text-[#F1641E]" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#212121] tabular-nums dark:text-white">
            <AnimatedCounter
              value={nativeRevenue.amount}
              decimals={2}
              format={(n) => fmtCurrency(n, nativeRevenue.currency, intlLocale)}
            />
          </p>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            {nativeRevenue.currency} · {locale === 'tr' ? 'mağaza para birimi' : 'shop currency'}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            <span>{t.kpiRating}</span>
            <Star className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#212121] tabular-nums dark:text-white">
            <AnimatedCounter value={Number(conn.review_average || 0)} decimals={1} />
            <span className="ml-1 text-xs font-medium text-neutral-500">
              ({fmtInt(conn.review_count || shopReviews.length, intlLocale)})
            </span>
          </p>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            {shopReviews.length} {locale === 'tr' ? 'yorum arşivlendi' : 'reviews archived'}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            <span>{t.kpiTraffic}</span>
            <Eye className="h-3.5 w-3.5 text-sky-500" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#212121] tabular-nums dark:text-white">
            {activeStat ? fmtInt(activeStat.views, intlLocale) : '—'}
          </p>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            {activeStat
              ? `${fmtInt(activeStat.visits, intlLocale)} visits · ${Number(activeStat.conversion_rate || 0).toFixed(2)}%`
              : locale === 'tr'
                ? 'İstatistik bekleniyor'
                : 'Awaiting stats sync'}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            <span>{t.kpiAdsMsg}</span>
            <Megaphone className="h-3.5 w-3.5 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#212121] tabular-nums dark:text-white">
            {adsTotals.spend > 0
              ? fmtCurrency(adsTotals.spend, adsTotals.currency, intlLocale)
              : `${unreadMessagesTotal} ${locale === 'tr' ? 'yeni' : 'unread'}`}
          </p>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            {adsTotals.spend > 0
              ? `ROAS ${adsTotals.roas.toFixed(2)}x · ${shopMessages.length} msg`
              : `${shopMessages.length} ${locale === 'tr' ? 'sohbet' : 'threads'} · ${rawArchive.length} JSON`}
          </p>
        </div>
      </div>

      {/* 3. Multi-Tab Command Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-neutral-200 bg-white p-1.5 dark:border-white/10 dark:bg-[#151518]">
        {subTabsConfig.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#F1641E] text-white shadow-sm'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#212121] dark:text-neutral-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? 'bg-black/20 text-white'
                      : 'bg-neutral-100 text-neutral-600 dark:bg-white/10 dark:text-neutral-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. TAB 1: OVERVIEW & STATS */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          {/* Traffic & Conversion Stats */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-white/10">
              <div>
                <h3 className="font-display text-base font-bold text-[#212121] dark:text-white">
                  {locale === 'tr' ? 'Mağaza Trafik & Dönüşüm İstatistikleri' : 'Shop Traffic & Conversion Stats'}
                </h3>
                <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                  {activeStat
                    ? `${t.lastSynced}: ${fmtDate(activeStat.captured_at, intlLocale)}`
                    : t.noDataSync}
                </p>
              </div>
              {availablePeriods.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {availablePeriods.map((p) => {
                    const isSelected = activeStat?.period_key === p.period_key;
                    return (
                      <button
                        key={p.period_key}
                        type="button"
                        onClick={() => setSelectedPeriodKey(p.period_key)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                          isSelected
                            ? 'bg-[#F1641E] text-white'
                            : 'border border-neutral-200 text-neutral-600 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        {t.periods[p.period_key] || p.period_key.replace(/_/g, ' ')}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {activeStat ? (
              <div className="mt-4 space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <StatMiniCard label={locale === 'tr' ? 'Görüntülenme' : 'Views'} value={fmtInt(activeStat.views, intlLocale)} />
                  <StatMiniCard label={locale === 'tr' ? 'Ziyaret' : 'Visits'} value={fmtInt(activeStat.visits, intlLocale)} />
                  <StatMiniCard label={locale === 'tr' ? 'Sipariş' : 'Orders'} value={fmtInt(activeStat.orders, intlLocale)} />
                  <StatMiniCard
                    label={locale === 'tr' ? 'Ciro' : 'Revenue'}
                    value={fmtCurrency(Number(activeStat.revenue || 0), activeStat.currency || shopCurr, intlLocale)}
                  />
                  <StatMiniCard
                    label={locale === 'tr' ? 'Dönüşüm' : 'Conversion'}
                    value={`${Number(activeStat.conversion_rate || 0).toFixed(2)}%`}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Traffic Sources */}
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
                    <h4 className="text-xs font-bold text-[#212121] dark:text-white">
                      {locale === 'tr' ? 'Trafik Kaynakları' : 'Traffic Sources'}
                    </h4>
                    {(() => {
                      const sources = normalizeTrafficSources(activeStat.traffic_sources_json);
                      if (sources.length === 0) {
                        return (
                          <p className="mt-2 text-[11px] text-neutral-500">
                            {locale === 'tr'
                              ? 'Trafik kaynağı kırılımı için Etsy İstatistikler sayfasını ziyaret edin veya yeniden senkron edin.'
                              : 'Visit Etsy Stats once or re-sync to populate traffic source breakdown.'}
                          </p>
                        );
                      }
                      const maxV = Math.max(...sources.map((s) => s.visits), 1);
                      return (
                        <div className="mt-3 space-y-2.5">
                          {sources.map((src, i) => (
                            <div key={`${src.label}-${i}`}>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-medium capitalize text-neutral-700 dark:text-neutral-200">
                                  {src.label}
                                </span>
                                <span className="font-mono font-semibold text-[#212121] tabular-nums dark:text-white">
                                  {fmtInt(src.visits, intlLocale)}
                                  {src.share != null ? ` (${src.share.toFixed(1)}%)` : ''}
                                </span>
                              </div>
                              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
                                <div
                                  className="h-full rounded-full bg-[#F1641E]"
                                  style={{ width: `${Math.max(4, Math.round((src.visits / maxV) * 100))}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Top Search Terms */}
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
                    <h4 className="text-xs font-bold text-[#212121] dark:text-white">
                      {locale === 'tr' ? 'Mağazanızı Bulan Arama Terimleri' : 'Top Shop Search Terms'}
                    </h4>
                    {(() => {
                      const terms = normalizeSearchTerms(activeStat.top_search_terms_json);
                      if (terms.length === 0) {
                        return (
                          <p className="mt-2 text-[11px] text-neutral-500">
                            {locale === 'tr'
                              ? 'Arama terimleri Etsy Stats > Etsy Search bölümünden otomatik yakalanır.'
                              : 'Search terms are captured automatically from Etsy Stats > Etsy Search.'}
                          </p>
                        );
                      }
                      return (
                        <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
                          {terms.map((tm, idx) => (
                            <div
                              key={`${tm.term}-${idx}`}
                              className="flex items-center justify-between rounded-lg border border-neutral-200/70 bg-white px-2.5 py-1.5 text-[11px] dark:border-white/5 dark:bg-white/[0.03]"
                            >
                              <span className="truncate font-medium text-[#212121] dark:text-neutral-200">
                                {tm.term}
                              </span>
                              <span className="ml-2 shrink-0 font-mono text-[10px] text-neutral-500 tabular-nums">
                                {tm.visits > 0 ? `${tm.visits} visits` : tm.views > 0 ? `${tm.views} views` : ''}
                                {tm.orders > 0 ? ` · ${tm.orders} ord` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t.noDataSync}
              </div>
            )}
          </div>

          {/* Shop Profile, Sections, Shipping Profiles, Promotions */}
          {profile && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
                <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
                  {locale === 'tr' ? 'Mağaza Profili & Bölümler' : 'Shop Profile & Sections'}
                </h3>
                {profile.title && (
                  <p className="mt-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                    {profile.title}
                  </p>
                )}
                {profile.announcement && (
                  <p className="mt-1.5 line-clamp-3 rounded-lg border border-neutral-200/70 bg-neutral-50 p-2.5 text-[11px] text-neutral-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-300">
                    {profile.announcement}
                  </p>
                )}
                <div className="mt-3">
                  <p className="text-[11px] font-semibold text-neutral-500">
                    {locale === 'tr' ? 'Mağaza Bölümleri' : 'Shop Sections'} ({profile.sections.length})
                  </p>
                  {profile.sections.length === 0 ? (
                    <p className="mt-1 text-[11px] text-neutral-400">—</p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {profile.sections.map((sec, i) => (
                        <span
                          key={sec.shop_section_id || i}
                          className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200"
                        >
                          {sec.title || `Section #${sec.shop_section_id}`}
                          {typeof sec.active_listing_count === 'number' ? ` (${sec.active_listing_count})` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
                <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
                  {locale === 'tr' ? 'Kargo Profilleri, İade Politikaları & Kampanyalar' : 'Shipping Profiles, Policies & Promotions'}
                </h3>
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  <StatMiniCard
                    label={locale === 'tr' ? 'Kargo Profili' : 'Shipping'}
                    value={String(profile.shipping_profiles.length)}
                  />
                  <StatMiniCard
                    label={locale === 'tr' ? 'İade Politikası' : 'Policies'}
                    value={String(profile.return_policies.length)}
                  />
                  <StatMiniCard
                    label={locale === 'tr' ? 'Kampanya/Kupon' : 'Promotions'}
                    value={String(profile.promotions.length)}
                  />
                </div>
                {profile.promotions.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {profile.promotions.slice(0, 6).map((promo, i) => {
                      const rec = safeRecord(promo);
                      const label = String(rec.code || rec.coupon_code || rec.title || rec.name || `Promo #${i + 1}`);
                      const pct = rec.pct_discount ?? rec.discount_percent;
                      return (
                        <div
                          key={i}
                          className="flex items-center justify-between rounded-lg border border-neutral-200/70 bg-neutral-50 px-3 py-1.5 text-[11px] dark:border-white/10 dark:bg-white/[0.03]"
                        >
                          <span className="font-mono font-bold text-[#F1641E]">{label}</span>
                          <span className="text-neutral-500">
                            {pct ? `${pct}% OFF` : String(rec.status || '')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Daily Snapshots Historical Table */}
          <EtsyDailySnapshotsCard snapshots={snapshots} locale={locale} />
        </div>
      )}

      {/* 5. TAB 2: ORDERS & SHIPPING */}
      {subTab === 'orders' && (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', t.all, receipts.length],
                  ['paid', t.paid, receipts.filter((r) => r.is_paid).length],
                  ['shipped', t.shipped, receipts.filter((r) => r.is_shipped).length],
                  ['unshipped', t.unshipped, receipts.filter((r) => !r.is_shipped).length],
                  ['gift', t.gift, receipts.filter((r) => r.is_gift).length],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setOrderFilter(key)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    orderFilter === key
                      ? 'bg-[#F1641E] text-white'
                      : 'border border-neutral-200 text-neutral-600 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {label} ({count})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-48 rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pr-3 pl-8 text-xs text-[#212121] placeholder:text-neutral-400 focus:border-[#F1641E] focus:outline-none dark:border-white/10 dark:bg-white/[0.05] dark:text-white"
                />
              </div>
              {filteredOrders.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleExportOrdersCsv}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/[0.06]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t.exportCsv}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportOrdersJson}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/[0.06]"
                  >
                    <FileJson className="h-3.5 w-3.5" />
                    {t.exportJson}
                  </button>
                </>
              )}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t.noDataSync}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-white/5">
              {filteredOrders.map((rec) => (
                <OrderDetailRow
                  key={rec.id}
                  rec={rec}
                  shopCurr={shopCurr}
                  intlLocale={intlLocale}
                  labels={t}
                  expanded={Boolean(expandedOrders[rec.id])}
                  onToggle={() =>
                    setExpandedOrders((prev) => ({ ...prev, [rec.id]: !prev[rec.id] }))
                  }
                  onAnalyzeListing={onAnalyzeListing}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. TAB 3: ALL LISTINGS */}
      {subTab === 'listings' && (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {['all', 'active', 'draft', 'inactive', 'expired', 'sold_out'].map((st) => {
                const count = listingStateCounts[st] || 0;
                if (st !== 'all' && st !== 'active' && count === 0) return null;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setListingStateFilter(st)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold capitalize transition ${
                      listingStateFilter === st
                        ? 'bg-[#F1641E] text-white'
                        : 'border border-neutral-200 text-neutral-600 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {st === 'all' ? t.all : st.replace('_', ' ')} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={listingSearch}
                  onChange={(e) => setListingSearch(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-48 rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pr-3 pl-8 text-xs text-[#212121] placeholder:text-neutral-400 focus:border-[#F1641E] focus:outline-none dark:border-white/10 dark:bg-white/[0.05] dark:text-white"
                />
              </div>
              <select
                value={listingSort}
                onChange={(e) => setListingSort(e.target.value as typeof listingSort)}
                className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-semibold text-[#212121] dark:border-white/10 dark:bg-[#1E1E24] dark:text-white"
              >
                <option value="views">{locale === 'tr' ? 'En Çok Görüntülenen' : 'Most Views'}</option>
                <option value="favs">{locale === 'tr' ? 'En Çok Favori' : 'Most Favorites'}</option>
                <option value="fav_rate">{locale === 'tr' ? 'En Yüksek Fav Oranı' : 'Highest Fav Rate'}</option>
                <option value="price_desc">{locale === 'tr' ? 'Fiyat (Yüksek → Düşük)' : 'Price High → Low'}</option>
                <option value="price_asc">{locale === 'tr' ? 'Fiyat (Düşük → Yüksek)' : 'Price Low → High'}</option>
                <option value="stock">{locale === 'tr' ? 'Stok Adedi' : 'Stock Qty'}</option>
              </select>
            </div>
          </div>

          {filteredListings.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t.noDataSync}
            </div>
          ) : (
            <div className="p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredListings.slice(0, listingLimit).map((item) => (
                  <ListingCard
                    key={item.listing_id}
                    item={item}
                    shopCurr={shopCurr}
                    intlLocale={intlLocale}
                    analyzeLabel={t.analyze}
                    tagsOpen={Boolean(expandedTags[item.listing_id])}
                    onToggleTags={() =>
                      setExpandedTags((prev) => ({
                        ...prev,
                        [item.listing_id]: !prev[item.listing_id],
                      }))
                    }
                    onAnalyzeListing={onAnalyzeListing}
                  />
                ))}
              </div>
              {filteredListings.length > listingLimit && (
                <div className="mt-5 text-center">
                  <button
                    type="button"
                    onClick={() => setListingLimit((n) => n + 48)}
                    className="rounded-xl border border-neutral-200 px-5 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/[0.06]"
                  >
                    {t.showMore} ({filteredListings.length - listingLimit})
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 7. TAB 4: FINANCES & LEDGER */}
      {subTab === 'finances' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatMiniCard
              label={locale === 'tr' ? 'Son Bakiye' : 'Latest Balance'}
              value={
                ledgerComputed.latestBalance != null
                  ? fmtCurrency(ledgerComputed.latestBalance, ledgerComputed.currency, intlLocale)
                  : '—'
              }
            />
            <StatMiniCard
              label={locale === 'tr' ? 'Toplam Alacak (+)' : 'Total Credits (+)'}
              value={fmtCurrency(ledgerComputed.credits, ledgerComputed.currency, intlLocale)}
              tone="emerald"
            />
            <StatMiniCard
              label={locale === 'tr' ? 'Toplam Kesinti / Gider (-)' : 'Total Debits / Fees (-)'}
              value={fmtCurrency(ledgerComputed.debits, ledgerComputed.currency, intlLocale)}
              tone="rose"
            />
            <StatMiniCard
              label={locale === 'tr' ? 'Net Hareket' : 'Net Ledger Flow'}
              value={fmtCurrency(ledgerComputed.net, ledgerComputed.currency, intlLocale)}
            />
          </div>

          {ledgerSummaryEntries.length > 0 && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
              <h3 className="text-xs font-bold text-[#212121] dark:text-white">
                {locale === 'tr' ? 'Ödeme Hesabı & Aylık Ekstre Özeti' : 'Payment Account & Monthly Statement Summary'}
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
                {ledgerSummaryEntries.slice(0, 12).map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-lg border border-neutral-200/70 bg-neutral-50 px-3 py-2 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <p className="truncate text-[10px] capitalize text-neutral-500">
                      {k.replace(/_/g, ' ')}
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-bold text-[#212121] tabular-nums dark:text-white">
                      {typeof v === 'number'
                        ? fmtCurrency(v, shopCurr, intlLocale)
                        : String(v)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4 dark:border-white/10">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setLedgerTypeFilter('all')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    ledgerTypeFilter === 'all'
                      ? 'bg-[#F1641E] text-white'
                      : 'border border-neutral-200 text-neutral-600 dark:border-white/10 dark:text-neutral-300'
                  }`}
                >
                  {t.all} ({shopFinances.length})
                </button>
                {ledgerTypes.map((lt) => (
                  <button
                    key={lt}
                    type="button"
                    onClick={() => setLedgerTypeFilter(lt)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize ${
                      ledgerTypeFilter === lt
                        ? 'bg-[#F1641E] text-white'
                        : 'border border-neutral-200 text-neutral-600 dark:border-white/10 dark:text-neutral-300'
                    }`}
                  >
                    {lt.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-48 rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pr-3 pl-8 text-xs text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/10 dark:bg-white/[0.05] dark:text-white"
                />
              </div>
            </div>

            {filteredFinances.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t.noDataSync}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold uppercase text-neutral-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
                      <th className="px-4 py-3">{locale === 'tr' ? 'Tarih' : 'Date'}</th>
                      <th className="px-4 py-3">{locale === 'tr' ? 'Tür' : 'Type'}</th>
                      <th className="px-4 py-3">{locale === 'tr' ? 'Açıklama / Ref' : 'Description / Ref'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Tutar' : 'Amount'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Bakiye' : 'Balance'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                    {filteredFinances.map((entry) => {
                      const amt = Number(entry.amount || 0);
                      const cur = entry.currency || shopCurr;
                      return (
                        <tr key={entry.id} className="hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]">
                          <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-neutral-500 tabular-nums">
                            {fmtShortDate(entry.entry_created_at, intlLocale)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-bold uppercase text-neutral-700 dark:bg-white/10 dark:text-neutral-200">
                              {(entry.ledger_type || 'entry').replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="max-w-md px-4 py-3 text-neutral-700 dark:text-neutral-200">
                            <p className="truncate font-medium">{entry.description || '—'}</p>
                            {(entry.reference_type || entry.reference_id) && (
                              <p className="font-mono text-[10px] text-neutral-500">
                                {entry.reference_type} {entry.reference_id ? `#${entry.reference_id}` : ''}
                              </p>
                            )}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-mono font-bold tabular-nums ${
                              amt >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {amt >= 0 ? '+' : ''}
                            {fmtCurrency(amt, cur, intlLocale)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-neutral-600 tabular-nums dark:text-neutral-300">
                            {fmtCurrency(Number(entry.balance || 0), cur, intlLocale)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 8. TAB 5: ETSY ADS */}
      {subTab === 'ads' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <StatMiniCard
              label={locale === 'tr' ? 'Reklam Harcaması' : 'Ad Spend'}
              value={fmtCurrency(adsTotals.spend, adsTotals.currency, intlLocale)}
            />
            <StatMiniCard
              label={locale === 'tr' ? 'Reklam Cirosu' : 'Ad Revenue'}
              value={fmtCurrency(adsTotals.revenue, adsTotals.currency, intlLocale)}
              tone="emerald"
            />
            <StatMiniCard label="ROAS" value={`${adsTotals.roas.toFixed(2)}x`} />
            <StatMiniCard label={locale === 'tr' ? 'Gösterim' : 'Ad Views'} value={fmtInt(adsTotals.views, intlLocale)} />
            <StatMiniCard label={locale === 'tr' ? 'Tıklama' : 'Clicks'} value={fmtInt(adsTotals.clicks, intlLocale)} />
            <StatMiniCard
              label={locale === 'tr' ? 'Reklam Siparişi' : 'Ad Orders'}
              value={
                adsTotals.dailyBudget > 0
                  ? `${fmtInt(adsTotals.orders, intlLocale)} · ${fmtCurrency(adsTotals.dailyBudget, adsTotals.currency, intlLocale)}/d`
                  : fmtInt(adsTotals.orders, intlLocale)
              }
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
            <div className="border-b border-neutral-200 px-5 py-3.5 dark:border-white/10">
              <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
                {locale === 'tr' ? 'Etsy Ads Günlük Performans Geçmişi' : 'Etsy Ads Snapshot History'}
              </h3>
            </div>
            {shopAds.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t.noDataSync}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold uppercase text-neutral-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
                      <th className="px-4 py-3">{locale === 'tr' ? 'Tarih' : 'Date'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Gösterim' : 'Views'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Tıklama' : 'Clicks'}</th>
                      <th className="px-4 py-3 text-right">CTR</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Sipariş' : 'Orders'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Harcama' : 'Spend'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Ciro' : 'Revenue'}</th>
                      <th className="px-4 py-3 text-right">ROAS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                    {shopAds.map((row) => {
                      const ctr = row.views > 0 ? (row.clicks / row.views) * 100 : 0;
                      return (
                        <tr key={row.id} className="hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]">
                          <td className="px-4 py-3 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
                            {row.snapshot_date}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">{fmtInt(row.views, intlLocale)}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">{fmtInt(row.clicks, intlLocale)}</td>
                          <td className="px-4 py-3 text-right font-mono text-neutral-500 tabular-nums">
                            {ctr.toFixed(2)}%
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">{fmtInt(row.orders_from_ads, intlLocale)}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {fmtCurrency(Number(row.spend || 0), row.currency || shopCurr, intlLocale)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                            {fmtCurrency(Number(row.revenue_from_ads || 0), row.currency || shopCurr, intlLocale)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-[#F1641E] tabular-nums">
                            {Number(row.roas || 0).toFixed(2)}x
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {perListingAds.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
              <div className="border-b border-neutral-200 px-5 py-3.5 dark:border-white/10">
                <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
                  {locale === 'tr' ? 'İlan Bazlı Reklam Performansı' : 'Per-Listing Ad Performance'} ({perListingAds.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold uppercase text-neutral-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
                      <th className="px-4 py-3">{locale === 'tr' ? 'İlan' : 'Listing'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Gösterim' : 'Views'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Tıklama' : 'Clicks'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Sipariş' : 'Orders'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Harcama' : 'Spend'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Ciro' : 'Revenue'}</th>
                      <th className="px-4 py-3 text-right">ROAS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                    {perListingAds.map((row, idx) => (
                      <tr key={`${row.listingId || idx}`} className="hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]">
                        <td className="max-w-xs px-4 py-3">
                          {row.listingId ? (
                            <button
                              type="button"
                              onClick={() => onAnalyzeListing(row.listingId!)}
                              className="line-clamp-1 text-left font-medium text-[#212121] hover:text-[#F1641E] hover:underline dark:text-white"
                            >
                              {row.title}
                            </button>
                          ) : (
                            <span className="line-clamp-1 font-medium text-[#212121] dark:text-white">
                              {row.title}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{fmtInt(row.views, intlLocale)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{fmtInt(row.clicks, intlLocale)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{fmtInt(row.orders, intlLocale)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {fmtCurrency(row.spend, adsTotals.currency, intlLocale)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                          {fmtCurrency(row.revenue, adsTotals.currency, intlLocale)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-[#F1641E] tabular-nums">
                          {row.roas.toFixed(2)}x
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 9. TAB 6: MESSAGES */}
      {subTab === 'messages' && (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4 dark:border-white/10">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', t.all, shopMessages.length],
                  ['unread', t.unread, shopMessages.filter((m) => m.unread_count > 0).length],
                  ['buyer', t.buyerWaiting, shopMessages.filter((m) => m.last_message_from === 'buyer').length],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMsgFilter(key)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    msgFilter === key
                      ? 'bg-[#F1641E] text-white'
                      : 'border border-neutral-200 text-neutral-600 dark:border-white/10 dark:text-neutral-300'
                  }`}
                >
                  {label} ({count})
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={msgSearch}
                onChange={(e) => setMsgSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-48 rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pr-3 pl-8 text-xs text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/10 dark:bg-white/[0.05] dark:text-white"
              />
            </div>
          </div>

          {filteredMessages.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t.noDataSync}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-white/5">
              {filteredMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 transition hover:bg-neutral-50/70 sm:flex-row sm:items-start dark:hover:bg-white/[0.02]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#212121] dark:text-white">
                        {msg.buyer_name || msg.buyer_username || `Thread #${msg.conversation_id}`}
                      </span>
                      {msg.unread_count > 0 && (
                        <span className="rounded-full bg-rose-500 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          {msg.unread_count} {t.unread}
                        </span>
                      )}
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          msg.last_message_from === 'buyer'
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        }`}
                      >
                        {msg.last_message_from === 'buyer' ? t.buyer : t.seller}
                      </span>
                      {msg.linked_receipt_id && (
                        <span className="font-mono text-[10px] text-neutral-500">
                          Order #{msg.linked_receipt_id}
                        </span>
                      )}
                      {msg.linked_listing_id && (
                        <button
                          type="button"
                          onClick={() => onAnalyzeListing(String(msg.linked_listing_id))}
                          className="font-mono text-[10px] font-semibold text-[#F1641E] hover:underline"
                        >
                          Listing #{msg.linked_listing_id}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                      {msg.last_message_snippet || '—'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
                    <span className="font-mono text-[10px] text-neutral-500 tabular-nums">
                      {fmtDate(msg.last_message_at, intlLocale)}
                    </span>
                    <a
                      href={`https://www.etsy.com/messages/thread/${encodeURIComponent(msg.conversation_id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {t.openOnEtsy}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 10. TAB 7: REVIEWS */}
      {subTab === 'reviews' && (
        <div className="space-y-4">
          {shopReviews.length > 0 && (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:grid-cols-3 dark:border-white/10 dark:bg-[#151518]">
              <div className="flex flex-col justify-center">
                <p className="font-mono text-4xl font-extrabold text-[#212121] tabular-nums dark:text-white">
                  {Number(conn.review_average || 0).toFixed(2)}
                </p>
                <p className="mt-1 text-sm text-amber-500">★★★★★</p>
                <p className="mt-1 text-xs text-neutral-500">
                  {fmtInt(conn.review_count || shopReviews.length, intlLocale)}{' '}
                  {locale === 'tr' ? 'toplam değerlendirme' : 'total reviews'}
                </p>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const cnt = reviewDistribution[stars] || 0;
                  const pct = shopReviews.length > 0 ? Math.round((cnt / shopReviews.length) * 100) : 0;
                  return (
                    <button
                      key={stars}
                      type="button"
                      onClick={() => setStarFilter(starFilter === stars ? 0 : stars)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1 text-xs transition ${
                        starFilter === stars
                          ? 'bg-[#F1641E]/15'
                          : 'hover:bg-neutral-50 dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="w-8 font-mono font-bold text-amber-500">{stars}★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
                        <div className="h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-14 text-right font-mono text-[11px] text-neutral-500 tabular-nums">
                        {cnt} ({pct}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 px-5 py-3.5 dark:border-white/10">
              <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
                {t.tabs.reviews} ({filteredReviews.length})
              </h3>
              <div className="flex gap-1.5">
                {[0, 5, 4, 3, 2, 1].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStarFilter(s)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      starFilter === s
                        ? 'bg-[#F1641E] text-white'
                        : 'border border-neutral-200 text-neutral-600 dark:border-white/10 dark:text-neutral-300'
                    }`}
                  >
                    {s === 0 ? t.all : `${s}★`}
                  </button>
                ))}
              </div>
            </div>

            {filteredReviews.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t.noDataSync}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-white/5">
                {filteredReviews.map((rev) => (
                  <div key={rev.id} className="flex items-start justify-between gap-4 px-5 py-4 text-xs">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-amber-500">
                          {'★'.repeat(Math.max(1, Math.min(5, Math.round(rev.rating))))}
                        </span>
                        <span className="font-mono text-[11px] text-neutral-500">
                          {fmtShortDate(rev.review_created_at, intlLocale)}
                        </span>
                        {rev.language && (
                          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                            {rev.language}
                          </span>
                        )}
                        {rev.listing_id && (
                          <button
                            type="button"
                            onClick={() => onAnalyzeListing(String(rev.listing_id))}
                            className="font-mono text-[11px] font-semibold text-[#F1641E] hover:underline"
                          >
                            Listing #{rev.listing_id}
                          </button>
                        )}
                      </div>
                      <p className="leading-relaxed text-neutral-700 dark:text-neutral-200">
                        {rev.review_text || (locale === 'tr' ? '(Yorum metni yazılmamış)' : '(No written comment)')}
                      </p>
                    </div>
                    {rev.image_url_fullxfull && (
                      <a
                        href={rev.image_url_fullxfull}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0"
                      >
                        <img
                          src={rev.image_url_fullxfull}
                          alt="Buyer review"
                          className="h-14 w-14 rounded-lg border border-neutral-200 object-cover transition hover:opacity-80 dark:border-white/10"
                        />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 11. TAB 8: RAW JSON ARCHIVE */}
      {subTab === 'archive' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
              <div className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                <strong className="text-[#212121] dark:text-white">
                  {locale === 'tr' ? 'Sıfır Veri Kaybı — Ham JSON Arşivi:' : 'Zero Data Loss — Raw JSON Archive:'}
                </strong>{' '}
                {locale === 'tr'
                  ? 'Etsy Satıcı Paneli ve Etsy Open API v3 üzerinden yakalanan her JSON paketi işlendikten sonra burada eksiksiz saklanır. İstediğiniz paketi inceleyebilir veya .json olarak indirebilirsiniz.'
                  : 'Every JSON payload captured from Etsy Seller Manager and Etsy Open API v3 is preserved intact here after normalization. Inspect or download any raw packet anytime.'}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-neutral-200 p-4 dark:border-white/10">
              <button
                type="button"
                onClick={() => setArchiveCatFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  archiveCatFilter === 'all'
                    ? 'bg-[#F1641E] text-white'
                    : 'border border-neutral-200 text-neutral-600 dark:border-white/10 dark:text-neutral-300'
                }`}
              >
                {t.all} ({rawArchive.length})
              </button>
              {archiveCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setArchiveCatFilter(cat)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    archiveCatFilter === cat
                      ? 'bg-[#F1641E] text-white'
                      : 'border border-neutral-200 text-neutral-600 dark:border-white/10 dark:text-neutral-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredArchive.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t.noDataSync}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold uppercase text-neutral-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
                      <th className="px-4 py-3">{locale === 'tr' ? 'Kategori' : 'Category'}</th>
                      <th className="px-4 py-3">{locale === 'tr' ? 'Kaynak' : 'Source'}</th>
                      <th className="px-4 py-3">Endpoint</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Öğe' : 'Items'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'Boyut' : 'Size'}</th>
                      <th className="px-4 py-3">{locale === 'tr' ? 'Tarih' : 'Captured'}</th>
                      <th className="px-4 py-3 text-right">{locale === 'tr' ? 'İşlem' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                    {filteredArchive.map((item) => (
                      <tr key={item.id} className="hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <span className="rounded bg-[#F1641E]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#F1641E]">
                            {item.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
                          {item.source_type}
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 font-mono text-[11px] text-neutral-500">
                          {item.endpoint_path || '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {fmtInt(item.item_count, intlLocale)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[11px] text-neutral-500 tabular-nums">
                          {item.byte_size >= 1024
                            ? `${(item.byte_size / 1024).toFixed(1)} KB`
                            : `${item.byte_size} B`}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-neutral-500 tabular-nums">
                          {fmtDate(item.captured_at, intlLocale)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleInspectRawPayload(item, false)}
                              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                            >
                              <FileJson className="h-3 w-3" />
                              {t.previewJson}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleInspectRawPayload(item, true)}
                              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2 py-1 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                              title={t.downloadJson}
                            >
                              <Download className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Raw JSON Inspector Modal */}
      {inspectItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setInspectItem(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#141418]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5 dark:border-white/10">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#F1641E]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#F1641E]">
                    {inspectItem.category}
                  </span>
                  <span className="truncate font-mono text-xs text-neutral-600 dark:text-neutral-300">
                    {inspectItem.endpoint_path || inspectItem.source_type}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  {fmtDate(inspectItem.captured_at, intlLocale)} · {(inspectItem.byte_size / 1024).toFixed(1)} KB
                </p>
              </div>
              <div className="flex items-center gap-2">
                {inspectJson && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleCopyInspectJson()}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/[0.06]"
                    >
                      {jsonCopied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {jsonCopied ? t.copied : t.copyJson}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerFileDownload(
                          `etsy-raw-${inspectItem.category}-${inspectItem.id.slice(0, 8)}.json`,
                          inspectJson,
                          'application/json;charset=utf-8'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F1641E] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#D95314]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {t.downloadJson}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setInspectItem(null)}
                  className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-neutral-950 p-4">
              {inspectLoading ? (
                <div className="flex items-center justify-center py-16 text-neutral-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : inspectError ? (
                <p className="text-xs text-rose-400">{inspectError}</p>
              ) : (
                <pre className="font-mono text-[11px] leading-relaxed text-emerald-300">
                  {inspectJson}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatMiniCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'emerald' | 'rose';
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
      <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">{label}</p>
      <p
        className={`mt-1 font-mono text-base font-extrabold tabular-nums ${
          tone === 'emerald'
            ? 'text-emerald-600 dark:text-emerald-400'
            : tone === 'rose'
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-[#212121] dark:text-white'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function OrderDetailRow({
  rec,
  shopCurr,
  intlLocale,
  labels,
  expanded,
  onToggle,
  onAnalyzeListing,
}: {
  rec: EtsyReceiptItem;
  shopCurr: string;
  intlLocale: string;
  labels: (typeof LABELS)[EtsyCopyLocale];
  expanded: boolean;
  onToggle: () => void;
  onAnalyzeListing: (id: string) => void;
}) {
  const items = Array.isArray(rec.items_json) ? rec.items_json : [];
  const shipments = Array.isArray(rec.shipments_json) ? rec.shipments_json : [];
  const refunds = Array.isArray(rec.refunds_json) ? rec.refunds_json : [];
  const recCurrency = (rec.currency || shopCurr).toUpperCase();
  const locationLine = [rec.city, rec.state, rec.buyer_country_iso].filter(Boolean).join(', ');
  const fullAddress =
    rec.formatted_address ||
    [rec.first_line, rec.second_line, [rec.city, rec.state, rec.zip].filter(Boolean).join(' '), rec.buyer_country_iso]
      .filter(Boolean)
      .join('\n');

  return (
    <div className="p-4 transition hover:bg-neutral-50/50 dark:hover:bg-white/[0.015]">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
        {/* Left: Order ID + Items */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-extrabold text-[#212121] tabular-nums dark:text-white">
              #{rec.etsy_receipt_id}
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                rec.is_shipped
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : rec.is_paid
                    ? 'bg-[#F1641E]/15 text-[#F1641E]'
                    : 'bg-neutral-200 text-neutral-600 dark:bg-white/10 dark:text-neutral-300'
              }`}
            >
              {rec.is_shipped ? labels.shipped : rec.is_paid ? labels.paid : rec.status || 'Open'}
            </span>
            {rec.is_gift && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                <Gift className="h-3 w-3" />
                {labels.gift}
              </span>
            )}
            {shipments.length > 0 && shipments[0]?.tracking_code && (
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-600 dark:text-sky-300">
                <Truck className="h-3 w-3" />
                {shipments[0].carrier_name ? `${shipments[0].carrier_name}: ` : ''}
                {shipments[0].tracking_code}
              </span>
            )}
            <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
              {fmtDate(rec.receipt_created_at, intlLocale)}
            </span>
          </div>

          {items.length > 0 ? (
            <div className="space-y-2">
              {items.map((it, idx) => (
                <div key={`${rec.id}-it-${idx}`} className="flex items-start gap-2.5">
                  {it.image_url ? (
                    <img
                      src={it.image_url}
                      alt={it.title || 'Item'}
                      className="h-10 w-10 shrink-0 rounded-lg border border-neutral-200 object-cover dark:border-white/10"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-100 text-neutral-400 dark:border-white/10 dark:bg-white/5">
                      <Package className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {it.listing_id ? (
                        <button
                          type="button"
                          onClick={() => onAnalyzeListing(String(it.listing_id))}
                          className="line-clamp-1 text-left text-xs font-semibold text-[#212121] hover:text-[#F1641E] hover:underline dark:text-white"
                        >
                          {it.title || `Listing #${it.listing_id}`}
                        </button>
                      ) : (
                        <span className="line-clamp-1 text-xs font-semibold text-[#212121] dark:text-white">
                          {it.title || 'Etsy Item'}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                      <span className="font-mono font-bold text-neutral-700 dark:text-neutral-200">
                        {it.quantity || 1}x
                      </span>
                      {typeof it.price === 'number' && it.price > 0 && (
                        <span className="font-mono">· {fmtCurrency(it.price, recCurrency, intlLocale)}</span>
                      )}
                      {it.is_digital && (
                        <span className="rounded bg-sky-500/15 px-1.5 py-0.2 text-[10px] font-bold text-sky-600 dark:text-sky-300">
                          Digital
                        </span>
                      )}
                      {it.sku && <span className="font-mono">SKU: {it.sku}</span>}
                    </div>
                    {Array.isArray(it.variations) && it.variations.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {it.variations.map((v, vi) => {
                          const lbl = [v.formatted_name || v.name, v.formatted_value || v.value]
                            .filter(Boolean)
                            .join(': ');
                          if (!lbl) return null;
                          return (
                            <span
                              key={vi}
                              className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] text-neutral-600 dark:bg-white/10 dark:text-neutral-300"
                            >
                              {lbl}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-neutral-500">{rec.items_count}x items</p>
          )}
        </div>

        {/* Right: Buyer + Total + Expand Toggle */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-neutral-100 pt-2.5 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0 dark:border-white/5">
          <div className="text-left lg:text-right">
            <p className="font-mono text-base font-extrabold text-[#212121] tabular-nums dark:text-white">
              {fmtCurrency(Number(rec.grandtotal_amount || 0), recCurrency, intlLocale)}
            </p>
            <p className="text-[11px] font-medium text-neutral-700 dark:text-neutral-200">
              {rec.buyer_name || '—'}
            </p>
            {locationLine && (
              <p className="font-mono text-[10px] text-neutral-500">{locationLine}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onToggle}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-bold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {expanded ? labels.hide : labels.details}
          </button>
        </div>
      </div>

      {/* Expanded Full 0019 Details Panel */}
      {expanded && (
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-xs md:grid-cols-3 dark:border-white/10 dark:bg-white/[0.02]">
          {/* Address & Buyer */}
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#212121] dark:text-white">
              <MapPin className="h-3.5 w-3.5 text-[#F1641E]" />
              {labels.address}
            </p>
            <p className="font-medium text-neutral-800 dark:text-neutral-200">
              {rec.buyer_name || '—'}
            </p>
            {rec.buyer_email && (
              <p className="font-mono text-[11px] text-neutral-500">{rec.buyer_email}</p>
            )}
            <p className="whitespace-pre-line text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-300">
              {fullAddress || '—'}
            </p>
          </div>

          {/* Shipments & Tracking */}
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#212121] dark:text-white">
              <Truck className="h-3.5 w-3.5 text-[#F1641E]" />
              {labels.tracking}
            </p>
            {shipments.length === 0 ? (
              <p className="text-[11px] text-neutral-500">—</p>
            ) : (
              <div className="space-y-2">
                {shipments.map((sh, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-neutral-200/70 bg-white p-2 text-[11px] dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <p className="font-bold text-[#212121] dark:text-white">
                      {sh.carrier_name || 'Carrier'} {sh.mail_class ? `· ${sh.mail_class}` : ''}
                    </p>
                    {sh.tracking_code && (
                      <p className="font-mono text-neutral-600 dark:text-neutral-300">
                        {sh.tracking_code}
                      </p>
                    )}
                    {sh.current_step && <p className="text-[10px] text-emerald-500">{sh.current_step}</p>}
                    {sh.tracking_url && sh.tracking_url.startsWith('https://') && (
                      <a
                        href={sh.tracking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 font-semibold text-[#F1641E] hover:underline"
                      >
                        Track <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment, Taxes, Discount, Refunds */}
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#212121] dark:text-white">
              <Wallet className="h-3.5 w-3.5 text-[#F1641E]" />
              {labels.payment}
            </p>
            <div className="space-y-1 font-mono text-[11px] tabular-nums">
              {rec.payment_method && (
                <div className="flex justify-between text-neutral-500">
                  <span>Method</span>
                  <span className="uppercase text-neutral-700 dark:text-neutral-200">{rec.payment_method}</span>
                </div>
              )}
              {rec.subtotal_amount != null && (
                <div className="flex justify-between text-neutral-500">
                  <span>Subtotal</span>
                  <span>{fmtCurrency(Number(rec.subtotal_amount), recCurrency, intlLocale)}</span>
                </div>
              )}
              {Number(rec.total_shipping_cost || 0) > 0 && (
                <div className="flex justify-between text-neutral-500">
                  <span>Shipping</span>
                  <span>{fmtCurrency(Number(rec.total_shipping_cost), recCurrency, intlLocale)}</span>
                </div>
              )}
              {Number(rec.total_tax_cost || 0) > 0 && (
                <div className="flex justify-between text-neutral-500">
                  <span>Tax</span>
                  <span>{fmtCurrency(Number(rec.total_tax_cost), recCurrency, intlLocale)}</span>
                </div>
              )}
              {Number(rec.total_vat_cost || 0) > 0 && (
                <div className="flex justify-between text-neutral-500">
                  <span>VAT</span>
                  <span>{fmtCurrency(Number(rec.total_vat_cost), recCurrency, intlLocale)}</span>
                </div>
              )}
              {Number(rec.gift_wrap_price || 0) > 0 && (
                <div className="flex justify-between text-neutral-500">
                  <span>Gift Wrap</span>
                  <span>{fmtCurrency(Number(rec.gift_wrap_price), recCurrency, intlLocale)}</span>
                </div>
              )}
              {Number(rec.discount_amount || 0) > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount</span>
                  <span>-{fmtCurrency(Number(rec.discount_amount), recCurrency, intlLocale)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-neutral-200 pt-1 font-bold text-[#212121] dark:border-white/10 dark:text-white">
                <span>Total</span>
                <span>{fmtCurrency(Number(rec.grandtotal_amount || 0), recCurrency, intlLocale)}</span>
              </div>
            </div>
            {refunds.length > 0 && (
              <p className="pt-1 text-[11px] font-semibold text-rose-500">
                {labels.refunds}: {refunds.length}
              </p>
            )}
          </div>

          {/* Notes Strip */}
          {(rec.message_from_buyer || rec.message_from_seller || rec.gift_message) && (
            <div className="space-y-1.5 border-t border-neutral-200 pt-3 md:col-span-3 dark:border-white/10">
              {rec.message_from_buyer && (
                <p className="rounded-lg bg-white px-3 py-2 text-[11px] text-neutral-700 dark:bg-white/[0.04] dark:text-neutral-200">
                  <strong className="text-[#F1641E]">{labels.buyerNote}: </strong>
                  {rec.message_from_buyer}
                </p>
              )}
              {rec.message_from_seller && (
                <p className="rounded-lg bg-white px-3 py-2 text-[11px] text-neutral-700 dark:bg-white/[0.04] dark:text-neutral-200">
                  <strong className="text-emerald-500">{labels.sellerNote}: </strong>
                  {rec.message_from_seller}
                </p>
              )}
              {rec.gift_message && (
                <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                  <strong>{labels.giftNote}: </strong>
                  {rec.gift_message}
                  {rec.gift_sender ? ` — ${rec.gift_sender}` : ''}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ListingCard({
  item,
  shopCurr,
  intlLocale,
  analyzeLabel,
  tagsOpen,
  onToggleTags,
  onAnalyzeListing,
}: {
  item: EtsyShopListingItem;
  shopCurr: string;
  intlLocale: string;
  analyzeLabel: string;
  tagsOpen: boolean;
  onToggleTags: () => void;
  onAnalyzeListing: (id: string) => void;
}) {
  const tags = Array.isArray(item.tags) ? item.tags : [];
  const favRate = item.views > 0 ? (item.num_favorers / item.views) * 100 : 0;
  const st = (item.state || 'active').toLowerCase();

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50/60 p-3.5 transition hover:border-[#F1641E]/50 dark:border-white/10 dark:bg-white/[0.02]">
      <div className="flex gap-3">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            className="h-16 w-16 shrink-0 rounded-lg border border-neutral-200 object-cover dark:border-white/10"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-100 text-neutral-400 dark:border-white/10 dark:bg-white/5">
            <ImageIcon className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                st === 'active'
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : st === 'draft'
                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                    : 'bg-neutral-200 text-neutral-600 dark:bg-white/10 dark:text-neutral-300'
              }`}
            >
              {st}
            </span>
            <span className="rounded bg-neutral-200/80 px-1.5 py-0.5 text-[9px] font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
              {item.is_digital ? 'Digital' : 'Physical'}
            </span>
            <span className="ml-auto font-mono text-[10px] text-neutral-500">
              Qty: {item.quantity ?? 0}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onAnalyzeListing(String(item.listing_id))}
            className="mt-1 line-clamp-2 text-left text-xs font-bold text-[#212121] hover:text-[#F1641E] hover:underline dark:text-white"
          >
            {item.title}
          </button>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
            <span className="font-mono font-extrabold text-[#F1641E]">
              {fmtCurrency(Number(item.price || 0), item.currency_code || shopCurr, intlLocale)}
            </span>
            <span className="inline-flex items-center gap-0.5 text-neutral-500">
              <Eye className="h-3 w-3" /> {fmtInt(item.views || 0, intlLocale)}
            </span>
            <span className="inline-flex items-center gap-0.5 text-neutral-500">
              <Heart className="h-3 w-3" /> {fmtInt(item.num_favorers || 0, intlLocale)}
              {favRate > 0 ? ` (${favRate.toFixed(1)}%)` : ''}
            </span>
          </div>
        </div>
      </div>

      {tagsOpen && tags.length > 0 && (
        <div className="flex flex-wrap gap-1 border-t border-neutral-200/70 pt-2 dark:border-white/10">
          {tags.map((tg, i) => (
            <span
              key={`${tg}-${i}`}
              className="rounded bg-white px-1.5 py-0.5 text-[10px] text-neutral-700 ring-1 ring-neutral-200 dark:bg-white/[0.06] dark:text-neutral-200 dark:ring-white/10"
            >
              {tg}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-neutral-200/70 pt-2 text-[11px] dark:border-white/10">
        <button
          type="button"
          onClick={onToggleTags}
          disabled={tags.length === 0}
          className={`font-mono font-semibold ${
            tags.length >= 13
              ? 'text-emerald-600 dark:text-emerald-400'
              : tags.length > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-neutral-400'
          }`}
        >
          {tags.length}/13 tags {tags.length > 0 ? (tagsOpen ? '▲' : '▼') : ''}
        </button>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onAnalyzeListing(String(item.listing_id))}
            className="font-bold text-[#F1641E] hover:underline"
          >
            {analyzeLabel}
          </button>
          <a
            href={item.url || `https://www.etsy.com/listing/${item.listing_id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-400 hover:text-[#212121] dark:hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
