'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getNextAffiliatePayoutWindow } from '@/lib/affiliate/payout-window';

interface PublicAffiliateHubClientProps {
  locale: 'en' | 'tr' | 'id';
  defaultCommissionPercent: number;
  partnersUrl: string;
  initialCurrency?: 'IDR' | 'USD';
}

interface CreatedAffiliateProfile {
  referralCode: string;
  commissionRatePercent: number;
  hasPasswordLogin: boolean;
  links: {
    home: string;
    join: string;
    register: string;
  };
  partnersUrl: string;
}

type ContentTab = 'hooks' | 'captions' | 'faq';
type SimTier = 'founder' | 'standard';
type SimCurrency = 'IDR' | 'USD';

const TUITION_PRICES: Record<SimCurrency, Record<SimTier, number>> = {
  IDR: { founder: 1_000_000, standard: 3_000_000 },
  USD: { founder: 65, standard: 199 },
};

const PAYOUT_METHODS = [
  { value: 'bank', label: { tr: 'Banka Havalesi / IBAN', en: 'Bank Transfer / IBAN', id: 'Transfer Bank' } },
  { value: 'payoneer', label: { tr: 'Payoneer', en: 'Payoneer', id: 'Payoneer' } },
  { value: 'gopay', label: { tr: 'GoPay', en: 'GoPay', id: 'GoPay' } },
  { value: 'shopeepay', label: { tr: 'ShopeePay', en: 'ShopeePay', id: 'ShopeePay' } },
  { value: 'usdt_trc20', label: { tr: 'USDT (TRC20)', en: 'USDT (TRC20)', id: 'USDT (TRC20)' } },
  { value: 'usdt_bep20', label: { tr: 'USDT (BEP20)', en: 'USDT (BEP20)', id: 'USDT (BEP20)' } },
  { value: 'other', label: { tr: 'Diğer Ödeme Kanalı', en: 'Other Payout Channel', id: 'Metode Lainnya' } },
] as const;

