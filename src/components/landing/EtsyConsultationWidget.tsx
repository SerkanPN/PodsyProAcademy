'use client';

import { useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  GraduationCap,
  Palette,
  Printer,
  Send,
  ShieldCheck,
} from 'lucide-react';

interface EtsyConsultationWidgetProps {
  locale: 'en' | 'tr' | 'id';
}

interface WorkflowTab {
  id: string;
  label: string;
  heading: string;
  description: string;
  checklist: string[];
  note: string;
}

const COPY = {
  en: {
    workflowKicker: 'Inside the Workspace',
    workflowTitle: 'How Podsy Pro Helps Sellers Every Day',
    tabs: [
      {
        id: 'app365',
        label: '365-Day Seller App',
        heading: 'Structured Daily Routines for Your Shop',
        description:
          'A practical daily companion breaking store management into clear 20-minute actions: catalog upkeep, seasonal planning, buyer communication, and listing quality.',
        checklist: [
          'Daily step-by-step tasks from Day 1 to Day 365',
          'Listing clarity, image quality, and description reminders',
          'Clear progress tracking with milestones and streaks',
        ],
        note: 'Every change is reviewed and published by you directly from your workspace.',
      },
      {
        id: 'personalization',
        label: 'Personalization Studios',
        heading: '28+ Custom & Made-to-Order Design Builders',
        description:
          'Create original, buyer-personalized artwork right in your browser: custom soundwave art, pet travel passes, family milestone prints, minimalist calendars, and printable planners.',
        checklist: [
          'Edit names, dates, typography, and color palettes per order',
          'Export crisp 300 DPI print-ready PNG and PDF files',
          'Built for quick digital delivery and custom wall art',
        ],
        note: 'Design polished custom products without installing heavy desktop software.',
      },
      {
        id: 'pod',
        label: 'Print-on-Demand (Soon)',
        heading: 'Fine-Art Print & Framing Fulfillment',
        description:
          'Launching soon for physical Etsy shops: send your finished artwork straight to our archival printing and framing partners with smooth order tracking.',
        checklist: [
          'Museum-grade matte paper and solid wood frame options',
          'Studio mock-ups matching real print dimensions',
          'Streamlined order and tracking sync',
        ],
        note: 'Early access is open now via the consultation form.',
      },
      {
        id: 'training',
        label: 'Free Training & Advisory',
        heading: 'Open Starter Guides & 1-on-1 Consultation',
        description:
          'Access free foundational lessons covering shop setup, brand safety, pricing math, and buyer communication—plus complimentary 1-on-1 consultations.',
        checklist: [
          'Free guides on shop launch and catalog foundations',
          'Complimentary 1-on-1 onboarding consultation',
          'Direct support via support@podsy.pro',
        ],
        note: 'Open to both new and growing independent Etsy shops.',
      },
    ] satisfies WorkflowTab[],
    formTitle: 'Request Free Seller Training & Consultation',
    formSubtitle:
      'Have a question about getting started, personalization studios, or upcoming POD printing? Send us a note.',
    nameLabel: 'Your Name',
    namePlaceholder: 'Full name',
    emailLabel: 'Email Address',
    emailPlaceholder: 'you@example.com',
    shopLabel: 'Etsy Shop URL (Optional)',
    shopPlaceholder: 'https://www.etsy.com/shop/yourshop',
    topicLabel: 'Consultation Topic',
    topics: [
      { value: 'free_training', label: 'Free Etsy Seller Training Guides' },
      { value: 'personalization_tools', label: 'Personalization Design Studios' },
      { value: 'pod_early_access', label: 'Upcoming Print-on-Demand (POD) Early Access' },
      { value: 'shop_consultation', label: '1-on-1 Shop Onboarding Consultation' },
    ],
    messageLabel: 'How can we help your Etsy shop?',
    messagePlaceholder:
      'Tell us briefly about your store category or products you create...',
    submitBtn: 'Submit Consultation Request',
    submittingBtn: 'Sending...',
    successTitle: 'Consultation Request Received',
    successBody:
      'Thank you. Our team will reply to your email within 1 business day, or you can write directly to support@podsy.pro.',
    resetBtn: 'Send Another Inquiry',
    errorFallback: 'Please verify your name, email address, and short message.',
  },
  tr: {
    workflowKicker: 'Çalışma Alanı Özeti',
    workflowTitle: 'Podsy Pro, Satıcılara Her Gün Nasıl Yardımcı Olur?',
    tabs: [
      {
        id: 'app365',
        label: '365 Gün Satıcı App',
        heading: 'Mağazanız İçin Düzenli Günlük Plan',
        description:
          'Mağaza yönetimini günlük 20 dakikalık net adımlara bölen asistan: katalog bakımı, sezon planlaması, müşteri iletişimi ve ürün kalitesi düzeni.',
        checklist: [
          '1. Günden 365. Güne adım adım mağaza görevleri',
          'Ürün açıklaması, görsel netliği ve başlık kontrolleri',
          'Seri takibi ve ilerleme hedefleriyle net düzen',
        ],
        note: 'Tüm düzenlemeler sizin kontrolünüzde hazırlanıp onayınızla yayına alınır.',
      },
      {
        id: 'personalization',
        label: 'Kişiselleştirme Araçları',
        heading: '28+ Kişiye Özel Ürün Tasarım Stüdyosu',
        description:
          'Sipariş notlarına göre tarayıcı içinden hızlıca kişiselleştirilmiş tasarımlar üretin: özel tarih/isim posterleri, evcil hayvan pasaportları, davetiyeler ve planlayıcılar.',
        checklist: [
          'Siparişe özel metin, renk, tarih ve tipografi düzenleme',
          '300 DPI baskıya ve dijital teslime hazır PNG / PDF çıktıları',
          'Hızlı dijital teslimat ve özel tasarım duvar sanatı üretimi',
        ],
        note: 'Karmaşık tasarım programlarına gerek kalmadan özgün ürünler hazırlayın.',
      },
      {
        id: 'pod',
        label: 'Print-on-Demand (Yakında)',
        heading: 'Müze Kalitesinde Baskı ve Çerçeveleme',
        description:
          'Fiziksel Etsy mağazaları için yakında açılacak baskı altyapısı: hazır tasarımlarınızı arşiv kalitesinde baskı ve çerçeveleme ağına doğrudan iletin.',
        checklist: [
          'Arşiv kalitesinde mat sanat kağıdı ve masif ahşap çerçeve seçenekleri',
          'Gerçek baskı ölçülerine göre hazırlanmış stüdyo mock-up sahneleri',
          'Sipariş ve kargo takip kodu senkronizasyonu',
        ],
        note: 'Baskı hizmetimiz yakında açılıyor; yan formdan ön kayıt bırakabilirsiniz.',
      },
      {
        id: 'training',
        label: 'Ücretsiz Eğitim & Danışmanlık',
        heading: 'Başlangıç Rehberleri ve Ücretsiz 1-e-1 Danışmanlık',
        description:
          'Mağaza açılışı, ürün sunumu, fiyatlandırma ve müşteri deneyimi konularında ücretsiz rehberler ve ekibimizle 1-e-1 danışmanlık görüşmeleri.',
        checklist: [
          'Mağaza kurulumu ve katalog temelleri üzerine ücretsiz rehberler',
          'Ücretsiz 1-e-1 ön görüşme ve mağaza danışmanlığı',
          'support@podsy.pro üzerinden doğrudan destek',
        ],
        note: 'Hem yeni başlayan hem büyümekte olan mağazalar için açıktır.',
      },
    ] satisfies WorkflowTab[],
    formTitle: 'Ücretsiz Eğitim ve Satıcı Danışmanlığı Alın',
    formSubtitle:
      'Ücretsiz Etsy başlangıç eğitimi, tasarım stüdyoları veya yakında açılacak Print-on-Demand baskı hizmetimiz için bize yazın.',
    nameLabel: 'Adınız Soyadınız',
    namePlaceholder: 'Ad Soyad',
    emailLabel: 'E-posta Adresiniz',
    emailPlaceholder: 'ornek@eposta.com',
    shopLabel: 'Etsy Mağaza Linki (İsteğe Bağlı)',
    shopPlaceholder: 'https://www.etsy.com/shop/magazaniz',
    topicLabel: 'Destek / Danışmanlık Konusu',
    topics: [
      { value: 'free_training', label: 'Ücretsiz Etsy Satıcı Eğitimleri' },
      { value: 'personalization_tools', label: 'Kişiselleştirme & Tasarım Stüdyoları' },
      { value: 'pod_early_access', label: 'Yaklaşan Print-on-Demand (POD) Ön Kayıt' },
      { value: 'shop_consultation', label: '1-e-1 Ücretsiz Mağaza Danışmanlığı' },
    ],
    messageLabel: 'Mağazanız veya sorunuz hakkında kısa bilgi',
    messagePlaceholder: 'Satış yaptığınız kategori veya merak ettiğiniz konu hakkında kısaca yazın...',
    submitBtn: 'Ücretsiz Danışmanlık Talebi Gönder',
    submittingBtn: 'Gönderiliyor...',
    successTitle: 'Talebiniz Alındı',
    successBody:
      'Teşekkürler. Ekibimiz 1 iş günü içinde e-posta adresinize dönüş yapacaktır. Dilerseniz support@podsy.pro adresinden de doğrudan ulaşabilirsiniz.',
    resetBtn: 'Yeni Mesaj Gönder',
    errorFallback: 'Lütfen adınızı, geçerli e-posta adresinizi ve kısa mesajınızı kontrol edin.',
  },
  id: {
    workflowKicker: 'Ringkasan Ruang Kerja',
    workflowTitle: 'Bagaimana Podsy Pro Membantu Penjual Setiap Hari',
    tabs: [
      {
        id: 'app365',
        label: 'Aplikasi Penjual 365 Hari',
        heading: 'Rutinitas Harian Terstruktur untuk Toko Anda',
        description:
          'Pendamping harian untuk mengelola toko Etsy dalam langkah 20 menit yang jelas: perawatan katalog, perencanaan musiman, layanan pembeli, dan kualitas listing.',
        checklist: [
          'Tugas bertahap dari Hari ke-1 hingga ke-365',
          'Pengingat kualitas foto, judul, dan deskripsi produk',
          'Pelacakan streak dan target progres harian',
        ],
        note: 'Setiap pembaruan selalu Anda tinjau dan terbitkan langsung dari ruang kerja.',
      },
      {
        id: 'personalization',
        label: 'Studio Personalisasi',
        heading: '28+ Pembuat Produk Kustom & Made-to-Order',
        description:
          'Buat karya personalisasi asli sesuai pesanan pembeli langsung di browser: poster musik kustom, paspor hewan peliharaan, kalender minimalis, dan planner digital.',
        checklist: [
          'Sesuaikan nama, tanggal, kutipan, dan palet warna per pesanan',
          'Ekspor PNG & PDF 300 DPI siap cetak maupun kirim digital',
          'Cocok untuk unduhan instan dan cetakan seni dinding',
        ],
        note: 'Rancang produk kustom rapi tanpa software desain rumit.',
      },
      {
        id: 'pod',
        label: 'Print-on-Demand (Segera)',
        heading: 'Layanan Cetak Arsip & Bingkai',
        description:
          'Segera hadir untuk toko fisik: kirim desain siap cetak Anda ke mitra cetak dan bingkai kami dengan pelacakan pesanan praktis.',
        checklist: [
          'Pilihan kertas matte arsip museum dan bingkai kayu solid',
          'Mock-up studio sesuai ukuran cetak nyata',
          'Sinkronisasi pesanan dan nomor resi praktis',
        ],
        note: 'Pendaftaran akses awal kini dibuka di formulir samping.',
      },
      {
        id: 'training',
        label: 'Edukasi & Konsultasi Gratis',
        heading: 'Panduan Awal & Konsultasi 1-on-1 Gratis',
        description:
          'Akses materi edukasi dasar Etsy gratis seputar penataan toko, strategi harga, serta sesi konsultasi 1-on-1.',
        checklist: [
          'Panduan dasar pembukaan toko dan katalog produk',
          'Konsultasi persiapan toko 1-on-1 gratis',
          'Dukungan langsung melalui support@podsy.pro',
        ],
        note: 'Terbuka untuk penjual baru maupun toko yang sedang berkembang.',
      },
    ] satisfies WorkflowTab[],
    formTitle: 'Ajukan Edukasi & Konsultasi Penjual Gratis',
    formSubtitle:
      'Ingin mengakses panduan gratis, studio personalisasi, atau daftar tunggu Print-on-Demand? Kirim pertanyaan Anda di bawah.',
    nameLabel: 'Nama Lengkap',
    namePlaceholder: 'Nama Anda',
    emailLabel: 'Alamat Email',
    emailPlaceholder: 'nama@contoh.com',
    shopLabel: 'URL Toko Etsy (Opsional)',
    shopPlaceholder: 'https://www.etsy.com/shop/tokoanda',
    topicLabel: 'Topik Konsultasi',
    topics: [
      { value: 'free_training', label: 'Panduan Edukasi Penjual Etsy Gratis' },
      { value: 'personalization_tools', label: 'Studio Desain Personalisasi Pembeli' },
      { value: 'pod_early_access', label: 'Akses Awal Print-on-Demand (POD)' },
      { value: 'shop_consultation', label: 'Konsultasi Persiapan Toko 1-on-1' },
    ],
    messageLabel: 'Pesan Singkat',
    messagePlaceholder: 'Ceritakan kategori produk atau bantuan yang Anda perlukan...',
    submitBtn: 'Kirim Permintaan Konsultasi',
    submittingBtn: 'Mengirim...',
    successTitle: 'Permintaan Terkirim',
    successBody:
      'Terima kasih. Tim kami akan membalas ke email Anda dalam 1 hari kerja, atau hubungi langsung support@podsy.pro.',
    resetBtn: 'Kirim Pesan Lain',
    errorFallback: 'Mohon isi nama, email yang valid, dan pesan singkat Anda.',
  },
} as const;

