'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Link2,
  Puzzle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';

interface ExtensionTokenSummary {
  id: string;
  label: string;
  token_prefix: string;
  last_used_at: string | null;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
}

interface ExtensionActionRow {
  id: string;
  shop_name: string | null;
  etsy_shop_id: number | null;
  etsy_listing_id: number | null;
  action_type: string;
  status: string;
  created_at: string;
}

interface AdsSnapshotRow {
  id: string;
  shop_name: string;
  snapshot_date: string;
  spend: number;
  clicks: number;
  views: number;
  orders_from_ads: number;
  revenue_from_ads: number;
  roas: number;
  currency: string;
}

const COPY = {
  tr: {
    badge: 'Tarayıcı Uzantısı',
    title: 'PodsyPro Chrome Uzantısı',
    sub: 'Etsy’de gezerken ilanların tüm görüntülenme, favori, etiket ve kâr verilerini yan panelde anında görün; tek tıkla PodsyPro hesabınıza kaydedin ve Etsy Ads verilerinizi senkronize edin.',
    detectedOn: 'Uzantı Tarayıcıda Aktif',
    detectedOff: 'Tarayıcıda Uzantı Bekleniyor',
    downloadBtn: 'Chrome Uzantısını İndir (.zip)',
    mintBtn: 'Bağlantı Anahtarı Oluştur ve Bağla',
    mintingBtn: 'Oluşturuluyor...',
    revokeBtn: 'Tüm Anahtarları İptal Et',
    revokingBtn: 'İptal ediliyor...',
    copyToken: 'Kopyala',
    copied: 'Kopyalandı',
    tokenConnectedTitle: 'Anahtar uzantıya otomatik aktarıldı!',
    tokenNewTitle: 'Yeni Uzantı Bağlantı Anahtarı',
    tokenCreateError: 'Bağlantı anahtarı oluşturulamadı.',
    networkError: 'Bağlantı hatası oluştu. Lütfen tekrar deneyin.',
    tokenNotice:
      'Güvenlik nedeniyle bu anahtar yalnızca şimdi gösterilir. Açık olan PodsyPro Chrome uzantısına otomatik aktarılır; isterseniz uzantının ayarlar simgesine tıklayarak manuel de yapıştırabilirsiniz.',
    installTitle: '3 Adımda Chrome Kurulumu',
    steps: [
      'Yukarıdaki "Chrome Uzantısını İndir (.zip)" butonuna tıklayıp paketi indirin ve ZIP dosyasını bir klasöre çıkartın.',
      'Chrome adres çubuğuna chrome://extensions yazın, sağ üstten "Geliştirici modu"nu açın ve "Paketlenmemiş öğe yükle" butonuna tıklayıp çıkardığınız klasörü seçin.',
      'Bu sayfadan "Bağlantı Anahtarı Oluştur ve Bağla" butonuna basın. Artık Etsy sayfalarında sağda turuncu PodsyPro butonu hazır olacaktır.',
    ],
    featuresTitle: 'Uzantı Neler Sağlar?',
    features: [
      'Her Etsy ilanında canlı görüntülenme, favori, 13 etiket analizi, tahmini satış/ciro, SEO puanı ve hızlı net kâr hesaplayıcı',
      'Rakip mağazalarda /sold satış geçmişini tarayıp en çok satan ürünleri anında listeleme',
      'Etsy arama sayfalarında fırsat skoru ve rekabet yoğunluğunu görüp tek tıkla kelime takibi başlatma',
      'Satıcı Panelindeki Etsy Ads harcama, tıklama ve ROAS performansını PodsyPro hesabınıza aktarma',
    ],
    adsTitle: 'Uzantıdan Aktarılan Etsy Ads Verileri',
    adsEmpty: 'Henüz uzantı üzerinden Etsy Ads verisi aktarılmadı.',
    cols: {
      date: 'Tarih',
      shop: 'Mağaza',
      spend: 'Harcama',
      revenue: 'Ciro',
      roas: 'ROAS',
    },
    actionsTitle: 'Son Uzantı İşlemleri',
    actionsEmpty: 'Henüz uzantı aktivitesi kaydedilmedi.',
    tokensTitle: 'Kayıtlı Bağlantı Anahtarları',
    tokensEmpty: 'Henüz oluşturulmuş aktif anahtar yok.',
    revokedLabel: 'İptal Edildi',
    activeLabel: 'Aktif',
  },
  en: {
    badge: 'Browser Companion',
    title: 'PodsyPro Chrome Extension',
    sub: 'View live Etsy views, favorites, SEO tags, estimated sales, and net profit right beside any listing, shop, or search page, and sync Etsy Ads directly to your workspace.',
    detectedOn: 'Extension Active in Browser',
    detectedOff: 'Extension Not Detected Yet',
    downloadBtn: 'Download Chrome Extension (.zip)',
    mintBtn: 'Generate & Connect Access Key',
    mintingBtn: 'Generating...',
    revokeBtn: 'Revoke All Keys',
    revokingBtn: 'Revoking...',
    copyToken: 'Copy',
    copied: 'Copied',
    tokenConnectedTitle: 'Access key connected to your extension!',
    tokenNewTitle: 'New Extension Access Key',
    tokenCreateError: 'Could not create access key.',
    networkError: 'Connection error. Please try again.',
    tokenNotice:
      'For your security, this key is shown once. It connects automatically to the installed extension or can be pasted inside the extension Settings drawer.',
    installTitle: 'Install in Chrome (3 Steps)',
    steps: [
      'Click "Download Chrome Extension (.zip)" above and extract the archive into a folder on your computer.',
      'Open chrome://extensions in Chrome, enable "Developer mode" at the top right, and click "Load unpacked" to select the extracted folder.',
      'Click "Generate & Connect Access Key" here. The PodsyPro side panel will unlock on Etsy listing, shop, search, and Seller Dashboard pages.',
    ],
    featuresTitle: 'What You Get on Etsy',
    features: [
      'Instant listing intelligence: views, favorites, all 13 SEO tags, estimated sales/revenue, SEO audit score, and live net profit calculator',
      'Competitor /sold sales scanner to uncover top-converting products in seconds',
      'Live search niche metrics with Opportunity Score and 1-click keyword saving',
      'Direct Etsy Ads spend, clicks, and ROAS sync to your PodsyPro profit analytics',
    ],
    adsTitle: 'Synced Etsy Ads Performance',
    adsEmpty: 'No Etsy Ads metrics synced from the extension yet.',
    cols: {
      date: 'Date',
      shop: 'Shop',
      spend: 'Spend',
      revenue: 'Revenue',
      roas: 'ROAS',
    },
    actionsTitle: 'Recent Extension Activity',
    actionsEmpty: 'No extension activity recorded yet.',
    tokensTitle: 'Extension Access Keys',
    tokensEmpty: 'No active access keys created yet.',
    revokedLabel: 'Revoked',
    activeLabel: 'Active',
  },
  id: {
    badge: 'Ekstensi Browser',
    title: 'Ekstensi Chrome PodsyPro',
    sub: 'Lihat tayangan, favorit, 13 tag SEO, estimasi penjualan, dan profit bersih langsung di halaman produk, toko, atau pencarian Etsy serta sinkronkan data Etsy Ads ke akun Anda.',
    detectedOn: 'Ekstensi Aktif di Browser',
    detectedOff: 'Menunggu Ekstensi di Browser',
    downloadBtn: 'Unduh Ekstensi Chrome (.zip)',
    mintBtn: 'Buat & Hubungkan Kunci Akses',
    mintingBtn: 'Membuat...',
    revokeBtn: 'Cabut Semua Kunci',
    revokingBtn: 'Mencabut...',
    copyToken: 'Salin',
    copied: 'Disalin',
    tokenConnectedTitle: 'Kunci akses otomatis terhubung ke ekstensi!',
    tokenNewTitle: 'Kunci Akses Ekstensi Baru',
    tokenCreateError: 'Gagal membuat kunci akses.',
    networkError: 'Terjadi kesalahan koneksi. Silakan coba lagi.',
    tokenNotice:
      'Demi keamanan, kunci ini hanya ditampilkan sekali. Kunci otomatis tersinkron ke ekstensi Anda atau dapat ditempel di menu Pengaturan ekstensi.',
    installTitle: 'Instalasi di Chrome (3 Langkah)',
    steps: [
      'Klik "Unduh Ekstensi Chrome (.zip)" di atas lalu ekstrak file ZIP ke dalam sebuah folder.',
      'Buka chrome://extensions di Chrome, aktifkan "Developer mode" di kanan atas, lalu klik "Load unpacked" dan pilih folder hasil ekstrak.',
      'Klik "Buat & Hubungkan Kunci Akses" di halaman ini. Tombol PodsyPro akan langsung aktif saat Anda membuka Etsy.',
    ],
    featuresTitle: 'Fitur Utama Ekstensi',
    features: [
      'Data lengkap tiap produk: tayangan, favorit, 13 tag SEO, estimasi penjualan/omzet, skor SEO, dan kalkulator profit bersih',
      'Pemindai riwayat /sold untuk menemukan produk terlaris toko kompetitor',
      'Metrik kata kunci pencarian dengan Skor Peluang dan simpan niche 1-klik',
      'Sinkronisasi belanja, klik, dan ROAS Etsy Ads ke analitik profit PodsyPro Anda',
    ],
    adsTitle: 'Performa Etsy Ads Tersinkron',
    adsEmpty: 'Belum ada metrik Etsy Ads yang dikirim dari ekstensi.',
    cols: {
      date: 'Tanggal',
      shop: 'Toko',
      spend: 'Belanja',
      revenue: 'Omzet',
      roas: 'ROAS',
    },
    actionsTitle: 'Aktivitas Ekstensi Terbaru',
    actionsEmpty: 'Belum ada aktivitas ekstensi yang tercatat.',
    tokensTitle: 'Kunci Akses Terdaftar',
    tokensEmpty: 'Belum ada kunci akses aktif.',
    revokedLabel: 'Dicabut',
    activeLabel: 'Aktif',
  },
} as const;

