'use client';

import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Heart,
  Image as ImageIcon,
  Layers,
  Loader2,
  MessageSquare,
  Package,
  Palette,
  Play,
  Sparkles,
  Star,
  Store,
  Tag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsySearchListing } from '@/components/etsy/EtsyShellTypes';
import { EtsyProfitCalculator } from '@/components/etsy/EtsyProfitCalculator';

interface EtsyListingDetailViewProps {
  listing: EtsySearchListing;
  loadingFull?: boolean;
  locale: EtsyCopyLocale;
  intlLocale: string;
  isListingFavorited: boolean;
  isShopFavorited: boolean;
  favoriteTagSet: Set<string>;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onBack: () => void;
  onToggleFavoriteListing: () => void;
  onToggleFavoriteShop: () => void;
  onToggleFavoriteTag: (tag: string) => void;
  onSearchTag: (tag: string) => void;
  onOpenShop: (shopName: string) => void;
  onSendToPipeline: () => void;
  onCloneAi: () => void;
  onAuditSeoAi: () => void;
  pipelineBtnLabel: string;
}

const LABELS = {
  en: {
    back: 'Back to results',
    loadingMore: 'Loading full listing details...',
    followListing: 'Save to Favorites',
    followingListing: 'Saved in Favorites',
    followShop: 'Follow Shop',
    followingShop: 'Following Shop',
    openEtsy: 'Open on Etsy',
    cloneAi: 'Clone in PodsyPro AI',
    auditAi: 'SEO Audit',
    views: 'Views',
    favorites: 'Favorites',
    favRate: 'Fav / View Rate',
    viewsPerDay: 'Views / Day',
    stock: 'Stock',
    age: 'Listing Age',
    days: 'days',
    videoBadge: 'Video Included',
    digital: 'Digital Download',
    physical: 'Physical Product',
    tagsTitle: 'SEO Tags',
    copyAll: 'Copy All',
    copied: 'Copied',
    tagClickHint: 'Click a tag to analyze it, or tap the heart to save it.',
    detailsTitle: 'Listing Details & Attributes',
    listingId: 'Listing ID',
    format: 'Format',
    whoMade: 'Who Made It',
    whenMade: 'When Made',
    processing: 'Processing Time',
    category: 'Category ID',
    created: 'Created',
    updated: 'Last Updated',
    customizable: 'Customizable',
    personalizable: 'Personalizable',
    variations: 'Has Variations',
    autoRenew: 'Auto Renew',
    yes: 'Yes',
    no: 'No',
    materialsTitle: 'Materials',
    descriptionTitle: 'Full Description',
    copyDesc: 'Copy Description',
    showLess: 'Show less',
    showMore: 'Show full description',
    noDesc: 'No description provided for this listing.',
    shopTitle: 'Seller Shop',
    inspectShop: 'Inspect Shop',
    sales: 'Sales',
    activeListings: 'Active',
    reviews: 'reviews',
    colorPalette: 'Image Palette & Specs',
    altText: 'Alt Text',
    watchVideo: 'Watch Listing Video',
    propertiesTitle: 'Structured Attributes',
    shippingTitle: 'Shipping Profile',
    origin: 'Origin',
    variationImages: 'Variation Images',
    translationsTitle: 'Translations',
    reviewsTitle: 'Customer Reviews',
    withPhoto: 'with photo',
    noReviews: 'No reviews retrieved for this listing yet.',
  },
  tr: {
    back: 'Sonuçlara Dön',
    loadingMore: 'Tüm ürün detayları yükleniyor...',
    followListing: 'Favorilere Ekle',
    followingListing: 'Favorilerde',
    followShop: 'Mağazayı Takip Et',
    followingShop: 'Takip Ediliyor',
    openEtsy: 'Etsy’de Aç',
    cloneAi: 'PodsyPro AI ile Klonla',
    auditAi: 'SEO Denetimi',
    views: 'Görüntülenme',
    favorites: 'Favori',
    favRate: 'Favori / Gör. Oranı',
    viewsPerDay: 'Günlük Ort. Gör.',
    stock: 'Stok',
    age: 'İlan Yaşı',
    days: 'gün',
    videoBadge: 'Video Var',
    digital: 'Dijital İndirme',
    physical: 'Fiziksel Ürün',
    tagsTitle: 'SEO Etiketleri',
    copyAll: 'Tümünü Kopyala',
    copied: 'Kopyalandı',
    tagClickHint: 'Etiketi analiz etmek için üstüne, kaydetmek için kalbe tıklayın.',
    detailsTitle: 'Ürün Detayları ve Özellikleri',
    listingId: 'İlan ID',
    format: 'Ürün Tipi',
    whoMade: 'Üretici',
    whenMade: 'Üretim Dönemi',
    processing: 'Hazırlık Süresi',
    category: 'Kategori ID',
    created: 'Oluşturulma',
    updated: 'Son Güncelleme',
    customizable: 'Özelleştirilebilir',
    personalizable: 'Kişiselleştirilebilir',
    variations: 'Varyasyon',
    autoRenew: 'Oto Yenileme',
    yes: 'Evet',
    no: 'Hayır',
    materialsTitle: 'Materyaller',
    descriptionTitle: 'Tam Ürün Açıklaması',
    copyDesc: 'Açıklamayı Kopyala',
    showLess: 'Daha az göster',
    showMore: 'Tüm açıklamayı göster',
    noDesc: 'Bu ilan için açıklama bulunmuyor.',
    shopTitle: 'Satıcı Mağazası',
    inspectShop: 'Mağazayı İncele',
    sales: 'Satış',
    activeListings: 'Aktif İlan',
    reviews: 'yorum',
    colorPalette: 'Görsel Renk Paleti ve Teknik Veri',
    altText: 'Alt Metin',
    watchVideo: 'Ürün Videosunu İzle',
    propertiesTitle: 'Ürün Özellikleri (Attributes)',
    shippingTitle: 'Kargo Profili',
    origin: 'Çıkış Ülkesi',
    variationImages: 'Varyasyon Görseli',
    translationsTitle: 'Dil Çevirileri',
    reviewsTitle: 'Müşteri Yorumları',
    withPhoto: 'fotoğraflı',
    noReviews: 'Bu ilan için henüz yorum bulunmuyor.',
  },
  id: {
    back: 'Kembali ke hasil',
    loadingMore: 'Memuat detail lengkap produk...',
    followListing: 'Simpan ke Favorit',
    followingListing: 'Tersimpan',
    followShop: 'Ikuti Toko',
    followingShop: 'Mengikuti',
    openEtsy: 'Buka di Etsy',
    cloneAi: 'Kloning di PodsyPro AI',
    auditAi: 'Audit SEO',
    views: 'Tayangan',
    favorites: 'Favorit',
    favRate: 'Rasio Fav / Tay.',
    viewsPerDay: 'Tayangan / Hari',
    stock: 'Stok',
    age: 'Usia Listing',
    days: 'hari',
    videoBadge: 'Ada Video',
    digital: 'Unduhan Digital',
    physical: 'Produk Fisik',
    tagsTitle: 'Tag SEO',
    copyAll: 'Salin Semua',
    copied: 'Disalin',
    tagClickHint: 'Klik tag untuk menganalisis, atau ikon hati untuk menyimpan.',
    detailsTitle: 'Detail & Atribut Produk',
    listingId: 'ID Listing',
    format: 'Format',
    whoMade: 'Pembuat',
    whenMade: 'Waktu Produksi',
    processing: 'Waktu Proses',
    category: 'ID Kategori',
    created: 'Dibuat',
    updated: 'Diperbarui',
    customizable: 'Dapat Disesuaikan',
    personalizable: 'Personalisasi',
    variations: 'Variasi',
    autoRenew: 'Perpanjang Otomatis',
    yes: 'Ya',
    no: 'Tidak',
    materialsTitle: 'Material',
    descriptionTitle: 'Deskripsi Lengkap',
    copyDesc: 'Salin Deskripsi',
    showLess: 'Sembunyikan',
    showMore: 'Lihat deskripsi lengkap',
    noDesc: 'Tidak ada deskripsi untuk produk ini.',
    shopTitle: 'Toko Penjual',
    inspectShop: 'Lihat Toko',
    sales: 'Penjualan',
    activeListings: 'Aktif',
    reviews: 'ulasan',
    colorPalette: 'Palet Warna & Spesifikasi Gambar',
    altText: 'Teks Alt',
    watchVideo: 'Tonton Video Produk',
    propertiesTitle: 'Atribut Terstruktur',
    shippingTitle: 'Profil Pengiriman',
    origin: 'Asal',
    variationImages: 'Gambar Variasi',
    translationsTitle: 'Terjemahan',
    reviewsTitle: 'Ulasan Pelanggan',
    withPhoto: 'dengan foto',
    noReviews: 'Belum ada ulasan untuk produk ini.',
  },
} as const;