export function EtsyConsultationWidget({ locale }: EtsyConsultationWidgetProps) {
  const c = COPY[locale];
  const [activeTabId, setActiveTabId] = useState<string>(c.tabs[0].id);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [shopUrl, setShopUrl] = useState('');
  const [topic, setTopic] = useState<'free_training' | 'personalization_tools' | 'pod_early_access' | 'shop_consultation'>('free_training');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const activeTab = c.tabs.find((t) => t.id === activeTabId) || c.tabs[0];

  function tabIcon(id: string) {
    if (id === 'app365') return <CalendarCheck2 className="h-4 w-4 shrink-0" />;
    if (id === 'personalization') return <Palette className="h-4 w-4 shrink-0" />;
    if (id === 'pod') return <Printer className="h-4 w-4 shrink-0" />;
    return <GraduationCap className="h-4 w-4 shrink-0" />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || message.trim().length < 5) {
      setError(c.errorFallback);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          shopUrl: shopUrl.trim(),
          topic,
          message: message.trim(),
          locale,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error || c.errorFallback);
      } else {
        setSubmitted(true);
      }
    } catch {
      setError(c.errorFallback);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div id="consultation" className="grid gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left 7 Cols: Interactive Workflow Explorer */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 lg:col-span-7 dark:border-white/10 dark:bg-[#151518]">
        <p className="text-xs font-semibold text-[#F1641E]">{c.workflowKicker}</p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
          {c.workflowTitle}
        </h2>

        <div
          className="mt-6 flex flex-wrap gap-1.5 rounded-xl bg-[#F5F5F5] p-1.5 dark:bg-[#0E0E10]"
          role="tablist"
          aria-label={c.workflowTitle}
        >
          {c.tabs.map((tab) => {
            const active = tab.id === activeTab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTabId(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#212121] shadow-xs dark:bg-[#1F1F24] dark:text-white'
                    : 'text-neutral-600 hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                {tabIcon(tab.id)}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div key={activeTab.id} className="animate-card-enter mt-6 space-y-5">
          <div>
            <h3 className="font-display text-xl font-bold text-[#212121] dark:text-white">
              {activeTab.heading}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {activeTab.description}
            </p>
          </div>

          <ul className="space-y-2.5 border-t border-neutral-200 pt-5 dark:border-white/10">
            {activeTab.checklist.map((item, idx) => (
              <li
                key={item}
                className="animate-card-enter flex items-start gap-2.5 text-sm text-[#212121] dark:text-neutral-200"
                style={{ animationDelay: `${(idx + 1) * 70}ms` }}
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div
            className="animate-card-enter flex items-start gap-2.5 rounded-xl bg-[#F5F5F5] p-4 text-xs leading-relaxed text-neutral-600 dark:bg-[#0E0E10] dark:text-neutral-400"
            style={{ animationDelay: '260ms' }}
          >
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{activeTab.note}</span>
          </div>
        </div>
      </div>

      {/* Right 5 Cols: Free Seller Consultation & Training Form */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 lg:col-span-5 dark:border-white/10 dark:bg-[#151518]">
        <h3 className="font-display text-xl font-bold text-[#212121] dark:text-white">
          {c.formTitle}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
          {c.formSubtitle}
        </p>

        {submitted ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <h4 className="mt-3 font-display text-base font-bold text-emerald-950 dark:text-emerald-200">
              {c.successTitle}
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-900 dark:text-emerald-300">
              {c.successBody}
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setMessage('');
              }}
              className="mt-4 rounded-lg border border-emerald-300 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/40 dark:text-emerald-200 dark:hover:bg-emerald-500/20"
            >
              {c.resetBtn}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {c.nameLabel}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={c.namePlaceholder}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {c.emailLabel}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={c.emailPlaceholder}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {c.shopLabel}
              </label>
              <input
                type="text"
                value={shopUrl}
                onChange={(e) => setShopUrl(e.target.value)}
                placeholder={c.shopPlaceholder}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {c.topicLabel}
              </label>
              <select
                value={topic}
                onChange={(e) =>
                  setTopic(
                    e.target.value as
                      | 'free_training'
                      | 'personalization_tools'
                      | 'pod_early_access'
                      | 'shop_consultation'
                  )
                }
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              >
                {c.topics.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {c.messageLabel}
              </label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={c.messagePlaceholder}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-60 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{busy ? c.submittingBtn : c.submitBtn}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
