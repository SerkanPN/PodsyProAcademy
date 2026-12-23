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
    workflowKicker: 'Interactive Workflow Overview',
    workflowTitle: 'How Podsy Pro Assists Etsy Sellers Every Day',
    tabs: [
      {
        id: 'app365',
        label: '365-Day Seller App',
        heading: 'Structured Daily Operations & Store Hygiene',
        description:
          'A calm daily companion breaking Etsy store management into clear 20-minute actions: shop policy readiness, seasonal preparation, customer support speed, and catalog audits.',
        checklist: [
          'Daily step-by-step Etsy shop maintenance tasks',
          'Listing clarity, alt-text, and policy verification reminders',
          'Progress tracking from Day 1 to Day 365 with completion milestones',
        ],
        note: 'Zero automated spam or bulk posting — every change is reviewed and confirmed by the seller.',
      },
      {
        id: 'personalization',
        label: 'Personalization Studios',
        heading: '28+ Custom & Made-to-Order Design Builders',
        description:
          'Create original, buyer-personalized artwork right in the browser: custom soundwave art, pet travel passes, family milestone prints, minimalist calendars, and printable planners.',
        checklist: [
          'Tailored typography, dates, names, and color palettes per buyer order',
          'Export clean 300 DPI print-ready PNG and PDF deliverables',
          'Built for original maker craftsmanship and Etsy Creativity Standards',
        ],
        note: 'Sellers create authentic custom digital and physical artwork without complex desktop software.',
      },
      {
        id: 'pod',
        label: 'Print-on-Demand (Soon)',
        heading: 'Archival Print & Framing Fulfillment Network',
        description:
          'Launching soon for physical Etsy shops: seamless routing of seller-created custom designs to vetted fine-art print and framing partners with full Etsy Production Partner transparency.',
        checklist: [
          'Museum-grade archival matte paper and solid wood frame options',
          'Studio mockup generator aligned with real print dimensions',
          'Order-sync workflow respecting Etsy shipping and tracking rules',
        ],
        note: 'Currently onboarding print partners — sellers can join early access below.',
      },
      {
        id: 'training',
        label: 'Free Training & Advisory',
        heading: 'Open Seller Guides & Complimentary 1-on-1 Onboarding',
        description:
          'Every new Etsy maker can access free foundational lessons covering shop setup, copyright and trademark awareness, pricing math, and buyer communication standards.',
        checklist: [
          'Free starter guides on Etsy Policies & Intellectual Property safety',
          'Complimentary 1-on-1 onboarding consultation for store setup',
          'Direct educator support via support@podsy.pro',
        ],
        note: 'Designed to help small independent shops build compliant, durable storefronts.',
      },
    ] satisfies WorkflowTab[],
    formTitle: 'Request Free Seller Training & Consultation',
    formSubtitle:
      'Have a question about Etsy seller onboarding, personalization studios, or upcoming POD printing? Send us a note.',
    nameLabel: 'Your Name',
    namePlaceholder: 'Full name',
    emailLabel: 'Email Address',
    emailPlaceholder: 'you@example.com',
    shopLabel: 'Etsy Shop URL (Optional)',
    shopPlaceholder: 'https://www.etsy.com/shop/yourshop',
    topicLabel: 'Consultation Topic',
    topics: [
      { value: 'free_training', label: 'Free Etsy Seller Training Guides' },
      { value: 'personalization_tools', label: 'Buyer Personalization Design Studios' },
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
      'Thank you. Our onboarding team will reply to your email within 1 business day, or you can write directly to support@podsy.pro.',
    resetBtn: 'Send Another Inquiry',
    errorFallback: 'Please verify your name, email address, and short message.',
  },
  tr: {
    workflowKicker: 'Etkileşimli Sistem Özeti',
    workflowTitle: 'Podsy Pro, Etsy Satıcılarına Her Gün Nasıl Yardımcı Olur?',
    tabs: [
      {
        id: 'app365',
        label: '365 Gün Satıcı App',
        heading: 'Düzenli Günlük Operasyon ve Mağaza Sağlığı',
        description:
          'Etsy mağaza yönetimini günlük 20 dakikalık net adımlara bölen asistan: mağaza politikası kontrolleri, sezon planlaması, müşteri iletişimi ve ürün kalitesi düzeni.',
        checklist: [
          '1. Günden 365. Güne adım adım Etsy mağaza bakım görevleri',
          'Ürün açıklaması, görsel netliği ve politika uyumluluk hatırlatıcıları',
          'Otomatik spam yok — tüm düzenlemeler bizzat satıcı onayıyla ilerler',
        ],
        note: 'Etsy kurallarıyla tam uyumlu, sürdürülebilir mağaza disiplini kazandırır.',
      },
      {
        id: 'personalization',
        label: 'Kişiselleştirme Araçları',
        heading: '28+ Özgün & Kişiye Özel Ürün Tasarım Stüdyosu',
        description:
          'Müşteriden gelen sipariş notlarına göre tarayıcı içinden hızlıca kişiselleştirilmiş tasarımlar üretin: özel tarih/isim posterleri, evcil hayvan pasaportları, davetiyeler ve planlayıcılar.',
        checklist: [
          'Müşteriye özel metin, renk, tarih ve tipografi uyarlama stüdyoları',
          '300 DPI baskıya ve dijital teslime hazır temiz PNG / PDF çıktıları',
          'Etsy Yaratıcılık Standartları (Creativity Standards) ile tam uyum',
        ],
        note: 'Karmaşık tasarım programlarına gerek kalmadan özgün kişiselleştirilmiş ürünler hazırlayın.',
      },
      {
        id: 'pod',
        label: 'Print-on-Demand (Yakında)',
        heading: 'Müze Kalitesinde Baskı ve Çerçeveleme Ağı',
        description:
          'Fiziksel Etsy mağazaları için yakında devreye girecek üretim partneri altyapısı: satıcının hazırladığı özgün kişiselleştirilmiş tasarımları şeffaf üretim partneri beyanıyla baskıya gönderin.',
        checklist: [
          'Arşiv kalitesinde mat sanat kağıdı ve masif ahşap çerçeve seçenekleri',
          'Gerçek baskı ölçülerine birebir uyumlu stüdyo mock-up sahneleri',
          'Etsy kargo ve takip kodu standartlarına uygun sipariş senkronizasyonu',
        ],
        note: 'Baskı partneri entegrasyonu yakında açılıyor; aşağıdan ön kayıt bırakabilirsiniz.',
      },
      {
        id: 'training',
        label: 'Ücretsiz Eğitim & Danışmanlık',
        heading: 'Açık Satıcı Rehberleri ve Ücretsiz 1-e-1 Danışmanlık',
        description:
          'Yeni başlayan veya mağazasını düzenlemek isteyen her Etsy satıcısı; mağaza açılışı, telif hakları bilinci ve müşteri deneyimi konularında ücretsiz eğitim ve danışmanlık alabilir.',
        checklist: [
          'Etsy Politikaları ve Fikri Mülkiyet uyumu üzerine ücretsiz başlangıç rehberleri',
          'Mağaza kurulumu için ücretsiz 1-e-1 ön görüşme ve danışmanlık',
          'support@podsy.pro üzerinden doğrudan eğitmen desteği',
        ],
        note: 'Bağımsız satıcıların kurallara uygun, güvenli mağazalar inşa etmesi için sunulur.',
      },
    ] satisfies WorkflowTab[],
    formTitle: 'Ücretsiz Eğitim ve Satıcı Danışmanlığı Alın',
    formSubtitle:
      'Ücretsiz Etsy başlangıç eğitimi, kişiselleştirme tasarım araçları veya yakında açılacak Print-on-Demand baskı hizmetimiz için bize yazın.',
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
    workflowKicker: 'Ringkasan Alur Kerja Resmi',
    workflowTitle: 'Bagaimana Podsy Pro Membantu Penjual Etsy Setiap Hari',
    tabs: [
      {
        id: 'app365',
        label: 'Aplikasi Penjual 365 Hari',
        heading: 'Operasional Harian Terstruktur & Kepatuhan Toko',
        description:
          'Pendamping harian untuk mengelola toko Etsy dalam langkah 20 menit yang jelas: kesiapan kebijakan toko, perencanaan musiman, layanan pelanggan, dan audit katalog.',
        checklist: [
          'Tugas perawatan toko Etsy bertahap dari Hari ke-1 hingga ke-365',
          'Pengingat kelengkapan deskripsi, alt-text gambar, dan kebijakan toko',
          'Bebas spam otomatis — setiap pembaruan dikontrol oleh pemilik toko',
        ],
        note: 'Dibangun agar sejalan dengan kebijakan penjual dan transparansi Etsy.',
      },
      {
        id: 'personalization',
        label: 'Studio Personalisasi',
        heading: '28+ Pembuat Produk Kustom & Made-to-Order',
        description:
          'Buat karya personalisasi asli sesuai pesanan pembeli langsung di browser: poster musik kustom, paspor hewan peliharaan, kalender minimalis, dan planner digital.',
        checklist: [
          'Sesuaikan nama, tanggal, kutipan, dan palet warna untuk tiap pesanan',
          'Ekspor PNG & PDF 300 DPI siap cetak maupun kirim digital',
          'Mendukung kreativitas orisinal sesuai Etsy Creativity Standards',
        ],
        note: 'Bantu kreator melayani pesanan kustom dengan cepat tanpa software desain rumit.',
      },
      {
        id: 'pod',
        label: 'Print-on-Demand (Segera)',
        heading: 'Layanan Cetak Arsip & Pengiriman Terintegrasi',
        description:
          'Segera hadir untuk toko fisik: hubungkan karya personalisasi Anda ke mitra cetak terverifikasi dengan deklarasi Production Partner Etsy yang transparan.',
        checklist: [
          'Pilihan kertas seni matte arsip museum dan bingkai kayu solid',
          'Pembuat mock-up studio sesuai rasio dimensi cetak nyata',
          'Alur sinkronisasi resi pengiriman sesuai standar Etsy',
        ],
        note: 'Pendaftaran akses awal mitra cetak kini dibuka di formulir samping.',
      },
      {
        id: 'training',
        label: 'Edukasi & Konsultasi Gratis',
        heading: 'Panduan Penjual Terbuka & Sesi Konsultasi 1-on-1',
        description:
          'Penjual baru maupun toko berkembang dapat mengakses materi edukasi dasar Etsy gratis serta sesi konsultasi gratis untuk penataan toko.',
        checklist: [
          'Panduan dasar kebijakan Etsy & kesadaran hak cipta tanpa biaya',
          'Konsultasi persiapan toko 1-on-1 bersama tim pendamping',
          'Dukungan langsung melalui support@podsy.pro',
        ],
        note: 'Dirancang untuk mendukung kreator independen membangun toko yang patuh aturan.',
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

        <div className="mt-6 space-y-5">
          <div>
            <h3 className="font-display text-xl font-bold text-[#212121] dark:text-white">
              {activeTab.heading}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {activeTab.description}
            </p>
          </div>

          <ul className="space-y-2.5 border-t border-neutral-200 pt-5 dark:border-white/10">
            {activeTab.checklist.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-[#212121] dark:text-neutral-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-start gap-2.5 rounded-xl bg-[#F5F5F5] p-4 text-xs leading-relaxed text-neutral-600 dark:bg-[#0E0E10] dark:text-neutral-400">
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
