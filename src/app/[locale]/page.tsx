import type { Metadata } from 'next';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { getFoundingSeatStats } from '@/lib/seats';
import { buildPublicMetadata } from '@/lib/seo';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import { getSessionProfile } from '@/lib/auth/guards';
import { getActiveLandingPreset } from '@/lib/settings/landing.server';
import type { LandingPresetKey } from '@/lib/settings/landing';
import { EtsyReviewLandingView } from '@/components/landing/EtsyReviewLandingView';
import { AggressiveLandingView } from '@/components/landing/AggressiveLandingView';
import { AcademyLandingView } from '@/components/landing/AcademyLandingView';
import { IndonesiaLandingView } from '@/components/landing/IndonesiaLandingView';

export const dynamic = 'force-dynamic';

const PRESET_META: Record<
  LandingPresetKey,
  Record<'en' | 'tr' | 'id', { title: string; description: string }>
> = {
  etsy_review: {
    en: {
      title: 'Podsy Pro – Etsy Seller Operations, Personalization Studios & Free Training',
      description:
        'A focused workspace for independent Etsy sellers featuring the 365-Day Seller App, 28+ buyer personalization design studios, upcoming Print-on-Demand fulfillment, and complimentary training.',
    },
    tr: {
      title: 'Podsy Pro – Etsy Satıcı Uygulaması, Kişiselleştirme Araçları ve Ücretsiz Eğitim',
      description:
        'Bağımsız Etsy satıcıları için 365 Gün Satıcı Uygulaması, kişiselleştirme tasarım stüdyoları, yakında açılacak Print-on-Demand baskı hizmeti ve ücretsiz eğitim & danışmanlık.',
    },
    id: {
      title: 'Podsy Pro – Aplikasi Operasional Penjual Etsy, Studio Personalisasi & Edukasi Gratis',
      description:
        'Ruang kerja praktis untuk penjual Etsy: Aplikasi 365 Hari, 28+ studio personalisasi pembeli, layanan Print-on-Demand segera hadir, serta edukasi & konsultasi gratis.',
    },
  },
  aggressive: {
    en: {
      title: 'Podsy Pro – Automated Etsy Store System & 365-Day App',
      description:
        'Start from zero with the 365-Day Guided App, 30+ product generator apps, 100 winning niches, and Listing Wizard. Strictly 100 founding seats.',
    },
    tr: {
      title: 'Podsy Pro – 365 Günlük Uygulama ve Dijital Mağaza Sistemi',
      description:
        'Sıfır bilgiyle 365 günlük rehber uygulama, 30+ ürün üretici uygulama, 100 kazanan niş ve Listing Wizard ile başlayın. İlk 100 kurucu kontenjan.',
    },
    id: {
      title: 'Podsy Pro – Aplikasi 365 Hari & Sistem Toko Digital',
      description:
        'Mulai dari nol dengan Aplikasi 365 Hari, 30+ aplikasi pembuat produk, 100 niche terbukti, dan Listing Wizard. Khusus 100 kursi pendiri.',
    },
  },
  academy: {
    en: {
      title: 'Podsy Pro Academy – Step-by-Step Etsy Video Curriculum & Certificate',
      description:
        'Learn Etsy storefront foundations, buyer personalization design labs, SEO pricing fundamentals, and 365-day daily routines with a Digital Art House Certificate of Participation.',
    },
    tr: {
      title: 'Podsy Pro Akademi – Adım Adım Etsy Eğitim Müfredatı ve Sertifika',
      description:
        'Sıfırdan mağaza kurulumu, kişiselleştirme tasarım laboratuvarları, SEO ve fiyatlandırma dersleri ile 365 günlük çalışma programı ve Katılım Sertifikası.',
    },
    id: {
      title: 'Podsy Pro Academy – Kurikulum Video Etsy & Sertifikat Resmi',
      description:
        'Pelajari fondasi toko Etsy, lab desain personalisasi, optimasi pencarian, dan rutinitas 365 hari dengan Certificate of Participation.',
    },
  },
  indonesia: {
    en: {
      title: 'Podsy Pro Indonesia – Build a USD Etsy Shop from Home (IDR Ready)',
      description:
        'Built for Indonesian creators: 365-Day guided app, 28+ browser design studios, upcoming global POD fulfillment, and local IDR payments via GoPay, ShopeePay & QRIS.',
    },
    tr: {
      title: 'Podsy Pro Endonezya – Evden Global Etsy Mağazası & IDR Ödeme',
      description:
        'Evden global Etsy mağazası kurmak için 365 günlük asistan, tasarım stüdyoları, GoPay/ShopeePay/QRIS yerel ödeme ve Rupiah (IDR) kâr hesaplama.',
    },
    id: {
      title: 'Podsy Pro Indonesia – Bangun Toko Etsy USD dari Rumah (GoPay & QRIS)',
      description:
        'Khusus kreator Indonesia: Aplikasi Harian 365 Hari, 28+ studio desain siap cetak, Print-on-Demand segera hadir, dan pembayaran lokal IDR via GoPay, ShopeePay & QRIS.',
    },
  },
};

function toUiLocale(locale: string): 'en' | 'tr' | 'id' {
  if (locale === 'tr' || locale === 'id') return locale;
  return 'en';
}

function isLandingPresetKey(value: string | undefined): value is LandingPresetKey {
  return (
    value === 'etsy_review' ||
    value === 'aggressive' ||
    value === 'academy' ||
    value === 'indonesia'
  );
}

async function resolvePresetForRequest(previewParam?: string): Promise<LandingPresetKey> {
  if (isLandingPresetKey(previewParam)) {
    const session = await getSessionProfile();
    if (session?.profile?.role === 'admin') {
      return previewParam;
    }
  }
  return getActiveLandingPreset();
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ lp?: string }>;
}): Promise<Metadata> {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  const uiLocale = toUiLocale(locale);
  const preset = await resolvePresetForRequest(resolvedSearch?.lp);
  const copy = PRESET_META[preset][uiLocale];

  return buildPublicMetadata({
    locale: uiLocale,
    subPath: '',
    title: copy.title,
    description: copy.description,
    type: 'website',
  });
}

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ lp?: string }>;
}) {
  const [{ locale }, resolvedSearch] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const uiLocale = toUiLocale(locale);
  const preset = await resolvePresetForRequest(resolvedSearch?.lp);

  if (preset === 'aggressive') {
    const [messages, seatStats, geoPricing] = await Promise.all([
      getMessages(),
      getFoundingSeatStats(),
      getVisitorGeoPricing(uiLocale),
    ]);
    return (
      <AggressiveLandingView
        locale={uiLocale}
        rawLandingMessages={messages.landing}
        seatStats={seatStats}
        geoPricing={geoPricing}
      />
    );
  }

  if (preset === 'academy') {
    return <AcademyLandingView locale={uiLocale} />;
  }

  if (preset === 'indonesia') {
    const geoPricing = await getVisitorGeoPricing(uiLocale);
    return <IndonesiaLandingView locale={uiLocale} geoPricing={geoPricing} />;
  }

  return <EtsyReviewLandingView locale={uiLocale} />;
}
