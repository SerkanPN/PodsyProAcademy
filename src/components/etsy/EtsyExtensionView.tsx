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
    badge: 'Tarayıcı Senkronizasyonu',
    title: 'PodsyPro Chrome Uzantısı',
    sub: 'Etsy’de gezerken ilanları tek tıkla havuza aktarın, rakip mağazaların /sold satış geçmişini tarayın ve Etsy Ads ROAS verilerini eşzamanlı senkronize edin.',
    detectedOn: 'Uzantı Tarayıcıda Algılandı',
    detectedOff: 'Tarayıcıda Uzantı Bekleniyor',
    downloadBtn: 'Chrome Uzantısını İndir (.zip)',
    mintBtn: 'Yeni Bağlantı Anahtarı Oluştur & Bağla',
    mintingBtn: 'Oluşturuluyor...',
    revokeBtn: 'Tüm Anahtarları İptal Et',
    revokingBtn: 'İptal ediliyor...',
    copyToken: 'Kopyala',
    copied: 'Kopyalandı',
    tokenNotice:
      'Bu anahtar güvenlik nedeniyle yalnızca şimdi görüntülenir. "Uzantıya Bağla" butonuna bastığınızda açık olan PodsyPro uzantısına otomatik aktarılır; dilerseniz Side Panel ayarlarına da yapıştırabilirsiniz.',
    installTitle: '3 Adımda Chrome Kurulumu',
    steps: [
      'Yukarıdaki "Chrome Uzantısını İndir (.zip)" butonuyla paketi indirin ve ZIP dosyasını bir klasöre çıkartın.',
      'Chrome adres çubuğuna chrome://extensions yazın, sağ üstten "Geliştirici modu"nu açın ve "Paketlenmemiş öğe yükle" ile çıkardığınız klasörü seçin.',
      'Bu sayfadan "Yeni Bağlantı Anahtarı Oluştur & Bağla" butonuna tıklayın. Artık Etsy sayfalarında sağda turuncu PodsyPro butonu aktif olacaktır.',
    ],
    featuresTitle: 'Uzantı Neler Yapar?',
    features: [
      'İlan sayfalarında canlı varyasyon fiyatı, yorum puanı ve SEO açığı taraması + Tek tıkla PodsyPro AI Klonla',
      'Rakip mağazalarda /sold sayfalarını tarayıp en çok satan ilanları ortaya çıkarma',
      'Etsy arama sayfalarında ürün kartlarını havuza aktarma ve anahtar kelimeyi takibe alma',
      'Satıcı Panelindeki Etsy Ads harcama, tıklama ve ROAS verilerini cPanel & Supabase ambarına kaydetme',
    ],
    adsTitle: 'Uzantıdan Gelen Etsy Ads Verileri',
    adsEmpty: 'Henüz uzantı üzerinden Etsy Ads verisi senkronize edilmedi.',
    actionsTitle: 'Son Uzantı İşlemleri',
    actionsEmpty: 'Henüz uzantı aktivitesi kaydedilmedi.',
    tokensTitle: 'Kayıtlı Uzantı Anahtarları',
    tokensEmpty: 'Henüz oluşturulmuş aktif anahtar yok.',
    revokedLabel: 'İptal Edildi',
    activeLabel: 'Aktif',
  },
  en: {
    badge: 'Browser Sync',
    title: 'PodsyPro Chrome Extension',
    sub: 'Capture Etsy listings with one click while browsing, scan competitor /sold histories, and sync Etsy Ads ROAS directly to your workspace.',
    detectedOn: 'Extension Detected in Browser',
    detectedOff: 'Waiting for Extension in Browser',
    downloadBtn: 'Download Chrome Extension (.zip)',
    mintBtn: 'Generate & Connect Extension Token',
    mintingBtn: 'Generating...',
    revokeBtn: 'Revoke All Tokens',
    revokingBtn: 'Revoking...',
    copyToken: 'Copy',
    copied: 'Copied',
    tokenNotice:
      'For security, this token is shown only once. If the extension is installed, it syncs automatically via browser messaging or can be pasted into Side Panel settings.',
    installTitle: 'Install in Chrome (3 Steps)',
    steps: [
      'Click "Download Chrome Extension (.zip)" above and extract the ZIP archive into a folder.',
      'Open chrome://extensions in Chrome, enable "Developer mode" at the top right, and click "Load unpacked" on the extracted folder.',
      'Click "Generate & Connect Extension Token" here. The floating PodsyPro button will appear on Etsy pages.',
    ],
    featuresTitle: 'Extension Capabilities',
    features: [
      'Live variation pricing, review ratings & SEO audit on listing pages + 1-click PodsyPro AI Clone',
      'Paginated /sold sales analyzer for competitor shops to uncover top sellers',
      'Search-page listing capture & instant keyword watchlist tracking',
      'Seller Dashboard Etsy Ads spend, clicks, and ROAS sync into cPanel & Supabase',
    ],
    adsTitle: 'Synced Etsy Ads Snapshots',
    adsEmpty: 'No Etsy Ads data synced from the extension yet.',
    actionsTitle: 'Recent Extension Sync Logs',
    actionsEmpty: 'No extension activity recorded yet.',
    tokensTitle: 'Issued Extension Tokens',
    tokensEmpty: 'No extension tokens created yet.',
    revokedLabel: 'Revoked',
    activeLabel: 'Active',
  },
  id: {
    badge: 'Sinkronisasi Browser',
    title: 'Ekstensi Chrome PodsyPro',
    sub: 'Simpan listing Etsy saat browsing, pindai riwayat /sold kompetitor, dan sinkronkan ROAS Etsy Ads langsung ke PodsyPro.',
    detectedOn: 'Ekstensi Terdeteksi di Browser',
    detectedOff: 'Menunggu Ekstensi di Browser',
    downloadBtn: 'Unduh Ekstensi Chrome (.zip)',
    mintBtn: 'Buat & Hubungkan Token Ekstensi',
    mintingBtn: 'Membuat...',
    revokeBtn: 'Cabut Semua Token',
    revokingBtn: 'Mencabut...',
    copyToken: 'Salin',
    copied: 'Disalin',
    tokenNotice:
      'Demi keamanan, token ini hanya ditampilkan sekali. Jika ekstensi terpasang, token tersinkron otomatis atau dapat ditempel di pengaturan Side Panel.',
    installTitle: 'Instalasi di Chrome (3 Langkah)',
    steps: [
      'Klik "Unduh Ekstensi Chrome (.zip)" di atas lalu ekstrak folder ZIP-nya.',
      'Buka chrome://extensions di Chrome, aktifkan "Developer mode", lalu klik "Load unpacked" pada folder hasil ekstrak.',
      'Klik "Buat & Hubungkan Token Ekstensi" di sini. Tombol PodsyPro akan muncul di halaman Etsy.',
    ],
    featuresTitle: 'Kemampuan Ekstensi',
    features: [
      'Harga variasi langsung, rating ulasan, audit SEO + 1-klik Kloning PodsyPro AI',
      'Pemindai /sold untuk menemukan produk terlaris toko kompetitor',
      'Tangkap listing hasil pencarian Etsy & tambah kata kunci ke pantauan',
      'Sinkronisasi belanja, klik, dan ROAS Etsy Ads ke gudang data Anda',
    ],
    adsTitle: 'Data Etsy Ads Tersinkron',
    adsEmpty: 'Belum ada data Etsy Ads dari ekstensi.',
    actionsTitle: 'Aktivitas Ekstensi Terbaru',
    actionsEmpty: 'Belum ada aktivitas ekstensi.',
    tokensTitle: 'Token Ekstensi Terdaftar',
    tokensEmpty: 'Belum ada token dibuat.',
    revokedLabel: 'Dicabut',
    activeLabel: 'Aktif',
  },
} as const;

export function EtsyExtensionView({ locale }: { locale: EtsyCopyLocale }) {
  const t = COPY[locale];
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
        setFeedback(json.error || 'Token oluşturulamadı.');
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
      setFeedback('Bağlantı hatası oluştu.');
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
                <span>
                  {connectedAck
                    ? 'Token uzantıya otomatik senkronize edildi!'
                    : 'Yeni Uzantı Anahtarı'}
                </span>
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
                    <th className="py-2 font-medium">Tarih</th>
                    <th className="py-2 font-medium">Mağaza</th>
                    <th className="py-2 text-right font-medium">Harcama</th>
                    <th className="py-2 text-right font-medium">Ciro</th>
                    <th className="py-2 text-right font-medium">ROAS</th>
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
                    {new Date(act.created_at).toLocaleDateString('tr-TR')}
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