function safeExternalUrl(raw?: string | null): string {
  if (!raw) return '#';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    return '#';
  }
  return '#';
}

export function EtsyListingDetailView({
  listing,
  loadingFull = false,
  locale,
  intlLocale,
  isListingFavorited,
  isShopFavorited,
  favoriteTagSet,
  copiedKey,
  onCopy,
  onBack,
  onToggleFavoriteListing,
  onToggleFavoriteShop,
  onToggleFavoriteTag,
  onSearchTag,
  onOpenShop,
  onSendToPipeline,
  onCloneAi,
  onAuditSeoAi,
  pipelineBtnLabel,
}: EtsyListingDetailViewProps) {
  const t = LABELS[locale];
  const gallery =
    listing.images && listing.images.length > 0
      ? listing.images
      : listing.image_url
        ? [{ url_full: listing.image_url, url_570: listing.image_url, url_thumb: listing.image_url }]
        : [];

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [descExpanded, setDescExpanded] = useState(false);

  useEffect(() => {
    setSelectedImageIdx(0);
    setDescExpanded(false);
  }, [listing.listing_id]);

  const activeImage = gallery[selectedImageIdx] || gallery[0] || null;
  const isDigital =
    Boolean(listing.is_digital) ||
    listing.listing_type === 'download' ||
    listing.listing_type === 'digital';

  const fmtInt = (n: number) =>
    new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 0 }).format(n);

  const fmtUnixDate = (ts?: number | null) => {
    if (!ts || !Number.isFinite(ts) || ts <= 0) return '—';
    try {
      return new Intl.DateTimeFormat(intlLocale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(ts * 1000));
    } catch {
      return '—';
    }
  };

  const favRate =
    typeof listing.fav_rate === 'number'
      ? listing.fav_rate
      : listing.views > 0
        ? Math.round((listing.num_favorers / listing.views) * 10000) / 100
        : 0;

  const processingText =
    listing.processing_min || listing.processing_max
      ? `${listing.processing_min ?? listing.processing_max}–${listing.processing_max ?? listing.processing_min} ${t.days}`
      : '—';

  const desc = (listing.description || '').trim();
  const isLongDesc = desc.length > 520;
  const shownDesc = descExpanded || !isLongDesc ? desc : `${desc.slice(0, 520)}...`;

  const formatWhoMade = (val?: string | null) => {
    if (!val) return '—';
    return val.replaceAll('_', ' ');
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Back + Loading + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.back}</span>
          </button>

          {loadingFull && (
            <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F1641E]" />
              <span>{t.loadingMore}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleFavoriteListing}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
              isListingFavorited
                ? 'border-[#F1641E] bg-[#F1641E] text-white'
                : 'border-neutral-300 bg-white text-[#212121] hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/15 dark:bg-[#151518] dark:text-neutral-200'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isListingFavorited ? 'fill-current' : ''}`} />
            <span>{isListingFavorited ? t.followingListing : t.followListing}</span>
          </button>
          <a
            href={safeExternalUrl(listing.url)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{t.openEtsy}</span>
          </a>
        </div>
      </div>

      {/* Main Rich Product Card */}
      <div className="grid grid-cols-1 gap-6 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 lg:grid-cols-12 dark:border-white/10 dark:bg-[#151518]">
        {/* Left: Image Gallery */}
        <div className="space-y-3 lg:col-span-5">
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 dark:border-white/10 dark:bg-white/[0.04]">
            {activeImage ? (
              <img
                src={activeImage.url_full || activeImage.url_570}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                No Image
              </div>
            )}
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${
                  isDigital
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#212121]/85 text-white'
                }`}
              >
                {isDigital ? <Download className="h-3 w-3" /> : <Package className="h-3 w-3" />}
                <span>{isDigital ? t.digital : t.physical}</span>
              </span>
              {listing.videos && listing.videos.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F1641E] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                  <Play className="h-3 w-3 fill-current" />
                  <span>{t.videoBadge}</span>
                </span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="absolute right-3 bottom-3 rounded-full bg-black/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                {selectedImageIdx + 1} / {gallery.length}
              </div>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {gallery.slice(0, 10).map((img, idx) => (
                <button
                  key={`${img.url_thumb}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`aspect-square overflow-hidden rounded-lg border-2 transition ${
                    selectedImageIdx === idx
                      ? 'border-[#F1641E]'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url_thumb || img.url_570}
                    alt={`${listing.title} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Active Image Specs + Dominant Color Palette */}
          {(activeImage?.width || activeImage?.hex_code || activeImage?.alt_text || gallery.some((g) => g.hex_code)) && (
            <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 text-[11px] dark:border-white/10 dark:bg-white/[0.03]">
              <div className="mb-2 flex items-center justify-between gap-2 text-neutral-500">
                <span className="inline-flex items-center gap-1 font-semibold uppercase">
                  <Palette className="h-3.5 w-3.5 text-[#F1641E]" />
                  <span>{t.colorPalette}</span>
                </span>
                {activeImage?.width && activeImage?.height && (
                  <span className="font-mono text-[10px]">
                    {activeImage.width}×{activeImage.height}px
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {gallery
                  .filter((g) => Boolean(g.hex_code))
                  .slice(0, 10)
                  .map((g, i) => (
                    <span
                      key={`${g.hex_code}-${i}`}
                      title={g.hex_code || ''}
                      className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-neutral-700 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-sm border border-black/10"
                        style={{ backgroundColor: g.hex_code || undefined }}
                      />
                      <span>{g.hex_code}</span>
                    </span>
                  ))}
              </div>
              {activeImage?.alt_text && (
                <p className="mt-2 line-clamp-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                    {t.altText}:{' '}
                  </span>
                  {activeImage.alt_text}
                </p>
              )}
            </div>
          )}

          {/* Direct Video Link when available */}
          {listing.videos && listing.videos.some((v) => Boolean(v.video_url)) && (
            <a
              href={safeExternalUrl(listing.videos.find((v) => v.video_url)?.video_url)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border border-[#F1641E]/40 bg-[#FFF1EB] px-3 py-2 text-xs font-semibold text-[#D95314] transition hover:bg-[#F1641E] hover:text-white dark:bg-[#F1641E]/10 dark:text-[#FF9B6B] dark:hover:bg-[#F1641E] dark:hover:text-white"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{t.watchVideo}</span>
            </a>
          )}
        </div>

        {/* Right: Title, KPIs, Shop, Actions, Tags */}
        <div className="space-y-5 lg:col-span-7">
          <div className="flex flex-col justify-between gap-3 border-b border-neutral-200 pb-4 sm:flex-row sm:items-start dark:border-white/10">
            <div className="space-y-1.5">
              <div className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                #{listing.listing_id}
                {listing.state ? ` · ${listing.state.toUpperCase()}` : ''}
                {listing.title_length ? ` · ${listing.title_length}/140` : ''}
              </div>
              <h2 className="font-display text-lg font-bold leading-snug text-[#212121] sm:text-xl dark:text-white">
                {listing.title}
              </h2>
            </div>

            <div className="shrink-0 font-mono text-2xl font-extrabold text-[#F1641E] tabular-nums">
              {listing.currency_code} {listing.price.toFixed(2)}
            </div>
          </div>

          {/* 6-KPI Metric Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                <Eye className="h-3.5 w-3.5" />
                <span>{t.views}</span>
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#212121] tabular-nums dark:text-white">
                {fmtInt(listing.views)}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                <Heart className="h-3.5 w-3.5 text-[#F1641E]" />
                <span>{t.favorites}</span>
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#212121] tabular-nums dark:text-white">
                {fmtInt(listing.num_favorers)}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                <span>{t.favRate}</span>
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                {favRate.toFixed(2)}%
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                <Layers className="h-3.5 w-3.5" />
                <span>{t.viewsPerDay}</span>
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[#212121] tabular-nums dark:text-white">
                {listing.views_per_day != null ? listing.views_per_day.toFixed(1) : '—'}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                <Package className="h-3.5 w-3.5" />
                <span>{t.stock}</span>
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[#212121] tabular-nums dark:text-white">
                {fmtInt(listing.quantity)}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                <Calendar className="h-3.5 w-3.5" />
                <span>{t.age}</span>
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[#212121] tabular-nums dark:text-white">
                {listing.listing_age_days != null
                  ? `${fmtInt(listing.listing_age_days)} ${t.days}`
                  : '—'}
              </div>
            </div>
          </div>

          {/* Shop Card */}
          {listing.shop_name && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center gap-3">
                {listing.shop_icon_url ? (
                  <img
                    src={listing.shop_icon_url}
                    alt={listing.shop_name}
                    className="h-10 w-10 rounded-lg border border-neutral-200 object-cover dark:border-white/10"
                  />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
                    <Store className="h-5 w-5" />
                  </span>
                )}
                <div>
                  <div className="text-xs font-bold text-[#212121] dark:text-white">
                    {listing.shop_name}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                    {listing.shop_sales != null && (
                      <span>
                        {fmtInt(listing.shop_sales)} {t.sales}
                      </span>
                    )}
                    {listing.shop_active_listings != null && (
                      <span>
                        · {fmtInt(listing.shop_active_listings)} {t.activeListings}
                      </span>
                    )}
                    {listing.shop_review_average != null && listing.shop_review_average > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        · <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        {listing.shop_review_average.toFixed(1)}
                        {listing.shop_review_count ? ` (${fmtInt(listing.shop_review_count)})` : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleFavoriteShop}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                    isShopFavorited
                      ? 'border-[#F1641E] bg-[#F1641E] text-white'
                      : 'border-neutral-300 bg-white text-neutral-700 hover:border-[#F1641E] dark:border-white/15 dark:bg-[#151518] dark:text-neutral-200'
                  }`}
                >
                  <Bookmark className={`h-3 w-3 ${isShopFavorited ? 'fill-current' : ''}`} />
                  <span>{isShopFavorited ? t.followingShop : t.followShop}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenShop(listing.shop_name!)}
                  className="rounded-full bg-[#212121] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-[#111113]"
                >
                  {t.inspectShop}
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSendToPipeline}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F1641E] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#D95314]"
            >
              <span>{pipelineBtnLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onCloneAi}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#212121] px-4 py-2 text-xs font-bold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-[#111113]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
              <span>{t.cloneAi}</span>
            </button>
            <button
              type="button"
              onClick={onAuditSeoAi}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/15 dark:text-neutral-200"
            >
              <span>{t.auditAi}</span>
            </button>
          </div>

          {/* All SEO Tags with Search + Favorite Heart */}
          {listing.tags.length > 0 && (
            <div className="space-y-2 border-t border-neutral-200 pt-4 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase">
                  <Tag className="h-3.5 w-3.5 text-[#F1641E]" />
                  <span>
                    {t.tagsTitle} ({listing.tags.length}/13)
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onCopy('selectedTags', listing.tags.join(', '))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F1641E]"
                >
                  {copiedKey === 'selectedTags' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === 'selectedTags' ? t.copied : t.copyAll}</span>
                </button>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{t.tagClickHint}</p>
              <div className="flex flex-wrap gap-1.5">
                {listing.tags.map((tag) => {
                  const isFavTag = favoriteTagSet.has(`keyword:${tag.toLowerCase()}`);
                  return (
                    <div
                      key={tag}
                      className={`inline-flex items-center overflow-hidden rounded-lg border text-[11px] font-medium transition ${
                        isFavTag
                          ? 'border-[#F1641E] bg-[#FFF1EB] text-[#D95314] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                          : 'border-neutral-200 bg-[#F5F5F5] text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSearchTag(tag)}
                        className="px-2.5 py-1 hover:text-[#F1641E]"
                      >
                        {tag}
                        <span className="ml-1 font-mono text-[10px] text-neutral-400">
                          ({tag.length})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteTag(tag)}
                        aria-label={`Favorite ${tag}`}
                        className={`border-l border-neutral-200/80 px-1.5 py-1 transition hover:text-[#F1641E] dark:border-white/10 ${
                          isFavTag ? 'text-[#F1641E]' : 'text-neutral-400'
                        }`}
                      >
                        <Heart className={`h-3 w-3 ${isFavTag ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Metadata & Full Description Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 lg:col-span-5 dark:border-white/10 dark:bg-[#151518]">
          <h3 className="mb-3 font-display text-sm font-bold text-[#212121] dark:text-white">
            {t.detailsTitle}
          </h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <div>
              <dt className="text-[11px] text-neutral-500">{t.listingId}</dt>
              <dd className="font-mono font-semibold text-[#212121] dark:text-white">
                {listing.listing_id}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.format}</dt>
              <dd className="font-semibold text-[#212121] dark:text-white">
                {isDigital ? t.digital : t.physical}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.created}</dt>
              <dd className="font-medium text-[#212121] dark:text-white">
                {fmtUnixDate(listing.creation_timestamp)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.updated}</dt>
              <dd className="font-medium text-[#212121] dark:text-white">
                {fmtUnixDate(listing.last_modified_timestamp)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.whoMade}</dt>
              <dd className="font-medium capitalize text-[#212121] dark:text-white">
                {formatWhoMade(listing.who_made)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.whenMade}</dt>
              <dd className="font-medium text-[#212121] dark:text-white">
                {formatWhoMade(listing.when_made)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.processing}</dt>
              <dd className="font-medium text-[#212121] dark:text-white">{processingText}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.category}</dt>
              <dd className="font-mono font-medium text-[#212121] dark:text-white">
                {listing.taxonomy_id || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.customizable}</dt>
              <dd className="font-medium text-[#212121] dark:text-white">
                {listing.is_customizable ? t.yes : t.no}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.personalizable}</dt>
              <dd className="font-medium text-[#212121] dark:text-white">
                {listing.is_personalizable ? t.yes : t.no}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.variations}</dt>
              <dd className="font-medium text-[#212121] dark:text-white">
                {listing.has_variations ? t.yes : t.no}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-neutral-500">{t.autoRenew}</dt>
              <dd className="font-medium text-[#212121] dark:text-white">
                {listing.should_auto_renew ? t.yes : t.no}
              </dd>
            </div>
          </dl>

          {listing.materials && listing.materials.length > 0 && (
            <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-white/10">
              <div className="mb-2 text-[11px] font-semibold text-neutral-500 uppercase">
                {t.materialsTitle}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {listing.materials.map((m) => (
                  <span
                    key={m}
                    className="rounded-md bg-[#F5F5F5] px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:bg-white/[0.05] dark:text-neutral-300"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 lg:col-span-7 dark:border-white/10 dark:bg-[#151518]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
              {t.descriptionTitle}
            </h3>
            {desc && (
              <button
                type="button"
                onClick={() => onCopy('selectedDesc', desc)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F1641E]"
              >
                {copiedKey === 'selectedDesc' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedKey === 'selectedDesc' ? t.copied : t.copyDesc}</span>
              </button>
            )}
          </div>
          {desc ? (
            <div className="space-y-3">
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                {shownDesc}
              </p>
              {isLongDesc && (
                <button
                  type="button"
                  onClick={() => setDescExpanded((v) => !v)}
                  className="text-xs font-semibold text-[#F1641E] hover:underline"
                >
                  {descExpanded ? t.showLess : t.showMore}
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-neutral-500">{t.noDesc}</p>
          )}
        </div>
      </div>

      {/* Structured Attributes, Shipping Profile & Translations */}
      {((listing.properties && listing.properties.length > 0) ||
        listing.shipping ||
        (listing.translations && listing.translations.length > 0) ||
        (listing.variation_images && listing.variation_images.length > 0)) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {listing.properties && listing.properties.length > 0 && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 lg:col-span-6 dark:border-white/10 dark:bg-[#151518]">
              <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-[#212121] dark:text-white">
                <Layers className="h-4 w-4 text-[#F1641E]" />
                <span>{t.propertiesTitle}</span>
              </h3>
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {listing.properties.map((prop) => (
                  <div
                    key={`${prop.property_id}-${prop.property_name}`}
                    className="rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <dt className="text-[11px] font-medium text-neutral-500">
                      {prop.property_name}
                      {prop.scale_name ? ` (${prop.scale_name})` : ''}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#212121] dark:text-white">
                      {prop.values.join(', ')}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {(listing.shipping ||
            (listing.variation_images && listing.variation_images.length > 0) ||
            (listing.translations && listing.translations.length > 0)) && (
            <div
              className={`space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518] ${
                listing.properties && listing.properties.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'
              }`}
            >
              {listing.shipping && (
                <div>
                  <h3 className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-[#212121] dark:text-white">
                    <Truck className="h-4 w-4 text-[#F1641E]" />
                    <span>{t.shippingTitle}</span>
                  </h3>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {listing.shipping.title && (
                      <span className="rounded-lg bg-[#F5F5F5] px-2.5 py-1 font-semibold text-[#212121] dark:bg-white/[0.05] dark:text-white">
                        {listing.shipping.title}
                      </span>
                    )}
                    {listing.shipping.origin_country_iso && (
                      <span className="rounded-lg bg-[#F5F5F5] px-2.5 py-1 font-mono text-neutral-700 dark:bg-white/[0.05] dark:text-neutral-300">
                        {t.origin}: {listing.shipping.origin_country_iso}
                      </span>
                    )}
                    {listing.shipping.processing_days_display_label && (
                      <span className="rounded-lg bg-[#F5F5F5] px-2.5 py-1 text-neutral-700 dark:bg-white/[0.05] dark:text-neutral-300">
                        {listing.shipping.processing_days_display_label}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {listing.variation_images && listing.variation_images.length > 0 && (
                <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                  <ImageIcon className="h-4 w-4 text-[#F1641E]" />
                  <span>
                    <strong className="font-mono text-[#212121] dark:text-white">
                      {listing.variation_images.length}
                    </strong>{' '}
                    {t.variationImages}
                  </span>
                </div>
              )}

              {listing.translations && listing.translations.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-[#212121] dark:text-white">
                    <Globe className="h-4 w-4 text-[#F1641E]" />
                    <span>
                      {t.translationsTitle} ({listing.translations.length})
                    </span>
                  </h3>
                  <div className="space-y-2">
                    {listing.translations.slice(0, 6).map((tr) => (
                      <div
                        key={tr.language}
                        className="rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                      >
                        <span className="font-mono text-[10px] font-bold text-[#F1641E] uppercase">
                          {tr.language}
                        </span>
                        {tr.title && (
                          <p className="mt-0.5 line-clamp-1 font-medium text-[#212121] dark:text-white">
                            {tr.title}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Customer Reviews Breakdown & Feed */}
      {listing.reviews && listing.reviews.length > 0 && listing.reviews_summary && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#151518]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#212121] dark:text-white">
              <MessageSquare className="h-4 w-4 text-[#F1641E]" />
              <span>
                {t.reviewsTitle} ({listing.reviews_summary.total})
              </span>
            </h3>
            <div className="flex items-center gap-3 text-xs text-neutral-600 dark:text-neutral-300">
              <span className="inline-flex items-center gap-1 font-mono font-bold text-[#212121] dark:text-white">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                {listing.reviews_summary.average.toFixed(2)}
              </span>
              {listing.reviews_summary.with_photo > 0 && (
                <span>
                  · {listing.reviews_summary.with_photo} {t.withPhoto}
                </span>
              )}
            </div>
          </div>

          <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="space-y-1.5 sm:col-span-5">
              {(['5', '4', '3', '2', '1'] as const).map((starKey) => {
                const count = listing.reviews_summary?.distribution[starKey] || 0;
                const pct =
                  listing.reviews_summary && listing.reviews_summary.total > 0
                    ? Math.round((count / listing.reviews_summary.total) * 100)
                    : 0;
                return (
                  <div key={starKey} className="flex items-center gap-2 text-[11px]">
                    <span className="w-6 font-mono font-semibold text-neutral-600 dark:text-neutral-300">
                      {starKey}★
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono text-neutral-500 tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:col-span-7">
              {listing.reviews.slice(0, 6).map((rev, idx) => (
                <div
                  key={`${rev.transaction_id || rev.created_timestamp || idx}-${idx}`}
                  className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-0.5 text-amber-500">
                      {'★'.repeat(rev.rating)}
                      <span className="text-neutral-300 dark:text-neutral-600">
                        {'★'.repeat(5 - rev.rating)}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-neutral-500">
                      {rev.language ? `${rev.language.toUpperCase()} · ` : ''}
                      {fmtUnixDate(rev.created_timestamp)}
                    </span>
                  </div>
                  {rev.review && (
                    <p className="text-neutral-700 dark:text-neutral-300">{rev.review}</p>
                  )}
                  {rev.image_url_fullxfull && (
                    <img
                      src={safeExternalUrl(rev.image_url_fullxfull)}
                      alt="Buyer review photo"
                      className="mt-2 h-16 w-16 rounded-lg border border-neutral-200 object-cover dark:border-white/10"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Profit Calculator */}
      <EtsyProfitCalculator
        locale={locale}
        initialPriceUsd={listing.price}
        initialLabel={listing.title.slice(0, 60)}
      />
    </div>
  );
}
