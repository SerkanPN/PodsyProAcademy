'use client';

import { Award, Crown, Flame, Medal, ShieldCheck, ShoppingBag, Trophy } from 'lucide-react';
import type { LeaderboardEntry, StorePlatform } from '@/lib/types';
import { formatMoneyFromUsd, getIntlLocale, type GeoPricing } from '@/lib/geo';
import type { LeaderboardSummary } from '@/lib/leaderboard/server';

interface LeaderboardClientProps {
  initialEntries: LeaderboardEntry[];
  initialSummary: LeaderboardSummary;
  locale: string;
  geoPricing: GeoPricing;
}

const COPY = {
  en: {
    eyebrow: 'TOP 10 VERIFIED SALES',
    title: 'Top 10 Successful Selling Stores',
    subtitle:
      'Real student stores actively generating sales, verified and maintained exclusively by administration so you can see the system working in practice.',
    privacyNote:
      'If your store is in the Top 10, your name and store appear in full and green. All other members remain masked (Se***).',
    readOnlyNote: 'Admin-verified Top 10 list · Read-only',
    migrationBanner:
      'Database setup pending: Run migration 0015_store_metrics_and_leaderboard.sql in Supabase so verified sales and revenue metrics can be displayed.',
    kpiStores: 'Top Ranked Stores',
    kpiSales: 'Top 10 Total Sales',
    kpiRevenue: 'Top 10 Combined Revenue',
    youBadge: 'You',
    medals: {
      1: 'Gold',
      2: 'Silver',
      3: 'Bronze',
    },
    platforms: {
      etsy: 'Etsy',
      shopify: 'Shopify',
      amazon: 'Amazon',
      shopee: 'Shopee',
      tiktok_shop: 'TikTok Shop',
      other: 'Other',
    },
    cols: {
      rank: '#',
      member: 'Member',
      store: 'Store & Niche',
      platform: 'Platform',
      progress: '365-Day',
      sales: 'Total Sales',
      revenue: 'Total Revenue',
    },
    noNiche: 'Digital / POD',
    emptyTitle: 'Top 10 sales rankings will appear here soon',
    emptyBody:
      'Verified student store sales are reviewed and published exclusively by administration. Check back as new stores record their first confirmed orders.',
  },
  tr: {
    eyebrow: 'TOP 10 BAŞARILI SATICILAR',
    title: 'En Başarılı İlk 10 Mağaza Sıralaması',
    subtitle:
      'Sistemin gerçek satış ürettiğini görebilmeniz için yalnızca yönetici tarafından doğrulanan, aktif satış yapmış en başarılı 10 öğrenci mağazası.',
    privacyNote:
      'Kendi mağazanız Top 10 listesinde yer alıyorsa adınız ve mağaza adınız tam ve yeşil renkte, diğer tüm üyeler gizlilik gereği maskeli (Se***) görünür.',
    readOnlyNote: 'Yönetici onaylı Top 10 listesi · Salt okunur',
    migrationBanner:
      'Veritabanı kurulumu bekleniyor: Satış ve ciro metriklerinin görüntülenebilmesi için Supabase üzerinde 0015_store_metrics_and_leaderboard.sql dosyasını çalıştırın.',
    kpiStores: 'Top 10 Mağaza',
    kpiSales: 'Top 10 Toplam Satış',
    kpiRevenue: 'Top 10 Toplam Ciro',
    youBadge: 'Sen',
    medals: {
      1: 'Altın',
      2: 'Gümüş',
      3: 'Bronz',
    },
    platforms: {
      etsy: 'Etsy',
      shopify: 'Shopify',
      amazon: 'Amazon',
      shopee: 'Shopee',
      tiktok_shop: 'TikTok Shop',
      other: 'Diğer',
    },
    cols: {
      rank: '#',
      member: 'Üye',
      store: 'Mağaza ve Niş',
      platform: 'Platform',
      progress: '365 Gün',
      sales: 'Toplam Satış',
      revenue: 'Toplam Ciro',
    },
    noNiche: 'Dijital / POD',
    emptyTitle: 'Top 10 satış sıralaması yakında burada yer alacak',
    emptyBody:
      'Başarılı öğrenci mağazalarının satış verileri yalnızca yönetici tarafından doğrulanarak bu listeye eklenir.',
  },
  id: {
    eyebrow: 'TOP 10 PENJUALAN TERVERIFIKASI',
    title: 'Peringkat Top 10 Toko Berpenjualan Sukses',
    subtitle:
      '10 toko siswa paling sukses yang sudah menghasilkan penjualan nyata dan diverifikasi oleh admin sebagai bukti sistem berjalan.',
    privacyNote:
      'Jika toko Anda masuk Top 10, nama dan toko Anda tampil penuh berwarna hijau. Anggota lain tetap disamarkan (Se***).',
    readOnlyNote: 'Daftar Top 10 terverifikasi admin · Hanya baca',
    migrationBanner:
      'Migrasi database tertunda: Jalankan 0015_store_metrics_and_leaderboard.sql di Supabase agar data penjualan dapat ditampilkan.',
    kpiStores: 'Toko Top 10',
    kpiSales: 'Total Penjualan Top 10',
    kpiRevenue: 'Total Omzet Top 10',
    youBadge: 'Anda',
    medals: {
      1: 'Emas',
      2: 'Perak',
      3: 'Perunggu',
    },
    platforms: {
      etsy: 'Etsy',
      shopify: 'Shopify',
      amazon: 'Amazon',
      shopee: 'Shopee',
      tiktok_shop: 'TikTok Shop',
      other: 'Lainnya',
    },
    cols: {
      rank: '#',
      member: 'Anggota',
      store: 'Toko & Niche',
      platform: 'Platform',
      progress: '365 Hari',
      sales: 'Total Penjualan',
      revenue: 'Total Omzet',
    },
    noNiche: 'Digital / POD',
    emptyTitle: 'Daftar Top 10 akan segera tampil di sini',
    emptyBody:
      'Data penjualan toko siswa diverifikasi dan dipublikasikan secara eksklusif oleh admin.',
  },
} as const;