function getCopy(locale: 'en' | 'tr' | 'id', rate: number) {
  if (locale === 'tr') {
    return {
      kicker: 'Digital Art House · Podsy Pro Academy',
      heroTitle: 'Siteye ücretli kayıt olmadan kendi Affiliate profilini oluştur.',
      heroSubtitle:
        'İçerik üreticisi, topluluk yöneticisi veya tasarımcı olman yeterli. Ücretsiz affiliate profilini hemen aç, özel referans kodunu anında al ve onaylanan her satıştan net %' +
        rate +
        ' komisyon kazan.',
      heroPrimaryCta: 'Affiliate Profili Oluştur',
      heroSecondaryCta: 'İçerik Üretici Kitini İncele',
      cycleLabel: '30 Günlük Vade · Gelecek Ayın Aynı Günü',
      cycleTitle: 'Bugün onaylanan ödeme → Gelecek ayın aynı günü hesapta',
      cycleBody:
        'Onaylanan her ödemenin komisyonu 30 gün güvenlik ve chargeback kontrolü sonrası tam olarak gelecek ayın aynı takvim gününde ödenmeye hazır olur.',
      cycleExampleToday: 'Bugün onaylanırsa',
      cycleExamplePayout: 'Komisyon ödeme tarihi',
      cycleThreshold: 'Min. ödeme eşiği: $50 USD eşdeğeri · Destek: Banka, Payoneer, GoPay, ShopeePay, USDT',

      formSectionKicker: 'Kayıtsız / Ücretsiz Başlangıç',
      formSectionTitle: '60 saniyede Affiliate Profilini Aç',
      formSectionDesc:
        'Ücretli öğrenci kaydı yapmana gerek yok. Aşağıdaki bilgileri doldurduğunda referans kodun ve takip linklerin anında aktif olur.',
      formBullets: [
        'Ücretli kurs satın alma zorunluluğu yok',
        'Onaylanan her net satışta %' + rate + ' komisyon',
        'Bugün gelen ödemenin komisyonu gelecek ayın aynı günü hesabında',
        'İstersen şifre belirleyip Partners Panelinden canlı istatistik takibi yap',
      ],
      formGuardTitle: 'Sıkı Anti-Fraud ve Dürüst Tanıtım Kuralı',
      formGuardBody:
        'Self-referral (kendi kendini davet), sahte kazanç vaadi ve marka kelimelerine reklam çıkılması yasaktır; ihlal durumunda bekleyen komisyonlar iptal edilir.',

      fieldName: 'Ad Soyad',
      fieldNamePh: 'Örn. Zeynep Yılmaz',
      fieldEmail: 'E-posta Adresi',
      fieldEmailPh: 'ornek@domain.com',
      fieldPhone: 'Telefon / WhatsApp',
      fieldPhonePh: '+90 5xx xxx xx xx',
      fieldChannel: 'Ana Yayın Kanalı / Kullanıcı Adı',
      fieldChannelPh: '@kullaniciadin (Instagram / TikTok / YouTube / Blog)',
      fieldCode: 'Özel Referans Kodu (isteğe bağlı)',
      fieldCodePh: 'Örn. ZEYNEP20 (boş bırakırsan otomatik üretilir)',
      fieldPayoutMethod: 'Ödeme Yöntemi',
      fieldPayoutName: 'Hesap Sahibi Ad Soyad',
      fieldPayoutNamePh: 'Ödeme alıcısının tam adı',
      fieldPayoutAddress: 'IBAN / Cüzdan / Hesap Adresi',
      fieldPayoutAddressPh: 'TR... IBAN, Payoneer e-postası veya USDT adresi',
      fieldPassword: 'Panel Şifresi (isteğe bağlı — canlı takip için)',
      fieldPasswordPh: 'Boş bırakabilirsin veya en az 8 karakter şifre yazabilirsin',
      termsPre: 'Okudum ve kabul ediyorum:',
      termsAffiliateLink: 'Affiliate Sözleşmesi (30 Gün Kuralı)',
      termsAnd: 've',
      termsLegalLink: 'Hizmet & Anti-Fraud Şartları',
      submitBtn: 'Affiliate Profilimi Oluştur ve Kodumu Al',
      submittingBtn: 'Profil oluşturuluyor...',

      successTitle: 'Affiliate profilin aktif!',
      successDesc:
        'Referans kodun ve takip bağlantıların hazır. Aşağıdaki bağlantıları biyografine, Reels/TikTok açıklamalarına veya topluluğuna ekleyerek hemen paylaşabilirsin.',
      yourCodeLabel: 'Referans Kodun',
      rateBadgeLabel: 'Komisyon Oranın',
      linkHomeLabel: 'Ana Sayfa Referans Linki',
      linkJoinLabel: 'Başvuru / Funnel Linki (join.podsy.pro)',
      linkRegisterLabel: 'Doğrudan Kayıt Referans Linki',
      openPartnersBtn: 'Partners Takip Paneline Giriş Yap',
      noPasswordNote:
        'Şifre belirlemediğin için giriş yapmadan sadece yukarıdaki kod ve linklerinle tanıtım yapabilirsin. Hakediş bildirimleri e-posta adresine iletilir.',
      copy: 'Kopyala',
      copied: 'Kopyalandı',

      infoKicker: 'Sistem Bilgi Kartları',
      infoTitle: 'İçerik üretirken bilmen gereken gerçek Podsy Pro modülleri ve fiyatlar',
      infoSubtitle:
        'Takipçilerine tahminle değil, doğrudan sistemin içindeki gerçek araçlara ve resmi fiyatlara dayanarak içerik üretmen için özet bilgi kartları.',
      infoCards: [
        {
          index: '01',
          title: '365 Günlük Rehber Workflow App',
          body: 'Sıfırdan Etsy dijital ürün mağazası kuranlar için 1. günden 365. güne kadar adım adım günlük görev listesi, seri takibi ve sezonluk ürün takvimi tek uygulamada sunulur.',
          fact: 'Gün 1 → Gün 365 · Yapılandırılmış Akış',
        },
        {
          index: '02',
          title: '30+ Tarayıcı İçi Ürün Üretici Uygulama',
          body: 'Photoshop veya ekstra ücretli program kurmadan doğrudan tarayıcıda 300 DPI baskıya hazır dijital ürünler ve kişiselleştirilebilir tasarımlar üretilir; araç kütüphanesi sürekli genişler.',
          fact: '30+ Üretim Stüdyosu · 300 DPI Çıktı',
        },
        {
          index: '03',
          title: '100 Veri Destekli Niş & Etsy Winner Radar',
          body: 'Rastgele ürün denemek yerine pazar verisiyle doğrulanmış 100 kazanan niş, canlı Etsy mağaza/ürün analizi yapan Winner Radar ve Chrome uzantısı panelin içinde hazırdır.',
          fact: '100 Kazanan Niş + Chrome Uzantısı',
        },
        {
          index: '04',
          title: 'Tek Tıkla Mağaza Kurulumu, Mockups & Listing Wizard',
          body: 'Mağaza kimliği ve politikalar tek tıkla hazırlanır; stüdyo Mockup aracı, SEO başlık ve 13 etiket üreten Listing Wizard ile Etsy Kâr Hesaplayıcı tüm listeleme sürecini tek panelde toplar.',
          fact: 'Mockup + Listing Wizard + Kâr Hesaplayıcı',
        },
        {
          index: '05',
          title: 'Resmî Fiyatlandırma & Ömür Boyu Erişim',
          body: 'İlk 100 kurucu üye için tek seferlik ödeme Rp 1.000.000 ($65 USD); kontenjan dolduğunda normal ücret Rp 3.000.000 ($199 USD) olur. Aylık abonelik yoktur; ömür boyu Student erişimi ve Katılım Sertifikası dâhildir.',
          fact: 'Kurucu: Rp 1.000.000 ($65) · Normal: Rp 3.000.000 ($199)',
        },
        {
          index: '06',
          title: 'Bağımsız Ekosistem & Şeffaf Tanıtım',
          body: 'Digital Art House · Podsy Pro Academy, Etsy, Amazon veya Shopee’den bağımsız bir eğitim ve yazılım platformudur. Gelir garantisi verilmez; içerikler gerçek araçlara odaklanmalıdır.',
          fact: 'Digital Art House · %100 Şeffaf Tanıtım',
        },
      ],

      kitKicker: 'İçerik Üretici Kiti',
      kitTitle: 'Sistemin içinden hazır video konuları, paylaşım metinleri ve öğrenci SSS yanıtları',
      kitSubtitle:
        'Her konu doğrudan Podsy Pro içindeki gerçek bir modülü anlatır. Yukarıdan profilini oluşturduğunda referans kodun tüm metinlere otomatik yerleşir.',
      tabHooks: 'Sistem İçi Video Konuları',
      tabCaptions: 'Story & Açıklama Şablonları',
      tabFaq: 'Takipçi Sorularına Yanıtlar',

      hooks: [
        {
          tag: 'Modül 01 · 30+ Tarayıcı İçi Ürün Üretici',
          title: 'Photoshop bilmeden 300 DPI dijital ürün üretimi',
          text: 'Konu: Podsy Pro içindeki 30+ tarayıcı tabanlı ürün üretici ve kişiselleştirme uygulamasını tanıt.\n\nKanca: "Etsy’de dijital ürün satmak isteyip Photoshop öğrenemediği için ertelenenler için doğrudan tarayıcıda çalışan 30+ üretim stüdyosu var."\n\nAnlatılacak Sistem Özelliği: "Podsy Pro Academy içinde bilgisayar kurulumu veya ekstra program aboneliği gerektirmeyen 30+ ürün üretici uygulama ile doğrudan 300 DPI baskıya hazır wall art, planlayıcı ve kişiselleştirilebilir dijital ürünler hazırlanabiliyor."\n\nKapanış: "Sistemi kendi gözünle incelemek için biyografimdeki bağlantıya bakabilirsin. Referans kodum: {CODE} #işbirliği"',
        },
        {
          tag: 'Modül 02 · 100 Kazanan Niş + Winner Radar + Chrome Uzantısı',
          title: 'Etsy’de ne satacağını tahmin etme: Veri destekli niş ve mağaza analizi',
          text: 'Konu: 100 veri destekli kazanan niş listesini, Etsy Winner Radar’ı ve Chrome uzantısını anlat.\n\nKanca: "Etsy mağazalarının çoğunun satış yapamama sebebi tasarım değil, kimsenin aramadığı nişlere ürün yüklemesi."\n\nAnlatılacak Sistem Özelliği: "Podsy Pro’da rastgele fikir aramak yerine pazar verisiyle seçilmiş 100 kazanan niş hazır geliyor. Üstelik Etsy Winner Radar ve Chrome uzantısıyla gerçek Etsy mağazalarını, talep gören listelemeleri ve anahtar kelimeleri doğrudan inceleyebiliyorsun."\n\nKapanış: "Tüm araştırma ve üretim araçlarını incelemek için link biyografide · Kod: {CODE} #affiliate"',
        },
        {
          tag: 'Modül 03 · Tek Tık Kurulum + Mockups + Listing Wizard + Kâr Hesaplayıcı',
          title: 'Ürünü üretmekten Etsy’de yayına almaya kadar tek panel iş akışı',
          text: 'Konu: Tek Tıkla Mağaza Hazırlama, Mockup Composer, Listing Wizard ve Etsy Kâr Hesaplayıcı akışını göster.\n\nKanca: "Dijital ürünü çizmek işin sadece %30’u; asıl zaman yiyen kısım mockup hazırlamak, SEO başlık/13 etiket yazmak ve Etsy kesintilerini hesaplamak."\n\nAnlatılacak Sistem Özelliği: "Podsy Pro panelinde tek tıkla mağaza kimliği ve politikaları kuruluyor, hazır Mockup stüdyosuyla vitrin görseli çıkıyor, Listing Wizard SEO başlık ve 13 etiketi üretiyor, Etsy Kâr Hesaplayıcı da komisyon sonrası net kâr marjını anında gösteriyor."\n\nKapanış: "Detayları incelemek için açıklamadaki linke bakabilirsin · Referans Kodu: {CODE} #işbirliği"',
        },
        {
          tag: 'Modül 04 · 365 Günlük App + Kurucu Fiyat (Rp 1.000.000 / $65)',
          title: 'Aylık yazılım abonelikleri yerine tek seferlik ömür boyu Student erişimi',
          text: 'Konu: 365 Günlük Rehber Workflow App ile tek seferlik kurucu fiyat avantajını karşılaştır.\n\nKanca: "Tasarım uygulaması, mockup sitesi, Etsy SEO aracı ve eğitim için her ay ayrı ayrı abonelik ödemek yerine hepsini tek seferde açan bir sistem düşün."\n\nAnlatılacak Sistem Özelliği: "Podsy Pro Academy’nin ilk 100 kişilik kurucu grubunda 365 Günlük Rehber Uygulama, 30+ ürün üretici, 100 niş, Mockups, Listing Wizard ve Katılım Sertifikası tek seferlik Rp 1.000.000 ($65 USD) — aylık yenileme yok. 100 kontenjan dolunca normal ücret Rp 3.000.000 ($199 USD)."\n\nKapanış: "Gelir garantisi yok, sonuç düzenli uygulamaya bağlı; ama sıfırdan başlayanlar için tüm altyapı tek yerde. Link biyografide · Kod: {CODE} #affiliate"',
        },
      ],
      captions: [
        {
          tag: 'Instagram Story (3 Kare)',
          title: 'Sistemin içindeki araçları tanıtan akış',
          text: 'Kare 1: "Etsy dijital ürün mağazası açmak isteyip tasarım, mockup ve SEO araçlarına ayrı ayrı aylık ödeme yapmak istemeyenler için:"\n\nKare 2: "Podsy Pro Academy tek panelde 365 Günlük Rehber App, 30+ tarayıcı içi ürün üretici, 100 kazanan niş, Etsy Winner Radar, Mockups ve Listing Wizard sunuyor."\n\nKare 3 (Link etiketi): "İlk 100 kişiye tek seferlik Rp 1.000.000 ($65) kurucu fiyatla ömür boyu Student erişimi 👇 Kod: {CODE} · #işbirliği"',
        },
        {
          tag: 'X / LinkedIn Gönderisi',
          title: 'Modül modül Podsy Pro özeti',
          text: 'Etsy’de dijital ürün mağazası kurarken en çok zaman kaybettiren 4 şey: niş bulmak, 300 DPI ürün üretmek, mockup/SEO listeleme hazırlamak ve her gün hangi adımı atacağını planlamak.\n\nPodsy Pro Academy bunları tek çalışma alanında topluyor:\n• 365 Günlük Rehber Workflow App\n• 30+ tarayıcı içi 300 DPI ürün üretici uygulama\n• 100 veri destekli niş + Etsy Winner Radar & Chrome uzantısı\n• Tek Tıkla Mağaza Kurulumu, Mockups, Listing Wizard & Kâr Hesaplayıcı\n\nİlk 100 kurucu koltuk için tek seferlik Rp 1.000.000 ($65 USD), normal fiyat Rp 3.000.000 ($199 USD).\n\nİncelemek için: {LINK} (Kod: {CODE} · #işbirliği)',
        },
        {
          tag: 'WhatsApp / Telegram Topluluk Mesajı',
          title: 'Kısa ve net sistem tanıtımı',
          text: 'Selam arkadaşlar, Etsy dijital ürün (wall art, planlayıcı, kişiselleştirilebilir 300 DPI baskılar) üzerine çalışanlar için tüm araçları tek panelde toplayan Podsy Pro Academy’yi paylaşmak istiyorum.\n\nİçerikte neler var?\n- 365 Günlük Rehber Workflow App\n- 30+ tarayıcı içi ürün üretici uygulama (Photoshop gerektirmez)\n- 100 veri destekli niş + Etsy Winner Radar + Chrome uzantısı\n- Tek tıkla mağaza hazırlama, Mockups, Listing Wizard & Etsy Kâr Hesaplayıcı\n\nİlk 100 kurucu üye için tek seferlik Rp 1.000.000 ($65 USD), aylık abonelik yok.\nİnceleme linki: {LINK}\nReferans kodu: {CODE}\n(#işbirliği — gelir garantisi içermez, uygulamalı eğitim ve yazılım ekosistemidir.)',
        },
      ],
      faqs: [
        {
          q: 'Takipçim "Hiç tasarım, Photoshop veya Etsy deneyimim yok, yapabilir miyim?" derse ne demeliyim?',
          a: '"Photoshop veya önceki e-ticaret tecrübesi gerekmiyor. Podsy Pro içinde doğrudan tarayıcıda çalışan 30+ ürün üretici stüdyo, tek tıkla mağaza hazırlama aracı ve Türkçe/İngilizce/Endonezce 365 günlük adım adım rehber uygulaması hazır geliyor."',
        },
        {
          q: 'Takipçim "Bunun yanında Photoshop, Canva Pro veya ayrı Etsy SEO aracı satın almam gerekir mi?" derse ne demeliyim?',
          a: '"Hayır, ek ücretli yazılım aboneliği zorunlu değil. 30+ ürün üretici uygulama, hazır Mockup stüdyosu, SEO başlık ve 13 etiket üreten Listing Wizard, Etsy Winner Radar, Chrome uzantısı ve Etsy Kâr Hesaplayıcı doğrudan Podsy Pro panelinin içinde yer alıyor."',
        },
        {
          q: 'Takipçim "Eğitimin ücreti ne kadar, her ay para mı kesiliyor?" derse ne demeliyim?',
          a: '"Aylık abonelik veya otomatik yenileme yok. İlk 100 kişilik kurucu dönem ücreti tek seferlik Rp 1.000.000 ($65 USD). Kontenjan dolduğunda normal ücret Rp 3.000.000 ($199 USD) oluyor. Tek ödemeyle ömür boyu Student çalışma alanı erişimi ve Katılım Sertifikası dâhildir."',
        },
        {
          q: 'Takipçim "Katılırsam kesin ne kadar kazanırım, satış garantisi var mı?" derse ne demeliyim?',
          a: 'Kesinlikle net kazanç sözü verme. "Podsy Pro satış veya gelir garantisi vermez; ancak 100 veri destekli niş, 30+ üretim uygulaması ve 365 günlük yol haritası ile teknik engelleri kaldırır. Sonuçlar tamamen düzenli çalışmana ve pazar talebine bağlıdır." şeklinde dürüst yanıt ver.',
        },
        {
          q: 'Takipçim "İade politikası nasıl işliyor?" derse ne demeliyim?',
          a: '"Ödeme onaylandığı anda 30+ yazılım aracı, şablonlar ve eğitim içerikleri anında açıldığı için satın alımlar kesindir ve iade edilmez. Bu yüzden katılmadan önce sistem içeriğini inceleyip net karar vermeni öneririm."',
        },
      ],

      simKicker: '30 Günlük Kazanç Simülatörü',
      simTitle: 'Gerçek eğitim fiyatına göre komisyonunu hesapla',
      simStudents: 'Aylık onaylı öğrenci kaydı',
      simTierLabel: 'Öğrenci kayıt dönemi',
      simTierFounder: 'Kurucu Fiyat (İlk 100)',
      simTierStandard: 'Normal Fiyat',
      simPerSale: 'Satış başı komisyon',
      simRate: 'Komisyon oranı',
      simMonthly: 'Tahmini aylık komisyon',
      simYearly: '12 aylık potansiyel toplam',
      simNote: 'Gerçek Student kayıt ücretleri (Rp 1.000.000 / $65 kurucu, Rp 3.000.000 / $199 normal) üzerinden hesaplanır.',

      doTitle: 'Yapılması Gerekenler',
      dontTitle: 'Kesinlikle Yasak Olanlar',
      dos: [
        'İçeriklerinde #işbirliği veya #affiliate beyanını açıkça paylaş',
        '365 günlük uygulama, 30+ üretim aracı, Winner Radar ve tek seferlik Rp 1.000.000 ($65) kurucu fiyatı doğru aktar',
        'Podsy Pro Academy’nin bağımsız bir eğitim ve yazılım ekosistemi olduğunu belirt',
        'Takipçilere gerçekçi beklenti ve düzenli çalışma vurgusu yap',
      ],
      donts: [
        'Kesin dolar kazancı, pasif gelir garantisi veya sahte satış ekran görüntüsü paylaşmak',
        'Kendi referans linkinle kendine veya aynı IP/telefondan kayıt açmak (self-referral)',
        '"Podsy Pro" veya "Digital Art House" marka kelimelerine ücretli arama reklamı çıkmak',
        'Etsy ile resmî ortaklık veya devlet onaylı diploma iddiasında bulunmak',
      ],
    };
  }

  if (locale === 'id') {
    return {
      kicker: 'Digital Art House · Podsy Pro Academy',
      heroTitle: 'Buat Profil Afiliasi gratis—tanpa wajib daftar kelas berbayar.',
      heroSubtitle:
        'Terbuka untuk kreator konten, pegiat komunitas, dan siapa saja yang ingin berbagi ekosistem Podsy Pro. Buat profil afiliasi dengan cepat, dapatkan kode referral unik, dan raih komisi ' +
        rate +
        '% dari setiap penjualan terverifikasi.',
      heroPrimaryCta: 'Buat Profil Afiliasi',
      heroSecondaryCta: 'Lihat Kit Konten Kreator',
      cycleLabel: 'Siklus 30 Hari · Tanggal Sama Bulan Berikutnya',
      cycleTitle: 'Pembayaran hari ini → Komisi cair tanggal sama bulan depan',
      cycleBody:
        'Komisi atas setiap pembayaran yang disetujui melewati masa verifikasi 30 hari dan siap cair pada tanggal kalender yang sama di bulan berikutnya.',
      cycleExampleToday: 'Jika disetujui hari ini',
      cycleExamplePayout: 'Tanggal matang komisi',
      cycleThreshold: 'Min. pencairan: setara $50 USD · Bank, GoPay, ShopeePay, Payoneer, USDT',

      formSectionKicker: 'Pendaftaran Terbuka & Gratis',
      formSectionTitle: 'Aktifkan Profil Afiliasi Anda Sekarang',
      formSectionDesc:
        'Tidak perlu membeli paket siswa. Isi formulir di bawah ini untuk langsung memperoleh kode referral dan tautan pelacakan aktif.',
      formBullets: [
        'Gratis — tanpa wajib daftar kursus berbayar',
        'Komisi ' + rate + '% dari setiap pendaftaran bersih yang disetujui',
        'Siklus 30 hari: cair pada tanggal yang sama di bulan berikutnya',
        'Opsional: buat kata sandi jika ingin memantau statistik di Dasbor Partners',
      ],
      formGuardTitle: 'Aturan Anti-Fraud & Promosi Jujur',
      formGuardBody:
        'Self-referral, klaim penghasilan pasti, dan iklan kata kunci merek dilarang keras serta menyebabkan hangusnya komisi.',

      fieldName: 'Nama Lengkap',
      fieldNamePh: 'Contoh: Rina Pratama',
      fieldEmail: 'Alamat Email',
      fieldEmailPh: 'nama@domain.com',
      fieldPhone: 'Nomor WhatsApp / Telepon',
      fieldPhonePh: '+62 8xx xxxx xxxx',
      fieldChannel: 'Kanal Utama / Username Media Sosial',
      fieldChannelPh: '@username (TikTok / Instagram / YouTube / Blog)',
      fieldCode: 'Kode Referral Kustom (opsional)',
      fieldCodePh: 'Misal: RINA20 (kosongkan untuk otomatis)',
      fieldPayoutMethod: 'Metode Pencairan Komisi',
      fieldPayoutName: 'Nama Pemilik Rekening / Akun',
      fieldPayoutNamePh: 'Nama lengkap penerima dana',
      fieldPayoutAddress: 'Nomor Rekening / E-Wallet / Alamat USDT',
      fieldPayoutAddressPh: 'No. BCA/Mandiri, nomor GoPay/ShopeePay, atau alamat USDT',
      fieldPassword: 'Kata Sandi Dasbor (opsional — untuk login /partners)',
      fieldPasswordPh: 'Boleh dikosongkan, atau isi minimal 8 karakter',
      termsPre: 'Saya menyetujui',
      termsAffiliateLink: 'Perjanjian Afiliasi (Aturan 30 Hari)',
      termsAnd: 'dan',
      termsLegalLink: 'Syarat Layanan & Anti-Fraud',
      submitBtn: 'Buat Profil Afiliasi & Ambil Kode Saya',
      submittingBtn: 'Membuat profil...',

      successTitle: 'Profil Afiliasi Anda sudah aktif!',
      successDesc:
        'Kode referral dan tautan berbagi Anda siap digunakan. Tempelkan di bio, deskripsi TikTok/Reels, atau komunitas Anda.',
      yourCodeLabel: 'Kode Referral Anda',
      rateBadgeLabel: 'Tarif Komisi',
      linkHomeLabel: 'Tautan Beranda Referral',
      linkJoinLabel: 'Tautan Aplikasi Funnel (join.podsy.pro)',
      linkRegisterLabel: 'Tautan Pendaftaran Langsung',
      openPartnersBtn: 'Masuk ke Dasbor Partners',
      noPasswordNote:
        'Karena Anda tidak menyetel kata sandi, Anda bisa langsung promosi dengan kode dan tautan di atas tanpa perlu login.',
      copy: 'Salin',
      copied: 'Tersalin',

      infoKicker: 'Kartu Informasi Sistem',
      infoTitle: 'Modul nyata Podsy Pro dan harga resmi untuk bahan konten Anda',
      infoSubtitle:
        'Ringkasan akurat fitur di dalam sistem Podsy Pro Academy dan biaya resmi agar promosi Anda jelas, faktual, dan tepercaya.',
      infoCards: [
        {
          index: '01',
          title: 'Aplikasi Workflow 365 Hari',
          body: 'Panduan langkah demi langkah dari Hari 1 sampai Hari 365 untuk membangun toko produk digital Etsy dari nol, lengkap dengan pelacak progres dan kalender produk musiman.',
          fact: 'Hari 1 → Hari 365 · Alur Terstruktur',
        },
        {
          index: '02',
          title: '30+ Studio Pembuat Produk di Browser',
          body: 'Buat produk digital 300 DPI siap cetak dan desain personalisasi langsung di browser tanpa Photoshop atau software berbayar tambahan; koleksi aplikasi terus bertambah.',
          fact: '30+ Studio Produksi · Output 300 DPI',
        },
        {
          index: '03',
          title: '100 Niche Teruji & Etsy Winner Radar',
          body: 'Tersedia 100 niche berbasis data pasar, fitur Etsy Winner Radar untuk riset toko/listing aktif, serta ekstensi Chrome agar siswa tidak menebak-nebak produk.',
          fact: '100 Niche Berbasis Data + Ekstensi Chrome',
        },
        {
          index: '04',
          title: 'Setup Toko Sekali Klik, Mockups & Listing Wizard',
          body: 'Identitas dan kebijakan toko siap dalam sekali klik, dilengkapi Mockup Composer, Listing Wizard (judul SEO & 13 tag), serta Kalkulator Profit Etsy.',
          fact: 'Mockup + Listing Wizard + Kalkulator Profit',
        },
        {
          index: '05',
          title: 'Harga Resmi & Akses Seumur Hidup',
          body: 'Khusus 100 kursi pendiri pertama: sekali bayar Rp 1.000.000 ($65 USD); harga normal Rp 3.000.000 ($199 USD). Tanpa langganan bulanan, akses Student seumur hidup plus Sertifikat Partisipasi.',
          fact: 'Pendiri: Rp 1.000.000 ($65) · Normal: Rp 3.000.000',
        },
        {
          index: '06',
          title: 'Independen & Promosi Transparan',
          body: 'Digital Art House · Podsy Pro Academy independen dari Etsy, Amazon, dan Shopee. Tidak ada jaminan penghasilan—konten wajib menyoroti fitur dan sistem kerja nyata.',
          fact: 'Digital Art House · 100% Transparan',
        },
      ],

      kitKicker: 'Kit Konten Kreator',
      kitTitle: 'Topik video dari dalam sistem, caption & jawaban FAQ calon siswa',
      kitSubtitle:
        'Setiap topik membahas fitur nyata di dalam Podsy Pro. Setelah membuat profil di atas, kode referral Anda otomatis terisi di semua templat.',
      tabHooks: 'Topik Video Dari Dalam Sistem',
      tabCaptions: 'Caption & Story',
      tabFaq: 'Jawaban FAQ Audiens',

      hooks: [
        {
          tag: 'Modul 01 · 30+ Studio Pembuat Produk di Browser',
          title: 'Cara bikin produk digital 300 DPI tanpa Photoshop',
          text: 'Topik: Tunjukkan 30+ aplikasi pembuat produk & personalisasi langsung di browser Podsy Pro.\n\nHook: "Mau jualan produk digital di Etsy tapi nggak bisa Photoshop dan malas bayar software desain tiap bulan?"\n\nFitur Sistem: "Di Podsy Pro Academy sudah tersedia 30+ studio produksi langsung di browser untuk bikin printable wall art, planner, dan desain personalisasi beresolusi 300 DPI tanpa install aplikasi berat."\n\nPenutup: "Cek isi sistem lengkapnya di link bio. Kode referral: {CODE} #affiliate"',
        },
        {
          tag: 'Modul 02 · 100 Niche Teruji + Etsy Winner Radar + Ekstensi Chrome',
          title: 'Berhenti menebak produk: riset 100 niche & analisis toko Etsy nyata',
          text: 'Topik: Jelaskan daftar 100 niche berbasis data, Etsy Winner Radar, dan ekstensi Chrome Podsy Pro.\n\nHook: "Banyak toko Etsy sepi bukan karena desainnya jelek, tapi karena jual produk di niche yang tidak dicari pembeli."\n\nFitur Sistem: "Di Podsy Pro ada 100 niche tervalidasi data plus Etsy Winner Radar dan ekstensi Chrome untuk mengecek permintaan listing, kata kunci, dan kompetitor secara langsung."\n\nPenutup: "Lihat semua alat riset dan produksinya di link bio · Kode: {CODE} #affiliate"',
        },
        {
          tag: 'Modul 03 · Setup Sekali Klik + Mockups + Listing Wizard + Kalkulator Profit',
          title: 'Alur lengkap dari nol sampai listing SEO siap terbit di satu panel',
          text: 'Topik: Bahas Setup Toko Sekali Klik, Mockup Composer, Listing Wizard (judul + 13 tag), dan Kalkulator Profit Etsy.\n\nHook: "Bikin file produk itu baru sebagian—yang bikin pemula berhenti biasanya mockup, SEO 13 tag Etsy, dan hitung biaya potongan."\n\nFitur Sistem: "Podsy Pro menyatukan setup identitas toko sekali klik, studio Mockup, Listing Wizard otomatis untuk judul & 13 tag, serta Kalkulator Profit Etsy agar margin bersih langsung terlihat."\n\nPenutup: "Detail workspace lengkapnya ada di link bio · Kode: {CODE} #affiliate"',
        },
        {
          tag: 'Modul 04 · Aplikasi 365 Hari + Harga Pendiri Rp 1.000.000',
          title: 'Tanpa langganan bulanan: 30+ aplikasi + App 365 Hari sekali bayar Rp 1.000.000',
          text: 'Topik: Bandingkan biaya langganan bulanan banyak alat terpisah vs harga pendiri sekali bayar Rp 1.000.000 (kuota 100 orang).\n\nHook: "Daripada tiap bulan bayar aplikasi desain, situs mockup, dan tools SEO Etsy secara terpisah..."\n\nFitur Sistem: "Untuk 100 peserta pendiri pertama, Podsy Pro Academy memberikan Aplikasi Workflow 365 Hari, 30+ studio produk, 100 niche, Mockups, Listing Wizard, dan Sertifikat Partisipasi cukup sekali bayar Rp 1.000.000 (normal Rp 3.000.000), akses seumur hidup."\n\nPenutup: "Tidak ada janji kaya instan, hasil tetap tergantung konsistensi—tapi seluruh sistemnya rapi di satu tempat. Link di bio · Kode: {CODE} #affiliate"',
        },
      ],
      captions: [
        {
          tag: 'Instagram Story (3 Slide)',
          title: 'Kenalkan fitur inti Podsy Pro',
          text: 'Slide 1: "Yang bikin pemula mandek saat mulai toko produk digital Etsy: bingung niche, nggak bisa Photoshop, dan ribet bikin mockup + SEO."\n\nSlide 2: "Di Podsy Pro Academy, Aplikasi 365 Hari, 30+ studio browser 300 DPI, 100 niche, Etsy Winner Radar, Mockups, dan Listing Wizard ada di satu panel."\n\nSlide 3 (Stiker Link): "Khusus 100 kursi pendiri: sekali bayar Rp 1.000.000 (normal Rp 3.000.000), tanpa biaya bulanan 👇 Kode: {CODE} · #affiliate"',
        },
        {
          tag: 'Postingan X / LinkedIn / Threads',
          title: 'Ringkasan modul sistem Podsy Pro',
          text: 'Membangun toko produk digital Etsy dari nol jauh lebih terarah kalau alat riset dan produksinya ada di satu tempat.\n\nIsi Podsy Pro Academy:\n• Aplikasi Workflow 365 Hari\n• 30+ studio pembuat produk 300 DPI langsung di browser\n• 100 niche teruji + Etsy Winner Radar & ekstensi Chrome\n• Setup toko sekali klik, Mockups, Listing Wizard & Kalkulator Profit Etsy\n\nBiaya pendiri (kuota 100 orang): sekali bayar Rp 1.000.000 (normal Rp 3.000.000), akses seumur hidup.\n\nCek detailnya: {LINK} (Kode: {CODE} · #affiliate)',
        },
        {
          tag: 'Pesan Komunitas / WhatsApp',
          title: 'Ringkasan informatif untuk grup',
          text: 'Halo teman-teman, buat yang sedang membangun toko produk digital Etsy (printable wall art, planner, desain personalisasi 300 DPI), ini ekosistem yang cukup lengkap:\n\nPodsy Pro Academy:\n- Aplikasi Workflow 365 Hari\n- 30+ studio pembuat produk di browser (tanpa Photoshop)\n- 100 niche berbasis data + Etsy Winner Radar + ekstensi Chrome\n- Setup toko sekali klik, Mockups, Listing Wizard & Kalkulator Profit\n\nKhusus 100 peserta pendiri: sekali bayar Rp 1.000.000 (normal Rp 3.000.000), tanpa langganan bulanan.\nLink info: {LINK}\nKode Referral: {CODE}\n(#affiliate — tanpa jaminan penghasilan, fokus edukasi & alat kerja)',
        },
      ],
      faqs: [
        {
          q: 'Kalau audiens bertanya: "Saya nol pengalaman desain & Etsy, apakah bisa ikut?"',
          a: '"Bisa. Tidak butuh keahlian Photoshop atau pengalaman e-commerce sebelumnya. Di dalam Podsy Pro sudah ada 30+ studio pembuat produk langsung di browser, setup toko sekali klik, dan Aplikasi 365 Hari berbahasa Indonesia, Inggris, dan Turki."',
        },
        {
          q: 'Kalau audiens bertanya: "Apakah nanti harus beli Photoshop, Canva Pro, atau tools SEO lain?"',
          a: '"Tidak wajib berlangganan software tambahan. 30+ aplikasi pembuat produk, Mockup Composer, Listing Wizard, Etsy Winner Radar, ekstensi Chrome, dan Kalkulator Profit Etsy sudah termasuk di dalam panel Podsy Pro."',
        },
        {
          q: 'Kalau audiens bertanya: "Berapa biayanya? Apakah ada tagihan bulanan?"',
          a: '"Tidak ada biaya bulanan atau auto-renewal. Untuk 100 kursi pendiri pertama, biayanya sekali bayar Rp 1.000.000 ($65 USD) untuk akses Student seumur hidup dan Sertifikat Partisipasi. Setelah kuota habis, harga kembali normal Rp 3.000.000 ($199 USD)."',
        },
        {
          q: 'Kalau audiens bertanya: "Apakah ada jaminan pasti laris atau penghasilan pasti?"',
          a: 'Jawab jujur bahwa tidak ada jaminan penghasilan. "Podsy Pro menyediakan 30+ alat produksi, 100 niche berbasis data, dan panduan 365 hari—hasil akhir sepenuhnya bergantung pada konsistensi praktik dan permintaan pasar."',
        },
        {
          q: 'Kalau audiens bertanya: "Bagaimana kebijakan refund-nya?"',
          a: '"Karena seluruh 30+ aplikasi digital, templat, dan materi langsung terbuka seketika setelah pembayaran diverifikasi, semua pembelian bersifat final dan tidak dapat di-refund. Pastikan pelajari isi programnya dulu sebelum mendaftar."',
        },
      ],

      simKicker: 'Kalkulator Komisi 30 Hari',
      simTitle: 'Hitung komisi dari harga resmi kelas',
      simStudents: 'Siswa terverifikasi per bulan',
      simTierLabel: 'Periode harga siswa',
      simTierFounder: 'Harga Pendiri (100 Kursi)',
      simTierStandard: 'Harga Normal',
      simPerSale: 'Komisi per penjualan',
      simRate: 'Tarif komisi',
      simMonthly: 'Estimasi komisi bulanan',
      simYearly: 'Potensi total 12 bulan',
      simNote: 'Dihitung dari biaya resmi Student (Pendiri Rp 1.000.000 / $65, Normal Rp 3.000.000 / $199).',

      doTitle: 'Wajib Dilakukan',
      dontTitle: 'Dilarang Keras',
      dos: [
        'Sertakan keterangan #affiliate atau #partner dengan jelas',
        'Fokus pada fitur nyata: Aplikasi 365 Hari, 30+ studio browser, Winner Radar & harga pendiri Rp 1.000.000',
        'Jelaskan Podsy Pro Academy secara jujur sebagai ekosistem edukasi & alat independen',
      ],
      donts: [
        'Menjanjikan penghasilan pasti atau memalsukan tangkapan layar penjualan',
        'Melakukan self-referral (mendaftar pakai tautan sendiri / IP & perangkat sama)',
        'Memasang iklan berbayar pada kata kunci merek "Podsy Pro" atau "Digital Art House"',
      ],
    };
  }

  return {
    kicker: 'Digital Art House · Podsy Pro Academy',
    heroTitle: 'Create your Affiliate Profile — no paid student registration required.',
    heroSubtitle:
      'Open to content creators, educators, designers, and community builders. Activate your free affiliate profile in minutes, claim your unique referral code, and earn ' +
      rate +
      '% commission on every verified enrollment.',
    heroPrimaryCta: 'Create Affiliate Profile',
    heroSecondaryCta: 'Explore Creator Content Kit',
    cycleLabel: '30-Day Maturity · Same Day Next Month',
    cycleTitle: 'Payment approved today → Commission payable on the same day next month',
    cycleBody:
      'Every approved referral payment clears a 30-day anti-fraud and chargeback hold, maturing for payout on the exact same calendar day of the following month.',
    cycleExampleToday: 'If approved today',
    cycleExamplePayout: 'Commission maturity date',
    cycleThreshold: 'Min payout threshold: $50 USD equivalent · Bank, Payoneer, GoPay, ShopeePay, USDT',

    formSectionKicker: 'Open Free Registration',
    formSectionTitle: 'Activate Your Affiliate Profile in 60 Seconds',
    formSectionDesc:
      'No course purchase or student account needed. Fill out your creator and payout details below to receive your live referral code and tracking links immediately.',
    formBullets: [
      'Zero paid enrollment required to start promoting',
      rate + '% commission on verified net enrollments',
      '30-day cycle: commissions mature on the same calendar day next month',
      'Optional password if you also want live tracking inside the Partners Dashboard',
    ],
    formGuardTitle: 'Strict Anti-Fraud & Honest Promotion Standard',
    formGuardBody:
      'Self-referrals, fake income promises, and brand-keyword ad bidding are strictly prohibited and result in immediate commission forfeiture.',

    fieldName: 'Full Name',
    fieldNamePh: 'e.g. Alex Carter',
    fieldEmail: 'Email Address',
    fieldEmailPh: 'you@domain.com',
    fieldPhone: 'Phone / WhatsApp',
    fieldPhonePh: '+1 / +44 / +90 / +62 ...',
    fieldChannel: 'Primary Channel / Social Handle',
    fieldChannelPh: '@yourhandle (TikTok / Instagram / YouTube / Newsletter)',
    fieldCode: 'Custom Referral Code (optional)',
    fieldCodePh: 'e.g. ALEX20 (leave blank to auto-generate)',
    fieldPayoutMethod: 'Preferred Payout Method',
    fieldPayoutName: 'Account Holder Full Name',
    fieldPayoutNamePh: 'Exact recipient name',
    fieldPayoutAddress: 'IBAN / Account / Wallet Address',
    fieldPayoutAddressPh: 'Bank IBAN, Payoneer email, e-wallet number, or USDT wallet',
    fieldPassword: 'Dashboard Password (optional — for /partners login)',
    fieldPasswordPh: 'Leave empty or enter 8+ characters to enable dashboard sign-in',
    termsPre: 'I have read and accept the',
    termsAffiliateLink: 'Affiliate Agreement (30-Day Rule)',
    termsAnd: 'and',
    termsLegalLink: 'Terms & Anti-Fraud Policy',
    submitBtn: 'Create Affiliate Profile & Get My Code',
    submittingBtn: 'Creating profile...',

    successTitle: 'Your Affiliate Profile is live!',
    successDesc:
      'Your unique referral code and tracking links are active right now. Copy any link below for your bio, video descriptions, or community posts.',
    yourCodeLabel: 'Your Referral Code',
    rateBadgeLabel: 'Commission Rate',
    linkHomeLabel: 'Main Site Referral Link',
    linkJoinLabel: 'Application Funnel Link (join.podsy.pro)',
    linkRegisterLabel: 'Direct Registration Referral Link',
    openPartnersBtn: 'Open Partners Tracking Dashboard',
    noPasswordNote:
      'Since you skipped setting a password, you can promote immediately with your code and links above without needing to sign in.',
    copy: 'Copy',
    copied: 'Copied',

    infoKicker: 'System Information Cards',
    infoTitle: 'Real Podsy Pro modules and official pricing for accurate content',
    infoSubtitle:
      'Use these verified reference cards to build high-trust educational content directly around the real tools and pricing inside Podsy Pro Academy.',
    infoCards: [
      {
        index: '01',
        title: '365-Day Guided Workflow App',
        body: 'A structured Day 1 to Day 365 operating roadmap for building an Etsy digital product store from scratch, complete with daily checklists, streaks, and seasonal calendars.',
        fact: 'Day 1 → Day 365 · Structured Roadmap',
      },
      {
        index: '02',
        title: '30+ Browser Product Generator Apps',
        body: 'Create 300 DPI print-ready digital products and personalized designs directly inside the browser with zero Photoshop or paid desktop software required; the library keeps expanding.',
        fact: '30+ Browser Studios · 300 DPI Export',
      },
      {
        index: '03',
        title: '100 Data-Backed Niches & Etsy Winner Radar',
        body: 'Skip guessing what to sell with 100 validated winning niches, live Etsy shop and listing analysis in Etsy Winner Radar, plus the companion Chrome Extension.',
        fact: '100 Winning Niches + Chrome Extension',
      },
      {
        index: '04',
        title: 'One-Click Store Setup, Mockups & Listing Wizard',
        body: 'Generate shop identity and policies in one click, stage designs in the Mockup Composer, generate SEO titles & 13 tags in the Listing Wizard, and check margins in the Etsy Profit Calculator.',
        fact: 'Mockups + Listing Wizard + Profit Calculator',
      },
      {
        index: '05',
        title: 'Official Tuition & Lifetime Access',
        body: 'Founder pricing for the first 100 seats is a one-time payment of Rp 1.000.000 ($65 USD); standard tuition is Rp 3.000.000 ($199 USD). No monthly subscriptions—includes lifetime Student access and a QR Certificate.',
        fact: 'Founder: Rp 1.000.000 ($65) · Standard: Rp 3.000.000 ($199)',
      },
      {
        index: '06',
        title: 'Independent Platform & Strict Compliance',
        body: 'Digital Art House · Podsy Pro Academy is completely independent from Etsy, Amazon, and Shopee. Zero income is ever guaranteed; content must focus on real workspace tools.',
        fact: 'Digital Art House · 100% Honest Promotion',
      },
    ],

    kitKicker: 'Creator Content Kit',
    kitTitle: 'In-system video topics, captions & prospective-student FAQ replies',
    kitSubtitle:
      'Every topic highlights a real module inside Podsy Pro Academy. Once you create your profile above, your referral code auto-fills inside every template.',
    tabHooks: 'In-System Video Topics',
    tabCaptions: 'Stories & Captions',
    tabFaq: 'Audience FAQ Replies',

    hooks: [
      {
        tag: 'Module 01 · 30+ Browser Product Generator Apps',
        title: 'Create 300 DPI digital products in your browser without Photoshop',
        text: 'Topic: Showcase the 30+ browser-based product & personalization generator studios inside Podsy Pro.\n\nHook: "Want to sell digital products on Etsy without learning Photoshop or paying monthly for design software?"\n\nReal System Feature: "Podsy Pro Academy gives you 30+ browser-based generator studios that output print-ready 300 DPI wall art, planners, and personalized designs directly from one workspace."\n\nCTA: "Explore the full workspace via the link in my bio — referral code: {CODE}. #affiliate"',
      },
      {
        tag: 'Module 02 · 100 Winning Niches + Etsy Winner Radar + Chrome Extension',
        title: 'Stop guessing what to sell: 100 niches & live Etsy shop intelligence',
        text: 'Topic: Walk through the 100 data-backed niches, Etsy Winner Radar, and Chrome Extension.\n\nHook: "Most new Etsy digital shops stall not because of bad designs, but because they launch in niches nobody searches for."\n\nReal System Feature: "Inside Podsy Pro, you start from 100 data-backed winning niches and inspect live Etsy shops, listings, and keywords with Etsy Winner Radar and the built-in Chrome Extension."\n\nCTA: "Check out the full research & production toolkit in my bio · Code: {CODE} #affiliate"',
      },
      {
        tag: 'Module 03 · One-Click Store Setup + Mockups + Listing Wizard + Profit Calculator',
        title: 'From blank shop to SEO-ready Etsy listing in one workspace',
        text: 'Topic: Highlight One-Click Store Setup, Mockup Composer, SEO Listing Wizard (13 tags), and Etsy Profit Calculator.\n\nHook: "Making a digital file is only part of the job—staging mockups, writing SEO titles and 13 tags, and calculating Etsy fees is where beginners get stuck."\n\nReal System Feature: "Podsy Pro bundles One-Click Store Setup, studio Mockups, an SEO Listing Wizard with 13 tags, and an Etsy Profit Calculator so the entire publishing workflow happens in one dashboard."\n\nCTA: "See everything inside via the link in my bio · Referral code: {CODE} #partner"',
      },
      {
        tag: 'Module 04 · 365-Day Workflow App + One-Time Founder Rate ($65 / Rp 1.000.000)',
        title: 'No monthly software stack: one-time lifetime Student access',
        text: 'Topic: Compare monthly SaaS subscriptions vs Podsy Pro’s one-time founder cohort (first 100 seats).\n\nHook: "Instead of paying monthly subscriptions for design software, mockup tools, and Etsy SEO apps separately..."\n\nReal System Feature: "Podsy Pro Academy’s 100-seat founding batch includes the 365-Day Workflow App, 30+ product apps, 100 niches, Mockups, Listing Wizard, and Participation Certificate for a one-time $65 USD (Rp 1.000.000) — standard tuition is $199 (Rp 3.000.000)."\n\nCTA: "No guaranteed income—results depend on execution—but every tool is built in. Link in bio · Code: {CODE} #affiliate"',
      },
    ],
    captions: [
      {
        tag: 'Instagram Story (3 Frames)',
        title: 'Inside-the-system feature walkthrough',
        text: 'Frame 1: "Trying to launch an Etsy digital shop without juggling 5 separate monthly subscriptions?"\n\nFrame 2: "Podsy Pro Academy combines the 365-Day Workflow App, 30+ browser 300 DPI product apps, 100 winning niches, Etsy Winner Radar, Mockups, and Listing Wizard in one dashboard."\n\nFrame 3 (Link sticker): "First 100 founding seats are one-time $65 (Rp 1.000.000), no monthly fee 👇 Code: {CODE} (#affiliate)"',
      },
      {
        tag: 'X / LinkedIn Post',
        title: 'Module-by-module Podsy Pro overview',
        text: 'Launching an Etsy digital product shop gets much simpler when research, design, and listing live in one workspace.\n\nWhat is inside Podsy Pro Academy:\n• 365-Day Guided Workflow App\n• 30+ browser-based 300 DPI product generator apps\n• 100 data-backed niches + Etsy Winner Radar & Chrome Extension\n• One-Click Store Setup, Mockups, Listing Wizard & Etsy Profit Calculator\n\nFounder rate (first 100 seats): one-time $65 USD / Rp 1.000.000 (standard $199 / Rp 3.000.000), lifetime Student access.\n\nExplore it here: {LINK} (Code: {CODE} · #affiliate)',
      },
      {
        tag: 'WhatsApp / Telegram Community Post',
        title: 'Clear system summary',
        text: 'Sharing an all-in-one workspace for anyone building a 300 DPI digital product shop on Etsy (wall art, planners, personalized printables):\n\nPodsy Pro Academy includes:\n- 365-Day Guided Workflow App\n- 30+ browser product generator apps (no Photoshop required)\n- 100 validated niches + Etsy Winner Radar + Chrome Extension\n- One-Click Store Setup, Mockups, Listing Wizard & Profit Calculator\n\nFounder batch (100 seats): one-time $65 / Rp 1.000.000, no recurring fees.\nDetails: {LINK}\nReferral code: {CODE}\n(#affiliate — educational & software tools, no guaranteed earnings)',
      },
    ],
    faqs: [
      {
        q: 'What if a follower asks: "I have zero Photoshop or Etsy experience—can I use this?"',
        a: '"Yes. No Photoshop or e-commerce background is needed. Podsy Pro includes 30+ browser-based product generator studios, One-Click Store Setup, and the 365-Day Guided App in English, Turkish, and Indonesian."',
      },
      {
        q: 'What if a follower asks: "Do I also need to buy Photoshop, Canva Pro, or separate Etsy SEO apps?"',
        a: '"No extra paid subscriptions are required. The 30+ product apps, Mockup Composer, SEO Listing Wizard (titles & 13 tags), Etsy Winner Radar, Chrome Extension, and Etsy Profit Calculator are all built directly into Podsy Pro."',
      },
      {
        q: 'What if a follower asks: "How much does it cost—is it a monthly subscription?"',
        a: '"There is no monthly subscription or auto-renewal. The first 100 founding seats are a one-time payment of $65 USD (Rp 1.000.000) for lifetime Student workspace access and a Participation Certificate. Standard tuition is $199 USD (Rp 3.000.000)."',
      },
      {
        q: 'What if a follower asks: "How much money am I guaranteed to make?"',
        a: 'Always state clearly that no income is guaranteed. "Podsy Pro provides 30+ production tools, 100 niche datasets, and a 365-day workflow—actual results depend entirely on consistency, product quality, and marketplace demand."',
      },
      {
        q: 'What if a follower asks: "What is the refund policy?"',
        a: '"Because all 30+ browser tools, templates, and training modules unlock immediately upon verification, all approved purchases are final and non-refundable. Review the full workspace details carefully before enrolling."',
      },
    ],

    simKicker: '30-Day Commission Estimator',
    simTitle: 'Calculate earnings from real tuition rates',
    simStudents: 'Verified enrollments per month',
    simTierLabel: 'Student enrollment tier',
    simTierFounder: 'Founder Rate (First 100)',
    simTierStandard: 'Standard Rate',
    simPerSale: 'Commission per sale',
    simRate: 'Commission rate',
    simMonthly: 'Estimated monthly commission',
    simYearly: 'Estimated 12-month total',
    simNote: 'Calculated from official Student tuition (Founder $65 / Rp 1.000.000, Standard $199 / Rp 3.000.000).',

    doTitle: 'Recommended Practices',
    dontTitle: 'Strictly Prohibited',
    dos: [
      'Always include clear #affiliate or #partner disclosure on posts and videos',
      'Highlight real modules: 365-Day App, 30+ browser studios, Winner Radar, and the one-time $65 / Rp 1.000.000 founder rate',
      'Describe Podsy Pro Academy accurately as an independent education & software platform',
    ],
    donts: [
      'Promising guaranteed income, passive wealth, or using fake sales screenshots',
      'Self-referrals across matching email, phone, IP, device, or payout account',
      'Bidding on "Podsy Pro" or "Digital Art House" brand keywords in paid ads',
    ],
  };
}

