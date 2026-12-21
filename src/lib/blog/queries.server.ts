import { createAdminClient } from '@/lib/supabase/admin';
import type { BlogPost } from '@/lib/types';

export const FALLBACK_BLOG_POSTS: BlogPost[] = [
  {
    id: 'starter-1',
    slug: 'etsy-digital-products-300-dpi-guide',
    status: 'published',
    category: 'etsy-seo',
    tags: ['etsy', 'digital-art', '300-dpi', 'wall-art'],
    cover_image_url: null,
    author_name: 'Podsy Pro Editorial',
    reading_minutes: 5,
    title_i18n: {
      en: 'Etsy Digital Wall Art: The Complete 300 DPI Ratio Guide',
      tr: 'Etsy Dijital Tablo Satışı: Eksiksiz 300 DPI ve Oran Rehberi',
      id: 'Seni Dinding Digital Etsy: Panduan Lengkap Rasio 300 DPI',
    },
    excerpt_i18n: {
      en: 'Learn the exact print ratios (2:3, 3:4, 4:5, ISO) buyers expect on Etsy so your digital downloads earn five-star reviews.',
      tr: 'Etsy alıcılarının beklediği 2:3, 3:4, 4:5 ve ISO baskı oranlarını öğrenin; iade talebi olmadan 5 yıldızlı yorumlar alın.',
      id: 'Pelajari rasio cetak standar (2:3, 3:4, 4:5, ISO) agar produk digital Anda mendapat ulasan bintang lima.',
    },
    content_i18n: {
      en: '## Why Print Ratios Matter More Than Ever\n\nDigital art buyers on Etsy expect instant downloads that fit standard frame sizes without cropping.\n\n## The 5 Essential Files to Include\n\n- **2:3 Ratio** — Fits 4x6, 8x12, 12x18, 16x24, and 24x36 inches\n- **3:4 Ratio** — Fits 6x8, 9x12, 12x16, and 18x24 inches\n- **4:5 Ratio** — Fits 4x5, 8x10, 12x15, and 16x20 inches\n- **ISO International** — Fits A5, A4, A3, A2, and A1 paper sizes\n- **11x14 Inches** — A top-selling standard frame size in North America\n\n## Final Quality Checklist\n\nAlways verify **300 DPI resolution**, crisp typography, clean edges, and include a one-page PDF download guide.',
      tr: '## Baskı Oranları Neden Kritik?\n\nEtsy üzerinde dijital tablo satın alan müşteriler, görsellerin kırpılmadan standart çerçevelere tam oturmasını bekler.\n\n## Her İlana Eklemeniz Gereken 5 Temel Dosya\n\n- **2:3 Oranı** — 4x6, 8x12, 12x18, 16x24 ve 24x36 inç çerçevelere uyar\n- **3:4 Oranı** — 6x8, 9x12, 12x16 ve 18x24 inç çerçevelere uyar\n- **4:5 Oranı** — 4x5, 8x10, 12x15 ve 16x20 inç çerçevelere uyar\n- **ISO Uluslararası** — A5, A4, A3, A2 ve A1 kağıt boyutlarını kapsar\n- **11x14 İnç** — ABD ve Kanada pazarında en çok aranan standart çerçeve\n\n## Satış Öncesi Kontrol Listesi\n\nHer dosyanın **300 DPI çözünürlükte**, temiz kenarlı ve net tipografiye sahip olduğunu doğrulayın.',
      id: '## Mengapa Rasio Cetak Sangat Penting\n\nPembeli seni dinding digital di Etsy menginginkan file siap cetak yang langsung pas di bingkai standar.\n\n## 5 File Wajib di Setiap Listing\n\n- **Rasio 2:3** — Untuk bingkai 4x6 hingga 24x36 inci\n- **Rasio 3:4** — Untuk bingkai 6x8 hingga 18x24 inci\n- **Rasio 4:5** — Untuk bingkai 4x5 hingga 16x20 inci\n- **ISO Internasional** — Ukuran A5, A4, A3, A2, dan A1\n- **11x14 Inci** — Ukuran bingkai populer di Amerika Utara',
    },
    meta_title_i18n: {
      en: 'Etsy Digital Wall Art: 300 DPI Ratio Guide | Podsy Pro',
      tr: 'Etsy Dijital Tablo 300 DPI ve Oran Rehberi | Podsy Pro',
      id: 'Panduan Rasio 300 DPI Seni Dinding Etsy | Podsy Pro',
    },
    meta_desc_i18n: {
      en: 'Complete 300 DPI print ratio checklist (2:3, 3:4, 4:5, ISO) for Etsy digital wall art sellers.',
      tr: 'Etsy dijital tablo satıcıları için eksiksiz 300 DPI ve baskı oranı rehberi.',
      id: 'Panduan lengkap rasio cetak 300 DPI untuk penjual seni dinding digital di Etsy.',
    },
    published_at: '2026-12-19T09:00:00Z',
    created_at: '2026-12-19T09:00:00Z',
    updated_at: '2026-12-19T09:00:00Z',
  },
  {
    id: 'starter-2',
    slug: 'daily-etsy-listing-workflow',
    status: 'published',
    category: 'workflow',
    tags: ['productivity', 'etsy-seo', 'consistency'],
    cover_image_url: null,
    author_name: 'Podsy Pro Editorial',
    reading_minutes: 4,
    title_i18n: {
      en: 'The 45-Minute Daily Workflow for Growing a Digital Store',
      tr: 'Dijital Mağazayı Büyütmek İçin Günde 45 Dakikalık Sistem',
      id: 'Alur Kerja Harian 45 Menit untuk Mengembangkan Toko Digital',
    },
    excerpt_i18n: {
      en: 'Consistency beats random viral luck. Follow this focused 45-minute daily checklist to publish optimized listings.',
      tr: 'Rastgele şans yerine düzenlilik kazandırır. Niş araştırması, tasarım ve SEO optimizasyonunu günde 45 dakikada tamamlayın.',
      id: 'Konsistensi lebih kuat dari keberuntungan sesaat. Ikuti rutinitas harian 45 menit untuk listing Etsy.',
    },
    content_i18n: {
      en: '## Split Your Time Into 3 Clear Blocks\n\n- **15 Minutes — Niche Validation**: Check rising buyer intent keywords and seasonal trends.\n- **20 Minutes — Artwork & Mockups**: Create one cohesive design set and stage realistic room mockups.\n- **10 Minutes — Listing SEO**: Write natural titles and fill all 13 Etsy tags.',
      tr: '## Zamanınızı 3 Net Bloğa Bölün\n\n- **15 Dakika — Niş Doğrulama**: Yükselen arama terimlerini ve sezon trendlerini kontrol edin.\n- **20 Dakika — Tasarım ve Mockup**: Uyumlu bir set hazırlayın ve gerçekçi oda mockupları kullanın.\n- **10 Dakika — SEO ve İlan**: Doğal başlık yazın ve 13 Etsy etiketini doldurun.',
      id: '## Bagi Waktu ke 3 Blok Fokus\n\n- **15 Menit — Validasi Niche**: Cari kata kunci tren musiman.\n- **20 Menit — Desain & Mockup**: Buat satu koleksi rapi.\n- **10 Menit — SEO Listing**: Tulis judul alami dan isi seluruh 13 tag Etsy.',
    },
    meta_title_i18n: {
      en: '45-Minute Daily Etsy Digital Store Workflow | Podsy Pro',
      tr: 'Günde 45 Dakika Etsy Dijital Mağaza Akışı | Podsy Pro',
      id: 'Rutinitas Harian 45 Menit Toko Digital Etsy | Podsy Pro',
    },
    meta_desc_i18n: {
      en: 'A repeatable 45-minute daily checklist for researching niches, creating digital art, and publishing SEO-ready Etsy listings.',
      tr: 'Niş bulma, dijital sanat üretimi ve SEO uyumlu Etsy ilanı yayınlama için pratik iş akışı.',
      id: 'Daftar periksa harian 45 menit untuk riset niche, desain, dan publikasi listing Etsy.',
    },
    published_at: '2026-12-20T09:00:00Z',
    created_at: '2026-12-20T09:00:00Z',
    updated_at: '2026-12-20T09:00:00Z',
  },
  {
    id: 'starter-3',
    slug: 'etsy-trademark-safety-checklist',
    status: 'published',
    category: 'compliance',
    tags: ['trademark', 'compliance', 'account-safety'],
    cover_image_url: null,
    author_name: 'Podsy Pro Editorial',
    reading_minutes: 4,
    title_i18n: {
      en: 'How to Protect Your Etsy Store From Trademark Strikes',
      tr: 'Etsy Mağazanızı Telif ve Marka İhlallerinden Koruma Rehberi',
      id: 'Cara Melindungi Toko Etsy dari Pelanggaran Merek Dagang',
    },
    excerpt_i18n: {
      en: 'Long-term stores follow clean IP habits. Use this practical checklist before uploading any title, tag, or illustration.',
      tr: 'Uzun ömürlü mağazalar temiz telif disipliniyle büyür. Her başlık, etiket ve görsel öncesinde bu kontrol listesini uygulayın.',
      id: 'Toko jangka panjang dibangun dengan disiplin hak cipta. Gunakan daftar periksa ini sebelum mengunggah listing.',
    },
    content_i18n: {
      en: '## Red Flags to Always Avoid\n\n- Movie, anime, game, or sports franchise names and characters\n- Celebrity likenesses, band lyrics, and trademarked catchphrases\n- Brand logos or look-alike designer patterns',
      tr: '## Her Zaman Kaçınılması Gereken Kırmızı Çizgiler\n\n- Film, anime, oyun veya spor kulübü isimleri ve karakterleri\n- Ünlü yüzleri, şarkı sözleri ve tescilli popüler sloganlar\n- Marka logoları veya tescilli desen taklitleri',
      id: '## Hal yang Wajib Dihindari\n\n- Nama karakter film, anime, game, atau klub olahraga\n- Wajah selebritas, lirik lagu, dan slogan bermerek dagang\n- Logo merek atau pola tiruan',
    },
    meta_title_i18n: {
      en: 'Etsy Trademark Safety Checklist | Podsy Pro',
      tr: 'Etsy Telif ve Marka Güvenliği Rehberi | Podsy Pro',
      id: 'Daftar Periksa Keamanan Merek Dagang Etsy | Podsy Pro',
    },
    meta_desc_i18n: {
      en: 'Essential IP and trademark safety checklist to keep your Etsy digital product store compliant and protected.',
      tr: 'Etsy dijital ürün mağazanızı telif ve marka ihlallerinden korumak için temel güvenlik kontrol listesi.',
      id: 'Panduan praktis keamanan hak cipta dan merek dagang untuk toko Etsy.',
    },
    published_at: '2026-12-21T09:00:00Z',
    created_at: '2026-12-21T09:00:00Z',
    updated_at: '2026-12-21T09:00:00Z',
  },
];

export async function getPublishedBlogPosts(): Promise<{ posts: BlogPost[]; ready: boolean }> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('blog_posts')
      .select('*')
      .eq('status', 'published')
      .order('published_at', { ascending: false, nullsFirst: false });

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return { posts: FALLBACK_BLOG_POSTS, ready: false };
      }
      return { posts: [], ready: true };
    }

    const rows = (data || []) as BlogPost[];
    return { posts: rows, ready: true };
  } catch {
    return { posts: FALLBACK_BLOG_POSTS, ready: false };
  }
}

export async function getPublishedBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const clean = slug.trim().toLowerCase();
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('blog_posts')
      .select('*')
      .eq('slug', clean)
      .eq('status', 'published')
      .maybeSingle();

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return FALLBACK_BLOG_POSTS.find((p) => p.slug === clean) || null;
      }
      return null;
    }

    return (data as BlogPost) || null;
  } catch {
    return FALLBACK_BLOG_POSTS.find((p) => p.slug === clean) || null;
  }
}