export function LeaderboardClient({
  initialEntries,
  initialSummary,
  locale,
  geoPricing,
}: LeaderboardClientProps) {
  const c = COPY[locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en'];
  const intlLocale = getIntlLocale(locale);

  const formatInt = (val: number) =>
    new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 0 }).format(val);

  const formatMoney = (usd: number) =>
    formatMoneyFromUsd(usd, geoPricing.currency, geoPricing.rate, locale);

  const getPlatformLabel = (p: StorePlatform) => c.platforms[p] || c.platforms.other;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F5F5F5] px-4 py-8 sm:px-6 lg:px-8 dark:bg-[#0E0E10]">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Clean Header */}
        <div className="border-b border-neutral-200 pb-6 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider text-[#F1641E] uppercase">
            <Trophy className="h-3.5 w-3.5" />
            <span>{c.eyebrow}</span>
            <span className="text-neutral-300 dark:text-neutral-700">·</span>
            <span className="inline-flex items-center gap-1 font-medium tracking-normal text-neutral-600 normal-case dark:text-neutral-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {c.readOnlyNote}
            </span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
            {c.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
            {c.subtitle}
          </p>
          <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {c.privacyNote}
          </p>
        </div>

        {!initialSummary.metricsReady && (
          <div className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            {c.migrationBanner}
          </div>
        )}

        {/* 3-Column Top 10 Summary KPIs */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>{c.kpiStores}</span>
              <Trophy className="h-4 w-4 text-neutral-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#212121] tabular-nums dark:text-white">
              {formatInt(initialSummary.totalStores)} / 10
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>{c.kpiSales}</span>
              <ShoppingBag className="h-4 w-4 text-neutral-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#212121] tabular-nums dark:text-white">
              {formatInt(initialSummary.totalCombinedSales)}
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>{c.kpiRevenue}</span>
              <Crown className="h-4 w-4 text-[#F1641E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#212121] tabular-nums dark:text-white">
              {formatMoney(initialSummary.totalCombinedRevenueUsd)}
            </p>
          </div>
        </div>

        {/* Read-Only Top 10 List */}
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
          {initialEntries.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Trophy className="mx-auto h-10 w-10 text-neutral-300 dark:text-neutral-600" />
              <h3 className="mt-4 font-display text-lg font-bold text-[#212121] dark:text-white">
                {c.emptyTitle}
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                {c.emptyBody}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
                    <th className="w-28 px-5 py-3.5">{c.cols.rank}</th>
                    <th className="px-4 py-3.5">{c.cols.member}</th>
                    <th className="px-4 py-3.5">{c.cols.store}</th>
                    <th className="px-4 py-3.5">{c.cols.platform}</th>
                    <th className="px-4 py-3.5 text-right">{c.cols.progress}</th>
                    <th className="px-4 py-3.5 text-right">{c.cols.sales}</th>
                    <th className="px-5 py-3.5 text-right">{c.cols.revenue}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                  {initialEntries.map((entry) => {
                    const isSelf = entry.isCurrentUser;
                    return (
                      <tr
                        key={`${entry.rank}-${entry.maskedStoreName}-${entry.platform}`}
                        className={
                          isSelf
                            ? 'bg-emerald-50/80 dark:bg-emerald-500/15'
                            : 'hover:bg-neutral-50/80 dark:hover:bg-white/[0.02]'
                        }
                      >
                        <td className="px-5 py-4 font-mono font-bold tabular-nums">
                          {entry.rank === 1 ? (
                            <span
                              title={c.medals[1]}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/80 bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-500 px-2.5 py-1 text-[11px] font-bold text-amber-950 shadow-sm shadow-amber-500/20"
                            >
                              <Crown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>#1 · {c.medals[1]}</span>
                            </span>
                          ) : entry.rank === 2 ? (
                            <span
                              title={c.medals[2]}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-sm shadow-slate-400/15 dark:border-slate-400/60 dark:from-slate-200 dark:via-slate-300 dark:to-slate-400 dark:text-slate-950"
                            >
                              <Medal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>#2 · {c.medals[2]}</span>
                            </span>
                          ) : entry.rank === 3 ? (
                            <span
                              title={c.medals[3]}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CD7F32]/70 bg-gradient-to-br from-[#F4C89A] via-[#DF9A57] to-[#B87333] px-2.5 py-1 text-[11px] font-bold text-[#3B1E08] shadow-sm shadow-[#B87333]/20"
                            >
                              <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>#3 · {c.medals[3]}</span>
                            </span>
                          ) : (
                            <span
                              className={`inline-block pl-1 ${
                                isSelf
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-neutral-700 dark:text-neutral-300'
                              }`}
                            >
                              #{entry.rank}
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-semibold ${
                                isSelf
                                  ? 'font-bold text-emerald-700 dark:text-emerald-400'
                                  : 'text-[#212121] dark:text-white'
                              }`}
                            >
                              {entry.maskedMemberName}
                            </span>
                            {isSelf && (
                              <span className="rounded bg-emerald-600/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300">
                                {c.youBadge}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div
                            className={`font-semibold ${
                              isSelf
                                ? 'font-bold text-emerald-700 dark:text-emerald-400'
                                : 'text-[#212121] dark:text-white'
                            }`}
                          >
                            {entry.maskedStoreName}
                          </div>
                          <div
                            className={`mt-0.5 text-[11px] ${
                              isSelf
                                ? 'text-emerald-700/80 dark:text-emerald-300/80'
                                : 'text-neutral-500 dark:text-neutral-400'
                            }`}
                          >
                            {entry.niche || c.noNiche}
                          </div>
                        </td>

                        <td
                          className={`px-4 py-4 font-medium ${
                            isSelf
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          {getPlatformLabel(entry.platform)}
                        </td>

                        <td
                          className={`px-4 py-4 text-right font-mono font-medium tabular-nums ${
                            isSelf
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          <span className="inline-flex items-center justify-end gap-1">
                            <Flame
                              className={`h-3 w-3 ${
                                isSelf ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#F1641E]'
                              }`}
                            />
                            {entry.assistantDaysCompleted}/365
                          </span>
                        </td>

                        <td
                          className={`px-4 py-4 text-right font-mono font-semibold tabular-nums ${
                            isSelf
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-[#212121] dark:text-white'
                          }`}
                        >
                          {formatInt(entry.totalSales)}
                        </td>

                        <td
                          className={`px-5 py-4 text-right font-mono font-bold tabular-nums ${
                            isSelf
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-[#212121] dark:text-white'
                          }`}
                        >
                          {formatMoney(entry.totalRevenueUsd)}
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
    </div>
  );
}