export function PublicAffiliateHubClient({
  locale,
  defaultCommissionPercent,
  partnersUrl,
  initialCurrency,
}: PublicAffiliateHubClientProps) {
  const c = useMemo(
    () => getCopy(locale, defaultCommissionPercent),
    [locale, defaultCommissionPercent]
  );

  // Live 30-day same-day-next-month example calculated from today
  const liveWindow = useMemo(() => {
    const nowIso = new Date().toISOString();
    const win = getNextAffiliatePayoutWindow(nowIso);
    const fmtLocale = locale === 'tr' ? 'tr-TR' : locale === 'id' ? 'id-ID' : 'en-GB';
    const todayLabel = new Date().toLocaleDateString(fmtLocale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const nextLabel =
      locale === 'tr'
        ? win.windowLabelTr
        : locale === 'id'
          ? win.windowLabelId
          : win.windowLabelEn;
    return { todayLabel, nextLabel };
  }, [locale]);

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [channelHandle, setChannelHandle] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [payoutMethod, setPayoutMethod] = useState<string>('bank');
  const [payoutAccountName, setPayoutAccountName] = useState('');
  const [payoutAddress, setPayoutAddress] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedAffiliateProfile | null>(null);

  // Content kit + copy + simulator state
  const [activeTab, setActiveTab] = useState<ContentTab>('hooks');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [simReferrals, setSimReferrals] = useState(10);
  const [simTier, setSimTier] = useState<SimTier>('founder');
  const [simCurrency, setSimCurrency] = useState<SimCurrency>(
    initialCurrency ?? (locale === 'en' ? 'USD' : 'IDR')
  );

  const activeCode = created?.referralCode || 'YOURCODE';
  const activeLink =
    created?.links.home ||
    `https://podsy.pro/${locale === 'en' ? '' : `${locale}/`}?ref=${activeCode}`;

  const unitPrice = TUITION_PRICES[simCurrency][simTier];
  const perSaleEst = Math.round(unitPrice * (defaultCommissionPercent / 100));
  const monthlyEst = perSaleEst * simReferrals;
  const yearlyEst = monthlyEst * 12;

  function formatSimMoney(amount: number, currency: SimCurrency): string {
    if (currency === 'IDR') {
      return `Rp ${amount.toLocaleString('id-ID')}`;
    }
    return `$${amount.toLocaleString('en-US')}`;
  }

  function hydrateTemplate(raw: string): string {
    return raw.replaceAll('{CODE}', activeCode).replaceAll('{LINK}', activeLink);
  }

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!acceptTerms) {
      setErrorMsg(
        locale === 'tr'
          ? 'Devam etmek için Affiliate Sözleşmesi ve Anti-Fraud şartlarını onaylamalısınız.'
          : locale === 'id'
            ? 'Anda wajib menyetujui Perjanjian Afiliasi dan kebijakan Anti-Fraud.'
            : 'Please accept the Affiliate Agreement and Anti-Fraud Policy to continue.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/affiliate/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          channel_handle: channelHandle,
          custom_code: customCode,
          payout_method: payoutMethod,
          payout_account_name: payoutAccountName,
          payout_address: payoutAddress,
          password,
          preferred_locale: locale,
          accept_affiliate_terms: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || 'Request failed. Please check your details.');
      } else {
        setCreated(data as CreatedAffiliateProfile);
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      {/* 1. Editorial Asymmetric Hero */}
      <section className="border-b border-neutral-200 bg-white dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F1641E]">
              {c.kicker}
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.15rem,4.1vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-balance text-[#212121] dark:text-white">
              {c.heroTitle}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
              {c.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#create-profile"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-6 py-3.5 text-sm font-bold text-white shadow-[0_10px_28px_-8px_rgba(241,100,30,0.5)] transition hover:bg-[#D95314]"
              >
                {c.heroPrimaryCta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#content-kit"
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-3.5 text-sm font-semibold text-[#212121] transition hover:border-[#212121] dark:border-white/15 dark:bg-transparent dark:text-white dark:hover:border-white/40"
              >
                {c.heroSecondaryCta}
              </a>
            </div>
          </div>

          {/* Right: Live 30-Day Same-Day-Next-Month Payout Visualizer */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-neutral-200 bg-[#FAFAFA] p-6 sm:p-7 dark:border-white/10 dark:bg-[#16161A]">
              <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-[#F1641E]">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                {c.cycleLabel}
              </div>
              <h2 className="mt-3 font-display text-xl font-bold leading-snug text-[#212121] dark:text-white">
                {c.cycleTitle}
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                {c.cycleBody}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#111114]">
                  <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    {c.cycleExampleToday}
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#212121] dark:text-white">
                    {liveWindow.todayLabel}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F1641E]/35 bg-[#FFF6F1] p-4 dark:border-[#F1641E]/35 dark:bg-[#F1641E]/10">
                  <p className="text-[11px] font-medium text-[#B84711] dark:text-orange-300">
                    {c.cycleExamplePayout}
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#F1641E]">
                    {liveWindow.nextLabel}
                  </p>
                </div>
              </div>

              <p className="mt-4 border-t border-neutral-200 pt-3.5 text-[11px] leading-relaxed text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                {c.cycleThreshold}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Open Affiliate Profile Creator */}
      <section id="create-profile" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Explanation */}
          <div className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
              {c.formSectionKicker}
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#212121] dark:text-white">
              {c.formSectionTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              {c.formSectionDesc}
            </p>

            <ul className="mt-6 space-y-3 text-sm text-neutral-700 dark:text-neutral-300">
              {c.formBullets.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
              <div className="flex items-center gap-2 text-xs font-bold text-[#212121] dark:text-white">
                <ShieldCheck className="h-4 w-4 text-[#F1641E]" aria-hidden="true" />
                {c.formGuardTitle}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                {c.formGuardBody}
              </p>
            </div>
          </div>

          {/* Right Form or Instant Success Card */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8 dark:border-white/10 dark:bg-[#151518]">
              {created ? (
                <div className="space-y-6">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-2xl font-extrabold text-[#212121] dark:text-white">
                        {c.successTitle}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                        {c.successDesc}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#F1641E]/35 bg-[#FFF6F1] p-4 dark:bg-[#F1641E]/10">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B84711] dark:text-orange-300">
                        {c.yourCodeLabel}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-2xl font-extrabold tracking-tight text-[#212121] dark:text-white">
                          {created.referralCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText('code', created.referralCode)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#F1641E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D95314]"
                        >
                          {copiedId === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedId === 'code' ? c.copied : c.copy}
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-neutral-200 bg-[#FAFAFA] p-4 dark:border-white/10 dark:bg-[#111114]">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                        {c.rateBadgeLabel}
                      </p>
                      <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#F1641E]">
                        %{created.commissionRatePercent}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { id: 'link-home', label: c.linkHomeLabel, url: created.links.home },
                      { id: 'link-join', label: c.linkJoinLabel, url: created.links.join },
                      { id: 'link-reg', label: c.linkRegisterLabel, url: created.links.register },
                    ].map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-neutral-200 bg-[#FAFAFA] p-3.5 dark:border-white/10 dark:bg-[#111114]"
                      >
                        <p className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                          {item.label}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <code className="min-w-0 flex-1 truncate font-mono text-xs text-[#212121] dark:text-neutral-200">
                            {item.url}
                          </code>
                          <button
                            type="button"
                            onClick={() => copyText(item.id, item.url)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-[#1B1B20] dark:text-white"
                          >
                            {copiedId === item.id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                            {copiedId === item.id ? c.copied : c.copy}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {created.hasPasswordLogin ? (
                    <a
                      href={created.partnersUrl || partnersUrl}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#212121] px-5 py-3 text-sm font-bold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-[#111113] dark:hover:bg-neutral-200"
                    >
                      {c.openPartnersBtn}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <p className="rounded-xl border border-neutral-200 bg-[#FAFAFA] px-4 py-3 text-xs leading-relaxed text-neutral-600 dark:border-white/10 dark:bg-[#111114] dark:text-neutral-400">
                      {c.noPasswordNote}
                    </p>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        {c.fieldName} *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={c.fieldNamePh}
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        {c.fieldEmail} *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={c.fieldEmailPh}
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        {c.fieldPhone} *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={c.fieldPhonePh}
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        {c.fieldChannel} *
                      </label>
                      <input
                        type="text"
                        required
                        value={channelHandle}
                        onChange={(e) => setChannelHandle(e.target.value)}
                        placeholder={c.fieldChannelPh}
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        {c.fieldPayoutMethod} *
                      </label>
                      <select
                        value={payoutMethod}
                        onChange={(e) => setPayoutMethod(e.target.value)}
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                      >
                        {PAYOUT_METHODS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label[locale]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        {c.fieldPayoutName} *
                      </label>
                      <input
                        type="text"
                        required
                        value={payoutAccountName}
                        onChange={(e) => setPayoutAccountName(e.target.value)}
                        placeholder={c.fieldPayoutNamePh}
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      {c.fieldPayoutAddress} *
                    </label>
                    <input
                      type="text"
                      required
                      value={payoutAddress}
                      onChange={(e) => setPayoutAddress(e.target.value)}
                      placeholder={c.fieldPayoutAddressPh}
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        {c.fieldCode}
                      </label>
                      <input
                        type="text"
                        value={customCode}
                        onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                        placeholder={c.fieldCodePh}
                        maxLength={20}
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 font-mono text-sm uppercase text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        {c.fieldPassword}
                      </label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={c.fieldPasswordPh}
                        autoComplete="new-password"
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-neutral-200 bg-[#FAFAFA] p-3.5 text-xs leading-relaxed text-neutral-700 dark:border-white/10 dark:bg-[#111114] dark:text-neutral-300">
                    <input
                      type="checkbox"
                      checked={acceptTerms}
                      onChange={(e) => setAcceptTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-[#F1641E]"
                    />
                    <span>
                      {c.termsPre}{' '}
                      <Link
                        href="/legal/affiliate"
                        target="_blank"
                        className="font-semibold text-[#F1641E] underline underline-offset-2"
                      >
                        {c.termsAffiliateLink}
                      </Link>{' '}
                      {c.termsAnd}{' '}
                      <Link
                        href="/legal/terms"
                        target="_blank"
                        className="font-semibold text-[#F1641E] underline underline-offset-2"
                      >
                        {c.termsLegalLink}
                      </Link>
                      .
                    </span>
                  </label>

                  {errorMsg && (
                    <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-6 py-3.5 text-sm font-bold text-white shadow-[0_10px_26px_-8px_rgba(241,100,30,0.45)] transition hover:bg-[#D95314] disabled:opacity-60"
                  >
                    {submitting ? c.submittingBtn : c.submitBtn}
                    {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. System Information Cards for Content Creators */}
      <section className="border-y border-neutral-200 bg-white py-16 lg:py-20 dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
              {c.infoKicker}
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#212121] dark:text-white">
              {c.infoTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              {c.infoSubtitle}
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {c.infoCards.map((card, idx) => {
              const Icons = [Users, Layers, Sparkles, BookOpen, Wallet, ShieldCheck];
              const Icon = Icons[idx % Icons.length];
              return (
                <article
                  key={card.index}
                  className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-[#FAFAFA] p-6 transition hover:border-[#F1641E]/50 dark:border-white/10 dark:bg-[#16161A]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#F1641E]">
                        {card.index}
                      </span>
                      <Icon className="h-4 w-4 text-neutral-400" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-[#212121] dark:text-white">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      {card.body}
                    </p>
                  </div>
                  <p className="mt-5 border-t border-neutral-200 pt-3 font-mono text-[11px] font-semibold text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                    {card.fact}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Interactive Content Kit & 30-Day Earnings Simulator */}
      <section id="content-kit" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left 8 cols: Copyable Content Kit */}
          <div className="lg:col-span-8">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
              {c.kitKicker}
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#212121] dark:text-white">
              {c.kitTitle}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              {c.kitSubtitle}
            </p>

            {/* Tabs */}
            <div className="mt-6 flex flex-wrap gap-2 border-b border-neutral-200 pb-3 dark:border-white/10">
              {(
                [
                  { id: 'hooks', label: c.tabHooks },
                  { id: 'captions', label: c.tabCaptions },
                  { id: 'faq', label: c.tabFaq },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                    activeTab === tab.id
                      ? 'bg-[#212121] text-white dark:bg-white dark:text-[#111113]'
                      : 'bg-white text-neutral-600 hover:text-[#212121] dark:bg-[#151518] dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-6 space-y-4">
              {activeTab === 'hooks' &&
                c.hooks.map((item, idx) => {
                  const text = hydrateTemplate(item.text);
                  const copyKey = `hook-${idx}`;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-[11px] font-semibold text-[#F1641E]">
                            {item.tag}
                          </p>
                          <h3 className="mt-0.5 font-display text-base font-bold text-[#212121] dark:text-white">
                            {item.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(copyKey, text)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-[#FAFAFA] px-3 py-1.5 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-[#111114] dark:text-white"
                        >
                          {copiedId === copyKey ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedId === copyKey ? c.copied : c.copy}
                        </button>
                      </div>
                      <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                        {text}
                      </pre>
                    </div>
                  );
                })}

              {activeTab === 'captions' &&
                c.captions.map((item, idx) => {
                  const text = hydrateTemplate(item.text);
                  const copyKey = `cap-${idx}`;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-[11px] font-semibold text-[#F1641E]">
                            {item.tag}
                          </p>
                          <h3 className="mt-0.5 font-display text-base font-bold text-[#212121] dark:text-white">
                            {item.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(copyKey, text)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-[#FAFAFA] px-3 py-1.5 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-[#111114] dark:text-white"
                        >
                          {copiedId === copyKey ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedId === copyKey ? c.copied : c.copy}
                        </button>
                      </div>
                      <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                        {text}
                      </pre>
                    </div>
                  );
                })}

              {activeTab === 'faq' &&
                c.faqs.map((item, idx) => {
                  const copyKey = `faq-${idx}`;
                  return (
                    <div
                      key={item.q}
                      className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
                          {item.q}
                        </h3>
                        <button
                          type="button"
                          onClick={() => copyText(copyKey, item.a)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-300 bg-[#FAFAFA] px-2.5 py-1 text-[11px] font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-[#111114] dark:text-white"
                        >
                          {copiedId === copyKey ? (
                            <Check className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedId === copyKey ? c.copied : c.copy}
                        </button>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                        {item.a}
                      </p>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Right 4 cols: Interactive Commission Estimator */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F1641E]">
                  {c.simKicker}
                </p>
                <div className="inline-flex rounded-lg border border-neutral-200 bg-[#FAFAFA] p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-[#111114]">
                  {(['IDR', 'USD'] as const).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setSimCurrency(cur)}
                      className={`rounded-md px-2 py-0.5 transition ${
                        simCurrency === cur
                          ? 'bg-[#212121] text-white dark:bg-white dark:text-[#111113]'
                          : 'text-neutral-500 hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white'
                      }`}
                    >
                      {cur}
                    </button>
                  ))}
                </div>
              </div>
              <h3 className="mt-1.5 font-display text-xl font-bold text-[#212121] dark:text-white">
                {c.simTitle}
              </h3>

              <div className="mt-6 space-y-5">
                <div>
                  <span className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    {c.simTierLabel}
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'founder', label: c.simTierFounder },
                        { id: 'standard', label: c.simTierStandard },
                      ] as const
                    ).map((tier) => {
                      const active = simTier === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => setSimTier(tier.id)}
                          className={`rounded-xl border px-3 py-2.5 text-left transition ${
                            active
                              ? 'border-[#F1641E] bg-[#FFF6F1] dark:bg-[#F1641E]/15'
                              : 'border-neutral-200 bg-[#FAFAFA] hover:border-neutral-300 dark:border-white/10 dark:bg-[#111114]'
                          }`}
                        >
                          <p className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                            {tier.label}
                          </p>
                          <p className="mt-0.5 font-mono text-sm font-extrabold tabular-nums text-[#212121] dark:text-white">
                            {formatSimMoney(TUITION_PRICES[simCurrency][tier.id], simCurrency)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-neutral-600 dark:text-neutral-400">
                      {c.simStudents}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-[#212121] dark:text-white">
                      {simReferrals}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={100}
                    value={simReferrals}
                    onChange={(e) => setSimReferrals(Number(e.target.value))}
                    className="mt-2 w-full accent-[#F1641E]"
                  />
                </div>

                <div className="space-y-2 border-t border-neutral-200 pt-4 text-xs dark:border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500">{c.simRate}</span>
                    <span className="font-mono font-bold text-[#F1641E]">
                      %{defaultCommissionPercent}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500">{c.simPerSale}</span>
                    <span className="font-mono font-bold tabular-nums text-[#212121] dark:text-white">
                      {formatSimMoney(perSaleEst, simCurrency)}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#212121] p-4 text-white dark:bg-[#0E0E10]">
                  <p className="text-[11px] text-neutral-400">{c.simMonthly}</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#FF8A4C] sm:text-3xl">
                    {formatSimMoney(monthlyEst, simCurrency)}
                  </p>
                  <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-neutral-400">
                    {c.simYearly}:{' '}
                    <strong className="font-mono text-white">
                      {formatSimMoney(yearlyEst, simCurrency)}
                    </strong>
                  </p>
                </div>

                <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                  {c.simNote}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 5. Do / Don't Compliance Grid */}
        <div className="mt-14 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 dark:border-emerald-500/25 dark:bg-[#151518]">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {c.doTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              {c.dos.map((d) => (
                <li key={d} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-white p-6 dark:border-rose-500/25 dark:bg-[#151518]">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-rose-700 dark:text-rose-400">
              <XCircle className="h-4 w-4" aria-hidden="true" />
              {c.dontTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              {c.donts.map((d) => (
                <li key={d} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