export function EtsyExtensionView({ locale }: { locale: EtsyCopyLocale }) {
  const t = COPY[locale];
  const intlLocale = locale === 'tr' ? 'tr-TR' : locale === 'id' ? 'id-ID' : 'en-US';
  const [extensionDetected, setExtensionDetected] = useState(false);
  const [connectedAck, setConnectedAck] = useState(false);
  const [loading, setLoading] = useState(true);
  const [minting, setMinting] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [tokens, setTokens] = useState<ExtensionTokenSummary[]>([]);
  const [actions, setActions] = useState<ExtensionActionRow[]>([]);
  const [adsSnapshots, setAdsSnapshots] = useState<AdsSnapshotRow[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/extension/token', { cache: 'no-store' });
      const json = (await res.json()) as {
        ok?: boolean;
        tokens?: ExtensionTokenSummary[];
        actions?: ExtensionActionRow[];
        adsSnapshots?: AdsSnapshotRow[];
      };
      if (res.ok && json.ok) {
        setTokens(json.tokens || []);
        setActions(json.actions || []);
        setAdsSnapshots(json.adsSnapshots || []);
      }
    } catch {
      // Ignore fetch errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'PODSY_EXT_PING_ACK') {
        setExtensionDetected(true);
      } else if (data.type === 'PODSY_EXT_CONNECTED') {
        setExtensionDetected(true);
        setConnectedAck(true);
      }
    }
    window.addEventListener('message', handleMessage);
    window.postMessage({ type: 'PODSY_EXT_PING' }, window.location.origin);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  async function handleMintAndConnect() {
    setMinting(true);
    setFeedback(null);
    setConnectedAck(false);
    try {
      const res = await fetch('/api/extension/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: 'PodsyPro Chrome Extension' }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.token) {
        setFeedback(json.error || t.tokenCreateError);
        return;
      }
      setFreshToken(json.token);
      window.postMessage(
        {
          type: 'PODSY_EXT_TOKEN_SYNC',
          token: json.token,
          apiBase: window.location.origin,
        },
        window.location.origin
      );
      await loadState();
    } catch {
      setFeedback(t.networkError);
    } finally {
      setMinting(false);
    }
  }

  async function handleRevokeAll() {
    setRevoking(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/extension/token', { method: 'DELETE' });
      if (res.ok) {
        setFreshToken(null);
        setConnectedAck(false);
        await loadState();
      }
    } finally {
      setRevoking(false);
    }
  }

  async function handleCopyToken() {
    if (!freshToken) return;
    try {
      await navigator.clipboard.writeText(freshToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1EB] px-3 py-1 text-[11px] font-bold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
              <Puzzle className="h-3.5 w-3.5" />
              {t.badge}
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-[#212121] dark:text-white">
              {t.title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              {t.sub}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                extensionDetected
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-neutral-100 text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-400'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {extensionDetected ? t.detectedOn : t.detectedOff}
            </span>
            <button
              type="button"
              onClick={() => void loadState()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/[0.06]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href="/api/extension/download"
            download="podsypro-chrome-extension.zip"
            className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#D95314]"
          >
            <Download className="h-4 w-4" />
            {t.downloadBtn}
          </a>

          <button
            type="button"
            disabled={minting}
            onClick={() => void handleMintAndConnect()}
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-[#212121] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-neutral-800 disabled:opacity-60 dark:border-white/15 dark:bg-white dark:text-[#111114] dark:hover:bg-neutral-200"
          >
            <Link2 className="h-4 w-4" />
            {minting ? t.mintingBtn : t.mintBtn}
          </button>

          {tokens.some((tok) => !tok.revoked_at) && (
            <button
              type="button"
              disabled={revoking}
              onClick={() => void handleRevokeAll()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {revoking ? t.revokingBtn : t.revokeBtn}
            </button>
          )}
        </div>

        {feedback && (
          <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">{feedback}</p>
        )}

        {freshToken && (
          <div className="mt-5 rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                <KeyRound className="h-4 w-4" />
                <span>{connectedAck ? t.tokenConnectedTitle : t.tokenNewTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyToken()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-800"
              >
                <Copy className="h-3 w-3" />
                {copied ? t.copied : t.copyToken}
              </button>
            </div>
            <p className="mt-2 break-all rounded-lg bg-white/80 px-3 py-2 font-mono text-[11px] text-neutral-900 dark:bg-black/40 dark:text-emerald-100">
              {freshToken}
            </p>
            <p className="mt-2 text-[11px] text-emerald-800 dark:text-emerald-300">
              {t.tokenNotice}
            </p>
          </div>
        )}
      </div>

      {/* Install Guide + Features */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#212121] dark:text-white">
            <ShieldCheck className="h-4 w-4 text-[#F1641E]" />
            {t.installTitle}
          </h2>
          <ol className="mt-4 space-y-3">
            {t.steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FFF1EB] font-bold text-[#C94B0F] dark:bg-[#F1641E]/20 dark:text-[#FF9B6B]">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#212121] dark:text-white">
            <Sparkles className="h-4 w-4 text-[#F1641E]" />
            {t.featuresTitle}
          </h2>
          <ul className="mt-4 space-y-2.5">
            {t.features.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Synced Etsy Ads + Activity Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
          <h2 className="text-sm font-bold text-[#212121] dark:text-white">{t.adsTitle}</h2>
          {adsSnapshots.length === 0 ? (
            <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">{t.adsEmpty}</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                    <th className="py-2 font-medium">{t.cols.date}</th>
                    <th className="py-2 font-medium">{t.cols.shop}</th>
                    <th className="py-2 text-right font-medium">{t.cols.spend}</th>
                    <th className="py-2 text-right font-medium">{t.cols.revenue}</th>
                    <th className="py-2 text-right font-medium">{t.cols.roas}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                  {adsSnapshots.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 font-mono text-[11px]">{row.snapshot_date}</td>
                      <td className="py-2 font-medium">{row.shop_name}</td>
                      <td className="py-2 text-right">${Number(row.spend || 0).toFixed(2)}</td>
                      <td className="py-2 text-right">${Number(row.revenue_from_ads || 0).toFixed(2)}</td>
                      <td className="py-2 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {Number(row.roas || 0).toFixed(2)}x
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
          <h2 className="text-sm font-bold text-[#212121] dark:text-white">{t.actionsTitle}</h2>
          {actions.length === 0 ? (
            <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">{t.actionsEmpty}</p>
          ) : (
            <div className="mt-4 space-y-2">
              {actions.slice(0, 10).map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-neutral-100 bg-neutral-50/70 px-3 py-2 text-xs dark:border-white/5 dark:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold text-[#F1641E]">
                      {act.action_type}
                    </span>
                    <span className="ml-2 truncate text-neutral-700 dark:text-neutral-300">
                      {act.shop_name || (act.etsy_listing_id ? `#${act.etsy_listing_id}` : '—')}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] text-neutral-500">
                    {new Date(act.created_at).toLocaleDateString(intlLocale)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tokens List */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
        <h2 className="text-sm font-bold text-[#212121] dark:text-white">{t.tokensTitle}</h2>
        {tokens.length === 0 ? (
          <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">{t.tokensEmpty}</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {tokens.map((tok) => (
              <div
                key={tok.id}
                className="flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs dark:border-white/10"
              >
                <span className="font-mono text-[11px] font-semibold">{tok.token_prefix}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    tok.revoked_at
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                  }`}
                >
                  {tok.revoked_at ? t.revokedLabel : t.activeLabel}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
