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
      kicker: 'Digital Art House · Tasarım ve Teknoloji Topluluğu',
      heroTitle: 'Siteye ücretli kayıt olmadan kendi Affiliate profilini oluştur.',
      heroSubtitle:
        'İçerik üreticisi, topluluk yöneticisi veya tasarımcı olman yeterli. Ücretsiz affiliate profilini 60 saniyede aç, özel referans kodunu anında al ve onaylanan her satıştan net %' +
        rate +
        ' komisyon kazan.',
      heroPrimaryCta: 'Affiliate Profili Oluştur',
      heroSecondaryCta: 'İçerik Üretici Kitini İncele',
      cycleLabel: '30 Günlük Vade · Gelecek Ayın Aynı Günü',
      cycleTitle: 'Bugün onaylanan ödeme → Gelecek ayın aynı günü hesapta',
      cycleBody:
        'Eski 60 günlük bekleme yok. Onaylanan her ödemenin komisyonu 30 gün güvenlik ve chargeback kontrolü sonrası tam olarak gelecek ayın aynı takvim gününde ödenmeye hazır olur.',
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
      infoTitle: 'İçerik üretirken bilmen gereken tüm gerçek sistem bilgileri',
      infoSubtitle:
        'Takipçilerine doğru, şeffaf ve ikna edici içerik üretebilmen için Digital Art House ve Podsy Pro ekosisteminin özet bilgi kartları.',
      infoCards: [
        {
          index: '01',
          title: 'Digital Art House Kimdir?',
          body: 'Bir şirket veya üniversite değil; uluslararası ölçekte dijital ürün, tasarım ve teknoloji araçları geliştiren bağımsız bir Tasarım ve Teknoloji Topluluğudur.',
          fact: 'Topluluk odaklı · Bağımsız ekosistem',
        },
        {
          index: '02',
          title: 'Podsy Pro İçinde Neler Var?',
          body: '365 Günlük Rehber Workflow Uygulaması, 30+ tarayıcı içi ürün üretici ve kişiselleştirme stüdyosu, 100 veri destekli niş, hazır Mockups ve Listing Wizard tek panelde toplanır.',
          fact: '365 Gün App + 30+ Üretim Stüdyosu',
        },
        {
          index: '03',
          title: 'Kimler İçin Uygun?',
          body: 'Tasarım veya e-ticaret geçmişi olmadan Etsy gibi global pazarlarda 300 DPI dijital ürünler (wall art, planlayıcı, kişiselleştirilmiş baskı) satmak isteyen yeni başlayanlar ve üreticiler için.',
          fact: '0 deneyimle başlangıç · Günde 20–30 dk',
        },
        {
          index: '04',
          title: 'Tek Seferlik Üyelik & Sertifika',
          body: 'Student kurucu grubu tek seferlik ödeme ile ömür boyu çalışma alanı erişimi sunar; otomatik aylık yenileme tuzağı yoktur. Programı bitirenler QR doğrulamalı Katılım Sertifikası alır.',
          fact: 'Abonelik tuzağı yok · QR Katılım Belgesi',
        },
        {
          index: '05',
          title: '30 Günlük Komisyon & Ödeme',
          body: 'Referans kodunla gelen ve ödemesi onaylanan net kayıtlardan %' + rate + ' komisyon kazanırsın. Bugün onaylanan ödemenin komisyonu gelecek ayın aynı günü hesabına ödenir (min. $50).',
          fact: '%' + rate + ' komisyon · Gelecek ayın aynı günü',
        },
        {
          index: '06',
          title: 'Zorunlu Şeffaflık & Uyum',
          body: 'Etsy, Amazon veya Shopee ile resmî bağımız yoktur. Hiçbir gelir veya satış garantisi verilmez; tüm içerikler gerçek araçlara, zamandan tasarrufa ve sistem disiplinine odaklanmalıdır.',
          fact: 'Sıfır abartı · %100 şeffaf tanıtım',
        },
      ],

      kitKicker: 'İçerik Üretici Kiti',
      kitTitle: 'Kopyala, çek, paylaş: Hazır video kancaları ve metinler',
      kitSubtitle:
        'Aşağıdaki şablonlar Digital Art House uyum kurallarına %100 uygundur. Profil oluşturduğunda kendi referans kodun otomatik olarak metinlere yerleşir.',
      tabHooks: 'Reels / TikTok Kancaları',
      tabCaptions: 'Story & Açıklama Şablonları',
      tabFaq: 'Takipçi Sorularına Yanıtlar',

      hooks: [
        {
          tag: 'Problem → Çözüm · 30 sn Reels',
          title: '“Etsy’de ne satacağımı bilmiyorum” diyenler için',
          text: 'Kanca (0-3 sn): "Etsy’de dijital ürün satmak isteyip 3 haftadır hâlâ ilk ürününü yükleyemeyenler buradaysa durun."\n\nGelişme (3-20 sn): "Çoğu kişi Photoshop bilmediği ya da ne üreteceğini kestiremediği için başlıyor ama yarıda bırakıyor. Digital Art House topluluğunun geliştirdiği Podsy Pro’da 365 günlük görev uygulaması, 100 hazır niş listesi ve tarayıcıdan çalışan 30+ ürün üretici stüdyo tek panelde toplanmış."\n\nKapanış (20-30 sn): "Gelir garantisi yok, işin özü düzenli üretim; ama sıfırdan başlayanlar için bütün teknik karmaşayı kaldırıyor. Detayları biyografimdeki linkten inceleyebilirsin. #işbirliği"',
        },
        {
          tag: 'Ekran Kaydı · 45 sn TikTok',
          title: 'Günde 20 dakika kuralı ile 365 günlük sistem',
          text: 'Kanca (0-3 sn): "İşten veya okuldan sonra günde sadece 20-30 dakika ayırarak Etsy mağazası nasıl sistemli büyütülür?"\n\nGelişme (3-30 sn): "Dağınık YouTube videolarında kaybolmak yerine Podsy Pro’nun 365 günlük rehber uygulamasında her gün tam olarak hangi adımı atacağın hazır geliyor. Hazır mockup kütüphanesi ve Listing Wizard ile tasarım + listeleme tarafı saatler yerine dakikalara iniyor."\n\nKapanış (30-45 sn): "Kendi mağazanı kurmayı düşünüyorsan biyografimdeki referans bağlantısından sistemi incele, kayıt olurken kodum: {CODE} #affiliate"',
        },
        {
          tag: 'Dürüst İnceleme · YouTube Shorts',
          title: 'Gerçekçi yaklaşım: Stok yok, kargo yok, ama disiplin şart',
          text: 'Kanca (0-3 sn): "İnternetteki \'oturduğun yerden zengin ol\' masallarını unut. Dijital ürün işi gerçek bir sistem işi."\n\nGelişme (3-25 sn): "300 DPI baskıya hazır planlayıcı, wall art ve kişiselleştirilmiş dijital tasarımlarda stok ve kargo derdi yok ama doğru niş + tutarlı vitrin şart. Podsy Pro, tek seferlik erişimle hem eğitim hem 30+ üretim aracını bir arada veriyor."\n\nKapanış (25-35 sn): "Sistemi kendi gözünle incelemek için açıklamadaki linke bakabilirsin. Kod: {CODE} #işbirliği"',
        },
        {
          tag: 'Hızlı Liste · Carousel / Reels',
          title: 'Podsy Pro’yu diğer eğitimlerden ayıran 4 somut şey',
          text: '1) Sadece video değil: 30+ tarayıcı içi ürün üretici stüdyo ve hazır mockup aracı dâhil.\n2) 365 Günlük Rehber App: Her gün "bugün ne yapacağım?" sorusunu bitiriyor.\n3) 100 Veri Destekli Niş: Tahmin yerine talep gören kategorilerle başlangıç.\n4) Aylık abonelik tuzağı yok: Tek seferlik kurucu erişimi.\n\nDetaylar için link biyografide · Referans Kodu: {CODE} #affiliate',
        },
      ],
      captions: [
        {
          tag: 'Instagram Story (3 Kare)',
          title: 'Doğal sohbet akışı',
          text: 'Kare 1: "Etsy dijital ürün tarafında en çok gelen soru: Tasarım bilmeden nasıl başlarım?"\n\nKare 2: "Digital Art House tasarım ve teknoloji topluluğunun kurduğu Podsy Pro panelinde 365 günlük rehber + 30+ tarayıcı içi tasarım aracı tek yerde toplanmış. Stok yok, karmaşık program kurulumu yok."\n\nKare 3 (Link etiketi): "Sistemi detaylı incelemek isteyenler için linki buraya bırakıyorum 👇 (Referans kodum: {CODE} · #işbirliği)"',
        },
        {
          tag: 'X / LinkedIn Gönderisi',
          title: 'Profesyonel ve sade paylaşım',
          text: 'Dijital ürün ve Etsy tarafında sıfırdan başlayanların en büyük engeli bilgi eksikliği değil, dağınıklık.\n\nDigital Art House topluluğunun geliştirdiği Podsy Pro, 365 günlük günlük görev akışı, 100 doğrulanmış niş ve 30+ tarayıcı tabanlı üretim stüdyosunu tek çalışma alanında birleştiriyor.\n\nElbette hiçbir sistem otomatik gelir vaat etmez; ama haftalar süren teknik kurulumu saatlere indirmek isteyenler için sağlam bir altyapı.\n\nİncelemek için: {LINK} (Kod: {CODE} · #işbirliği)',
        },
        {
          tag: 'WhatsApp / Telegram Topluluk Mesajı',
          title: 'Kısa ve net duyuru',
          text: 'Selam arkadaşlar, dijital ürün (wall art, planlayıcı, kişiselleştirilebilir baskılar) ve Etsy mağaza kurulumu üzerine çalışanlar için güzel bir ekosistem paylaşmak istiyorum.\n\nPodsy Pro (Digital Art House topluluğu): 365 günlük adım adım yol haritası + 30+ üretim aracı + hazır mockup ve listeleme sihirbazı tek panelde.\n\nDetaylı inceleme linki: {LINK}\nReferans kodu: {CODE}\n(#işbirliği — gelir garantisi içermez, tamamen uygulamalı sistemdir.)',
        },
      ],
      faqs: [
        {
          q: 'Takipçim "Tasarım veya İngilizce bilmeden yapabilir miyim?" derse ne demeliyim?',
          a: 'Arayüz ve 365 günlük rehber Türkçe, İngilizce ve Endonezce olarak kullanılabiliyor. Karmaşık masaüstü programları yerine tarayıcı içinde çalışan hazır üretim stüdyoları olduğu için sıfırdan başlayanlar rahatça ilerleyebilir.',
        },
        {
          q: 'Takipçim "Kesin ne kadar kazanırım?" diye sorarsa ne demeliyim?',
          a: 'Kesinlikle net bir kazanç sözü verme. "Podsy Pro bir gelir garantisi vermez; ancak yüksek marjlı dijital ürün modeli için araçları, niş verilerini ve 365 günlük disiplini sunar. Sonuçlar tamamen kendi istikrarına ve pazar talebine bağlıdır." şeklinde dürüst yanıt ver.',
        },
        {
          q: 'Takipçim "İade politikası nasıl?" diye sorarsa ne demeliyim?',
          a: 'Anında erişime açılan dijital yazılım, şablon ve eğitim içerikleri olduğu için onaylanan satışlar kesindir ve iade edilmez. Bu yüzden katılmadan önce sistemi iyice inceleyip karar vermelerini öner.',
        },
        {
          q: 'Komisyonum hesabıma ne zaman ve nasıl geçer?',
          a: 'Referansınla gelen öğrencinin ödemesi onaylandıktan 30 gün sonra—yani gelecek ayın aynı takvim gününde—komisyonun ödenmeye hazır olur. Ödenebilir bakiyen $50 USD eşdeğerine ulaştığında seçtiğin Banka, Payoneer, GoPay, ShopeePay veya USDT hesabına aktarılır.',
        },
      ],

      simKicker: '30 Günlük Kazanç Simülatörü',
      simTitle: 'Aylık potansiyel komisyonunu hesapla',
      simStudents: 'Aylık onaylı öğrenci referansı',
      simPrice: 'Ortalama paket tutarı (USD)',
      simRate: 'Komisyon oranı',
      simMonthly: 'Tahmini aylık komisyon',
      simYearly: '12 aylık potansiyel toplam',
      simNote: 'Örnek hesaplamadır; gerçek komisyon onaylanan net satış adedine bağlıdır.',

      doTitle: 'Yapılması Gerekenler',
      dontTitle: 'Kesinlikle Yasak Olanlar',
      dos: [
        'İçeriklerinde #işbirliği veya #affiliate beyanını açıkça paylaş',
        '365 günlük uygulama, 30+ üretim aracı ve zamandan tasarrufu öne çıkar',
        'Digital Art House’un bağımsız bir Tasarım ve Teknoloji Topluluğu olduğunu belirt',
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
      kicker: 'Digital Art House · Komunitas Desain & Teknologi',
      heroTitle: 'Buat Profil Afiliasi gratis—tanpa wajib daftar kelas berbayar.',
      heroSubtitle:
        'Terbuka untuk kreator konten, pegiat komunitas, dan siapa saja yang ingin berbagi ekosistem Podsy Pro. Buat profil afiliasi dalam 60 detik, dapatkan kode referral unik, dan raih komisi ' +
        rate +
        '% dari setiap penjualan terverifikasi.',
      heroPrimaryCta: 'Buat Profil Afiliasi',
      heroSecondaryCta: 'Lihat Kit Konten Kreator',
      cycleLabel: 'Siklus 30 Hari · Tanggal Sama Bulan Berikutnya',
      cycleTitle: 'Pembayaran hari ini → Komisi cair tanggal sama bulan depan',
      cycleBody:
        'Tidak perlu menunggu 60 hari. Komisi atas setiap pembayaran yang disetujui melewati masa verifikasi 30 hari dan siap cair pada tanggal kalender yang sama di bulan berikutnya.',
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
      infoTitle: 'Semua fakta sistem yang Anda butuhkan untuk membuat konten',
      infoSubtitle:
        'Ringkasan akurat tentang komunitas Digital Art House dan ekosistem Podsy Pro agar konten Anda informatif dan terpercaya.',
      infoCards: [
        {
          index: '01',
          title: 'Siapa Digital Art House?',
          body: 'Bukan perusahaan tradisional atau universitas—Digital Art House adalah Komunitas Desain & Teknologi independen yang membangun alat kreatif dan sistem edukasi praktis.',
          fact: 'Komunitas Desain & Teknologi independen',
        },
        {
          index: '02',
          title: 'Isi Ekosistem Podsy Pro',
          body: 'Aplikasi Workflow 365 Hari, 30+ studio pembuat produk digital & personalisasi di browser, 100 niche berbasis data, Mockups siap pakai, serta Listing Wizard.',
          fact: 'App 365 Hari + 30+ Studio Produksi',
        },
        {
          index: '03',
          title: 'Cocok Untuk Siapa?',
          body: 'Pemula tanpa latar belakang desain maupun kreator yang ingin membangun toko produk digital 300 DPI di Etsy dengan rutinitas terpandu 20–30 menit per hari.',
          fact: 'Ramah pemula · 20–30 menit/hari',
        },
        {
          index: '04',
          title: 'Sekali Bayar & Sertifikat',
          body: 'Batch pendiri Student menggunakan model sekali bayar untuk akses seumur hidup tanpa langganan bulanan otomatis, dilengkapi Certificate of Participation ber-QR.',
          fact: 'Tanpa auto-renewal · Sertifikat QR',
        },
        {
          index: '05',
          title: 'Komisi ' + rate + '% · Siklus 30 Hari',
          body: 'Pembayaran yang disetujui hari ini akan mematangkan komisi Anda tepat 30 hari kemudian pada tanggal yang sama bulan berikutnya (ambang min. $50 USD).',
          fact: 'Komisi ' + rate + '% · Tanggal sama bulan depan',
        },
        {
          index: '06',
          title: 'Transparansi & Kepatuhan',
          body: 'Podsy Pro independen dari Etsy, Amazon, dan Shopee. Tidak ada jaminan pendapatan—konten promosi wajib menonjolkan alat kerja, efisiensi, dan disiplin praktik.',
          fact: 'Jujur · Tanpa janji cepat kaya',
        },
      ],

      kitKicker: 'Kit Konten Kreator',
      kitTitle: 'Skrip video, caption & jawaban FAQ siap salin',
      kitSubtitle:
        'Seluruh templat sudah sesuai pedoman kepatuhan Digital Art House. Setelah membuat profil, kode referral Anda otomatis terisi.',
      tabHooks: 'Hook TikTok / Reels',
      tabCaptions: 'Caption & Story',
      tabFaq: 'Jawaban FAQ Audiens',

      hooks: [
        {
          tag: 'Masalah → Solusi · 30 dtk TikTok',
          title: 'Untuk pemula yang bingung mulai toko digital Etsy',
          text: 'Hook (0-3 dtk): "Pengen jualan produk digital di Etsy tapi 3 minggu masih bingung mau bikin produk apa?"\n\nIsi (3-20 dtk): "Masalah utamanya biasanya kebanyakan teori tapi nggak punya alat praktik. Di Podsy Pro dari komunitas Digital Art House, ada Aplikasi 365 Hari, 100 niche teruji, plus 30+ studio pembuat produk langsung di browser."\n\nPenutup (20-30 dtk): "Nggak ada janji kaya instan, tetap butuh konsistensi—tapi alurnya jauh lebih rapi. Cek detailnya di link bio, kode referral: {CODE} #affiliate"',
        },
        {
          tag: 'Demo Alur Kerja · 45 dtk Reels',
          title: 'Rutinitas 20 menit sehari setelah kerja/kuliah',
          text: 'Hook (0-3 dtk): "Gimana cara bangun toko produk digital 300 DPI cukup 20–30 menit sepulang kerja?"\n\nIsi (3-30 dtk): "Dengan Aplikasi Workflow 365 Hari di Podsy Pro, kamu nggak perlu nebak tugas harian. Tinggal buka studio desain di browser, pasang Mockups siap pakai, lalu susun listing lewat Listing Wizard."\n\nPenutup (30-45 dtk): "Info lengkap sistemnya ada di link bio ya. Gunakan kode {CODE} saat mendaftar. #affiliate"',
        },
      ],
      captions: [
        {
          tag: 'Instagram Story (3 Slide)',
          title: 'Alur edukatif santai',
          text: 'Slide 1: "Banyak yang tanya: bisa nggak mulai produk digital Etsy tanpa jago Photoshop?"\n\nSlide 2: "Di ekosistem Podsy Pro (Komunitas Desain & Teknologi Digital Art House), tersedia 30+ studio desain langsung di browser + panduan harian 365 hari."\n\nSlide 3 (Stiker Link): "Cek detail sistemnya di sini 👇 Kode: {CODE} (#affiliate — bukan jaminan penghasilan, fokus alat & proses)"',
        },
        {
          tag: 'Postingan Komunitas / WhatsApp',
          title: 'Ringkasan informatif',
          text: 'Buat teman-teman yang sedang belajar produk digital (planner, printable wall art, desain personalisasi) untuk pasar global Etsy:\n\nPodsy Pro dari komunitas Digital Art House menyatukan Aplikasi 365 Hari, 100 niche berbasis data, dan 30+ studio produksi dalam satu workspace.\n\nTautan info: {LINK}\nKode Referral: {CODE}\n(#affiliate)',
        },
      ],
      faqs: [
        {
          q: 'Kalau audiens bertanya: "Apakah ada jaminan pasti laris?"',
          a: 'Jawab jujur bahwa tidak ada jaminan penghasilan. Podsy Pro menyediakan alat produksi, data niche, dan panduan 365 hari agar proses lebih efisien—hasil akhir bergantung pada konsistensi dan permintaan pasar.',
        },
        {
          q: 'Kapan komisi afiliasi saya cair?',
          a: 'Setiap pembayaran siswa yang disetujui melalui kode Anda memiliki masa tunggu keamanan 30 hari, lalu cair pada tanggal kalender yang sama di bulan berikutnya setelah saldo mencapai setara $50 USD.',
        },
      ],

      simKicker: 'Kalkulator Komisi 30 Hari',
      simTitle: 'Simulasikan potensi komisi bulanan Anda',
      simStudents: 'Siswa terverifikasi per bulan',
      simPrice: 'Rata-rata harga paket (USD)',
      simRate: 'Tarif komisi',
      simMonthly: 'Estimasi komisi bulanan',
      simYearly: 'Potensi total 12 bulan',
      simNote: 'Hanya simulasi ilustratif; komisi nyata bergantung pada penjualan bersih terverifikasi.',

      doTitle: 'Wajib Dilakukan',
      dontTitle: 'Dilarang Keras',
      dos: [
        'Sertakan keterangan #affiliate atau #partner dengan jelas',
        'Fokus pada fitur nyata: Aplikasi 365 Hari, 30+ studio browser, dan 100 niche',
        'Jelaskan Digital Art House sebagai Komunitas Desain & Teknologi independen',
      ],
      donts: [
        'Menjanjikan penghasilan pasti atau memalsukan tangkapan layar penjualan',
        'Melakukan self-referral (mendaftar pakai tautan sendiri / IP & perangkat sama)',
        'Memasang iklan berbayar pada kata kunci merek "Podsy Pro" atau "Digital Art House"',
      ],
    };
  }

  return {
    kicker: 'Digital Art House · Design & Technology Community',
    heroTitle: 'Create your Affiliate Profile — no paid student registration required.',
    heroSubtitle:
      'Open to content creators, educators, designers, and community builders. Activate your free affiliate profile in 60 seconds, claim your unique referral code, and earn ' +
      rate +
      '% commission on every verified enrollment.',
    heroPrimaryCta: 'Create Affiliate Profile',
    heroSecondaryCta: 'Explore Creator Content Kit',
    cycleLabel: '30-Day Maturity · Same Day Next Month',
    cycleTitle: 'Payment approved today → Commission payable on the same day next month',
    cycleBody:
      'No 60-day delays. Every approved referral payment clears a 30-day anti-fraud and chargeback hold, maturing for payout on the exact same calendar day of the following month.',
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
    infoTitle: 'Every verified fact creators need to explain Podsy Pro accurately',
    infoSubtitle:
      'Use these reference cards to build high-trust educational content about Digital Art House and Podsy Pro without guesswork.',
    infoCards: [
      {
        index: '01',
        title: 'Who Is Digital Art House?',
        body: 'An independent Design & Technology Community—not a university or corporate brokerage—building practical browser tools and structured e-commerce workflows.',
        fact: 'Design & Technology Community',
      },
      {
        index: '02',
        title: 'What Is Inside Podsy Pro?',
        body: 'The 365-Day Guided Workflow App, 30+ browser-based product & personalization studios, 100 data-backed evergreen niches, ready Mockups, and the Listing Wizard.',
        fact: '365-Day App + 30+ Creator Studios',
      },
      {
        index: '03',
        title: 'Who Is It Built For?',
        body: 'Complete beginners and independent creators who want to launch 300 DPI digital products (wall art, planners, personalized prints) on Etsy in 20–30 minutes a day.',
        fact: 'Zero design background required',
      },
      {
        index: '04',
        title: 'One-Time Access & Certificate',
        body: 'The Student founding batch uses a one-time payment model for lifetime workspace access—no recurring subscription traps—plus a QR-verifiable Certificate of Participation.',
        fact: 'No auto-renewal · QR Certificate',
      },
      {
        index: '05',
        title: rate + '% Commission · 30-Day Cycle',
        body: 'Approved net enrollments credited to your code mature 30 days later—payable on the exact same calendar day next month ($50 USD min threshold).',
        fact: rate + '% rate · Same day next month',
      },
      {
        index: '06',
        title: 'Strict Compliance & Transparency',
        body: 'Podsy Pro is completely independent from Etsy, Amazon, and Shopee. Zero income is ever guaranteed; authentic content highlights workflow speed and daily discipline.',
        fact: '100% honest · Zero hype claims',
      },
    ],

    kitKicker: 'Creator Content Kit',
    kitTitle: 'Copy-ready video hooks, captions & audience FAQ scripts',
    kitSubtitle:
      'Every script follows Digital Art House compliance guidelines. Once you create your profile above, your referral code auto-fills inside every template.',
    tabHooks: 'Reels / TikTok Hooks',
    tabCaptions: 'Stories & Captions',
    tabFaq: 'Audience FAQ Replies',

    hooks: [
      {
        tag: 'Problem → Solution · 30s Reels/TikTok',
        title: 'For beginners stuck researching Etsy digital products',
        text: 'Hook (0-3s): "If you’ve been thinking about selling digital products on Etsy for weeks and still haven’t published listing #1, stop scrolling."\n\nBody (3-20s): "Most beginners stall because they don’t know Photoshop or what niche to pick. Podsy Pro by the Digital Art House community puts a 365-Day Guided App, 100 data-backed niches, and 30+ browser product studios inside one workspace."\n\nCTA (20-30s): "No magic income promises—you still have to put in the work—but it strips out the tech overwhelm. Check the link in my bio with code {CODE}. #affiliate"',
      },
      {
        tag: 'Workflow Demo · 45s Short',
        title: 'The 20-minute daily Etsy workflow',
        text: 'Hook (0-3s): "Here is how beginners build a 300 DPI Etsy digital art catalog in 20–30 minutes after work."\n\nBody (3-30s): "Instead of bouncing between random tutorials, Podsy Pro’s 365-Day App gives you one focused daily checklist, plus built-in design studios, staging mockups, and a Listing Wizard."\n\nCTA (30-45s): "Link in bio to explore the full workspace — referral code: {CODE}. #partner"',
      },
    ],
    captions: [
      {
        tag: 'Instagram Story (3 Frames)',
        title: 'High-trust conversational flow',
        text: 'Frame 1: "Most common DM I get: Do I need graphic design skills to start selling printable digital art on Etsy?"\n\nFrame 2: "Podsy Pro (built by the Digital Art House Design & Tech Community) includes 30+ browser design studios, 100 researched niches, and a 365-day step-by-step app."\n\nFrame 3 (Link sticker): "Explore the full system here 👇 Code: {CODE} (#affiliate — educational workflow tools, no guaranteed earnings)"',
      },
      {
        tag: 'X / LinkedIn Post',
        title: 'Clean builder overview',
        text: 'The hardest part of launching a digital product shop isn’t talent—it’s staying consistent past week two.\n\nPodsy Pro (Digital Art House community) combines a 365-Day Guided Workflow App, 100 vetted niches, and 30+ browser production studios so creators can ship faster.\n\nExplore it here: {LINK} (Code: {CODE} · #affiliate)',
      },
    ],
    faqs: [
      {
        q: 'What if someone asks: "How much money am I guaranteed to make?"',
        a: 'Always state clearly that no income is guaranteed. Podsy Pro provides tools, niche datasets, and a 365-day workflow—actual results depend entirely on execution, design quality, and marketplace demand.',
      },
      {
        q: 'When are affiliate commissions paid out?',
        a: 'Commissions mature 30 days after a referred payment is approved—payable on the exact same calendar day of the next month once your eligible balance reaches $50 USD equivalent.',
      },
    ],

    simKicker: '30-Day Commission Estimator',
    simTitle: 'Estimate your monthly creator earnings',
    simStudents: 'Verified enrollments per month',
    simPrice: 'Average enrollment price (USD)',
    simRate: 'Commission rate',
    simMonthly: 'Estimated monthly commission',
    simYearly: 'Estimated 12-month total',
    simNote: 'Illustrative calculation only; actual commissions depend on verified net sales.',

    doTitle: 'Recommended Practices',
    dontTitle: 'Strictly Prohibited',
    dos: [
      'Always include clear #affiliate or #partner disclosure on posts and videos',
      'Highlight concrete tools: 365-Day App, 30+ browser studios, and 100 niches',
      'Describe Digital Art House accurately as a Design & Technology Community',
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
  const [simReferrals, setSimReferrals] = useState(12);
  const [simAvgOrder, setSimAvgOrder] = useState(99);

  const activeCode = created?.referralCode || 'YOURCODE';
  const activeLink =
    created?.links.home ||
    `https://podsy.pro/${locale === 'en' ? '' : `${locale}/`}?ref=${activeCode}`;

  const monthlyEst = Math.round(simReferrals * simAvgOrder * (defaultCommissionPercent / 100));
  const yearlyEst = monthlyEst * 12;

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
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F1641E]">
                {c.simKicker}
              </p>
              <h3 className="mt-1.5 font-display text-xl font-bold text-[#212121] dark:text-white">
                {c.simTitle}
              </h3>

              <div className="mt-6 space-y-5">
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

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-neutral-600 dark:text-neutral-400">
                      {c.simPrice}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-[#212121] dark:text-white">
                      ${simAvgOrder}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={49}
                    max={299}
                    step={10}
                    value={simAvgOrder}
                    onChange={(e) => setSimAvgOrder(Number(e.target.value))}
                    className="mt-2 w-full accent-[#F1641E]"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-neutral-200 pt-4 text-xs dark:border-white/10">
                  <span className="text-neutral-500">{c.simRate}</span>
                  <span className="font-mono font-bold text-[#F1641E]">
                    %{defaultCommissionPercent}
                  </span>
                </div>

                <div className="rounded-xl bg-[#212121] p-4 text-white dark:bg-[#0E0E10]">
                  <p className="text-[11px] text-neutral-400">{c.simMonthly}</p>
                  <p className="mt-1 font-mono text-3xl font-extrabold tabular-nums text-[#FF8A4C]">
                    ${monthlyEst.toLocaleString()}
                  </p>
                  <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-neutral-400">
                    {c.simYearly}:{' '}
                    <strong className="font-mono text-white">
                      ${yearlyEst.toLocaleString()}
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
