'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  Flame,
  Globe2,
  Heart,
  Layers,
  Palette,
  Plus,
  Radar,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AdminIntelInsightsPayload } from '@/lib/etsy/intel-insights.server';

type IntelSubTab = 'winners' | 'opportunities' | 'tag-mining' | 'warehouse' | 'seo-audit';

function safeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function AdminIntelRadarTab() {
  const [subTab, setSubTab] = useState<IntelSubTab>('winners');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminIntelInsightsPayload | null>(null);
  const [onlyYoung, setOnlyYoung] = useState(false);

  // Tag mining selection state
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [promotingTags, setPromotingTags] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const loadInsights = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/intel-insights', { cache: 'no-store' });
      const json = (await res.json()) as AdminIntelInsightsPayload & { error?: string };
      if (!res.ok) {
        setBanner({ type: 'error', text: json.error || 'İstihbarat verileri yüklenemedi.' });
        return;
      }
      setData(json);
    } catch {
      setBanner({ type: 'error', text: 'Sunucu ile bağlantı kurulamadı.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInsights();
  }, [loadInsights]);

  const toggleTagSelection = (tag: string) => {
    setSelectedTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  };

  const promoteTagsToWatchlist = async (tagsToPromote: string[]) => {
    if (tagsToPromote.length === 0) return;
    setPromotingTags(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/intel-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tags: tagsToPromote, category: 'auto-discovered' }),
      });
      const json = (await res.json()) as { ok?: boolean; added?: number; error?: string };
      if (!res.ok || !json.ok) {
        setBanner({ type: 'error', text: json.error || 'Etiketler kuyruğa eklenemedi.' });
        return;
      }
      setBanner({
        type: 'ok',
        text: `${json.added || tagsToPromote.length} keşfedilen alt-niş kelime izleme listesine eklendi.`,
      });
      setSelectedTags(new Set());
      await loadInsights();
    } catch {
      setBanner({ type: 'error', text: 'Kuyruğa eklenirken ağ hatası oluştu.' });
    } finally {
      setPromotingTags(false);
    }
  };

  const tierBadge = (tier: string) => {
    if (tier === 'golden') {
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300';
    }
    if (tier === 'rising') {
      return 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300';
    }
    if (tier === 'balanced') {
      return 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300';
    }
    return 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
  };

  const winnerListings = onlyYoung ? data?.youngWinners || [] : data?.risingListings || [];
  const repeatRate =
    data && data.buyerSummary.unique_buyers > 0
      ? Math.round((data.buyerSummary.repeat_buyers / data.buyerSummary.unique_buyers) * 1000) / 10
      : 0;

  return (
    <div className="mt-5 space-y-5">
      {/* Header & Warehouse Source Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1641E]/15 text-[#F1641E]">
            <Radar className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Pazar İstihbaratı, Kazanan Radarı &amp; Kâr Analizi
              </h3>
              {data && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                    data.warehouseSource === 'cpanel_postgres'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                  }`}
                >
                  <Database className="h-3 w-3" />
                  {data.warehouseSource === 'cpanel_postgres'
                    ? 'Ana Veri Ambarı (Canlı)'
                    : 'Bulut Veritabanı'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              Günlük takip sinyalleri, genç kazananlar, fırsat skorları, oto-etiket madenciliği, kâr matrisi ve katalog SEO denetimi.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadInsights()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Yenile
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            banner.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          {banner.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: 'winners',
            icon: <Flame className="h-3.5 w-3.5" />,
            label: `Kazananlar Radarı (${data?.risingListings.length || 0})`,
          },
          {
            id: 'opportunities',
            icon: <TrendingUp className="h-3.5 w-3.5" />,
            label: `Fırsat Matrisi (${data?.opportunityKeywords.length || 0})`,
          },
          {
            id: 'tag-mining',
            icon: <Tag className="h-3.5 w-3.5" />,
            label: `Oto-Etiket Madenciliği (${data?.minedTags.length || 0})`,
          },
          {
            id: 'warehouse',
            icon: <Globe2 className="h-3.5 w-3.5" />,
            label: 'Varyasyon, LTV & Ülke Kârlılığı',
          },
          {
            id: 'seo-audit',
            icon: <ShieldCheck className="h-3.5 w-3.5" />,
            label: `Katalog SEO Denetçisi (${data?.seoIssues.length || 0})`,
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubTab(item.id as IntelSubTab)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === item.id
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-14 text-xs text-slate-500 dark:border-slate-800">
          <RefreshCw className="h-4 w-4 animate-spin text-[#F1641E]" />
          Pazar istihbarat verileri analiz ediliyor...
        </div>
      ) : (
        <>
          {/* 1. WINNERS & VELOCITY RADAR */}
          {subTab === 'winners' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  Günlük görüntülenme/favori artışı en yüksek ilanlar ve genç kazananlar. Tek tıkla PodsyPro AI Klon / Stüdyo hattına aktarabilirsiniz.
                </p>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={onlyYoung}
                    onChange={(e) => setOnlyYoung(e.target.checked)}
                    className="h-4 w-4 accent-[#F1641E]"
                  />
                  <span>Sadece Genç Kazananlar (&lt;= 90 gün)</span>
                </label>
              </div>

              {winnerListings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
                  Henüz bu kriterde yükselen ilan sinyali birikmedi.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Ürün &amp; Yaş</th>
                        <th className="py-2 pr-4 font-medium">Kaynak Kelime</th>
                        <th className="py-2 pr-4 font-medium">Fiyat</th>
                        <th className="py-2 pr-4 font-medium">Görüntüleme (Δ)</th>
                        <th className="py-2 pr-4 font-medium">Favori (Δ)</th>
                        <th className="py-2 pr-4 font-medium">Hız Skoru</th>
                        <th className="py-2 text-right font-medium">PodsyPro AI / Stüdyo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {winnerListings.map((w) => {
                        const href = safeExternalUrl(w.url);
                        return (
                          <tr key={w.listing_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2.5 pr-4">
                              <div className="flex items-center gap-2.5">
                                {w.image_url && (
                                  <img
                                    src={w.image_url}
                                    alt={w.title}
                                    className="h-9 w-9 shrink-0 rounded border border-slate-200 object-cover dark:border-slate-700"
                                  />
                                )}
                                <div className="min-w-0">
                                  <p className="max-w-[260px] truncate font-semibold text-slate-900 dark:text-white">
                                    {w.title}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                                    <span>{w.shop_name || '—'}</span>
                                    {w.is_young_winner && (
                                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                                        Genç ({w.listing_age_days}g)
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 pr-4 text-[11px] text-slate-500">
                              {w.source_keyword || '—'}
                            </td>
                            <td className="py-2.5 pr-4 font-mono font-bold">${w.price.toFixed(2)}</td>
                            <td className="py-2.5 pr-4 font-mono">
                              <span className="inline-flex items-center gap-1">
                                <Eye className="h-3 w-3 text-slate-400" />
                                {w.views.toLocaleString('tr-TR')}
                              </span>
                              {w.last_delta_views !== 0 && (
                                <span
                                  className={`ml-1 text-[10px] font-bold ${
                                    w.last_delta_views > 0 ? 'text-emerald-600' : 'text-slate-400'
                                  }`}
                                >
                                  ({w.last_delta_views > 0 ? `+${w.last_delta_views}` : w.last_delta_views})
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 pr-4 font-mono">
                              <span className="inline-flex items-center gap-1">
                                <Heart className="h-3 w-3 text-rose-400" />
                                {w.num_favorers.toLocaleString('tr-TR')}
                              </span>
                              {w.last_delta_favs !== 0 && (
                                <span
                                  className={`ml-1 text-[10px] font-bold ${
                                    w.last_delta_favs > 0 ? 'text-rose-500' : 'text-slate-400'
                                  }`}
                                >
                                  ({w.last_delta_favs > 0 ? `+${w.last_delta_favs}` : w.last_delta_favs})
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 pr-4 font-mono font-extrabold text-[#F1641E]">
                              {w.velocity_score}
                            </td>
                            <td className="py-2.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <a
                                  href={`/tr/etsy?view=ai-clone&clone_listing_id=${w.listing_id}`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#F1641E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#d85415]"
                                >
                                  <Sparkles className="h-3 w-3" />
                                  Özgün Benzerini Üret
                                </a>
                                <a
                                  href={`/tr/etsy?view=tools-studio&clone_listing_id=${w.listing_id}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                                  title="Tasarım Stüdyosu"
                                >
                                  <Palette className="h-3 w-3" />
                                </a>
                                {href && (
                                  <a
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Spiking Competitor Shops Strip */}
              {data && data.spikingShops.length > 0 && (
                <div>
                  <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <Store className="h-3.5 w-3.5 text-sky-500" />
                    Hızla Büyüyen Rakip Mağazalar
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {data.spikingShops.slice(0, 8).map((sh) => {
                      const shHref = safeExternalUrl(sh.url);
                      return (
                        <div
                          key={sh.shop_id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                              {sh.shop_name}
                            </p>
                            <p className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                              {sh.transaction_sold_count.toLocaleString('tr-TR')} satış{' '}
                              {sh.last_delta_sales > 0 && `(+${sh.last_delta_sales})`}
                            </p>
                          </div>
                          {shHref && (
                            <a
                              href={shHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. OPPORTUNITY MATRIX */}
          {subTab === 'opportunities' && (
            <div className="overflow-x-auto">
              {!data || data.opportunityKeywords.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
                  Henüz fırsat skoru hesaplanacak kelime özeti yok.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Kelime</th>
                      <th className="py-2 pr-4 font-medium">Fırsat Skoru</th>
                      <th className="py-2 pr-4 font-medium">Talep / Rekabet / İvme</th>
                      <th className="py-2 pr-4 font-medium">Etsy Rekabet</th>
                      <th className="py-2 pr-4 font-medium">Ort. Fiyat</th>
                      <th className="py-2 pr-4 font-medium">Ort. Görüntüleme (Δ)</th>
                      <th className="py-2 pr-4 font-medium">Ort. Favori (Δ)</th>
                      <th className="py-2 text-right font-medium">Üretim</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.opportunityKeywords.map((kw) => (
                      <tr key={kw.normalized_keyword} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                          {kw.keyword}
                          {kw.category && (
                            <span className="ml-2 text-[10px] font-normal text-slate-500">
                              {kw.category}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 whitespace-nowrap">
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${tierBadge(
                              kw.opportunity.tier
                            )}`}
                          >
                            {kw.opportunity.score}/100 · {kw.opportunity.label}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-500">
                          {kw.opportunity.demandScore} / {kw.opportunity.competitionScore} /{' '}
                          {kw.opportunity.momentumScore}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {kw.etsy_total_count.toLocaleString('tr-TR')}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">${kw.avg_price.toFixed(2)}</td>
                        <td className="py-2.5 pr-4 font-mono">
                          {kw.avg_views.toLocaleString('tr-TR')}{' '}
                          {kw.delta_avg_views !== 0 && (
                            <span
                              className={`text-[10px] ${
                                kw.delta_avg_views > 0 ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                            >
                              ({kw.delta_avg_views > 0 ? `+${kw.delta_avg_views}` : kw.delta_avg_views})
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {kw.avg_favorers.toLocaleString('tr-TR')}{' '}
                          {kw.delta_avg_favorers !== 0 && (
                            <span
                              className={`text-[10px] ${
                                kw.delta_avg_favorers > 0 ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                            >
                              ({kw.delta_avg_favorers > 0 ? `+${kw.delta_avg_favorers}` : kw.delta_avg_favorers})
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          <a
                            href={`/tr/etsy?view=tools-studio&niche=${encodeURIComponent(kw.keyword)}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#F1641E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#d85415]"
                          >
                            <Palette className="h-3 w-3" />
                            Stüdyoda Üret
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* 3. AUTO-TAG MINING & SUB-NICHE DISCOVERY */}
          {subTab === 'tag-mining' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  En çok görüntülenen/favorilenen ilanların etiketlerinden türetilen ancak henüz takip listenizde bulunmayan yüksek potansiyelli alt-niş kelimeler.
                </p>
                {selectedTags.size > 0 && (
                  <button
                    type="button"
                    disabled={promotingTags}
                    onClick={() => void promoteTagsToWatchlist(Array.from(selectedTags))}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1641E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#d85415] disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Seçilenleri Kuyruğa Ekle ({selectedTags.size})
                  </button>
                )}
              </div>

              {!data || data.minedTags.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
                  Henüz önerilecek yeni alt-etiket bulunamadı.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <tr>
                        <th className="w-8 py-2 pr-2" />
                        <th className="py-2 pr-4 font-medium">Keşfedilen Alt-Niş Etiketi</th>
                        <th className="py-2 pr-4 font-medium">Keşif Skoru</th>
                        <th className="py-2 pr-4 font-medium">Geçtiği İlan</th>
                        <th className="py-2 pr-4 font-medium">Ort. Fiyat</th>
                        <th className="py-2 pr-4 font-medium">Ort. Favori</th>
                        <th className="py-2 pr-4 font-medium">Dijital %</th>
                        <th className="py-2 text-right font-medium">İşlem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {data.minedTags.map((tag) => {
                        const checked = selectedTags.has(tag.tag);
                        return (
                          <tr key={tag.normalized_tag} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2.5 pr-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleTagSelection(tag.tag)}
                                className="h-3.5 w-3.5 accent-[#F1641E]"
                              />
                            </td>
                            <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                              {tag.tag}
                            </td>
                            <td className="py-2.5 pr-4 font-mono font-bold text-[#F1641E]">
                              {tag.discovery_score}/100
                            </td>
                            <td className="py-2.5 pr-4 font-mono">{tag.occurrences}x</td>
                            <td className="py-2.5 pr-4 font-mono">${tag.avg_price.toFixed(2)}</td>
                            <td className="py-2.5 pr-4 font-mono">
                              {tag.avg_favorers.toLocaleString('tr-TR')}
                            </td>
                            <td className="py-2.5 pr-4 font-mono">%{tag.digital_share_pct}</td>
                            <td className="py-2.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                disabled={promotingTags}
                                onClick={() => void promoteTagsToWatchlist([tag.tag])}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                              >
                                <Plus className="h-3 w-3" />
                                Kuyruğa Ekle
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 4. DEEP WAREHOUSE ANALYTICS (VARIATIONS, BUYER LTV, COUNTRY PROFIT) */}
          {subTab === 'warehouse' && data && (
            <div className="space-y-6">
              {Object.keys(data.warehouseCounts).length > 0 && (
                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    { k: 'listings_count', label: 'cPanel İlan' },
                    { k: 'shops_count', label: 'cPanel Mağaza' },
                    { k: 'receipts_count', label: 'cPanel Sipariş' },
                    { k: 'transactions_count', label: 'Kalem / Varyasyon' },
                    { k: 'payments_count', label: 'Ödeme Kaydı' },
                    { k: 'listing_snapshots_count', label: 'Günlük Snapshot' },
                  ].map((item) => (
                    <div
                      key={item.k}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <p className="text-[10px] font-medium text-slate-500">{item.label}</p>
                      <p className="mt-1 font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                        {Number(data.warehouseCounts[item.k] || 0).toLocaleString('tr-TR')}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Buyer LTV Strip */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs">Toplam Sipariş</span>
                    <Layers className="h-4 w-4 text-[#F1641E]" />
                  </div>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
                    {data.buyerSummary.total_orders.toLocaleString('tr-TR')}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs">Tekil Alıcı</span>
                    <Users className="h-4 w-4 text-sky-500" />
                  </div>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-sky-600 dark:text-sky-400">
                    {data.buyerSummary.unique_buyers.toLocaleString('tr-TR')}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs">Tekrar Alan Müşteri</span>
                    <Heart className="h-4 w-4 text-emerald-500" />
                  </div>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {data.buyerSummary.repeat_buyers.toLocaleString('tr-TR')}
                    <span className="ml-1.5 text-xs font-semibold text-slate-500">
                      (%{repeatRate})
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Variations Breakdown */}
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <h4 className="mb-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                    En Çok Satan Varyasyonlar (Beden / Renk / Format)
                  </h4>
                  {data.variations.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Henüz varyasyonlu sipariş kaydı bulunmuyor.
                    </p>
                  ) : (
                    <div className="max-h-80 overflow-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                          <tr>
                            <th className="py-2 pr-3 font-medium">Özellik</th>
                            <th className="py-2 pr-3 font-medium">Değer</th>
                            <th className="py-2 pr-3 font-medium">Adet</th>
                            <th className="py-2 text-right font-medium">Ciro</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {data.variations.map((v, idx) => (
                            <tr key={`${v.property_name}-${v.value_name}-${idx}`}>
                              <td className="py-2 pr-3 text-slate-500">{v.property_name}</td>
                              <td className="py-2 pr-3 font-semibold text-slate-900 dark:text-white">
                                {v.value_name}
                              </td>
                              <td className="py-2 pr-3 font-mono">{v.units_sold}</td>
                              <td className="py-2 text-right font-mono font-bold text-emerald-600">
                                {v.revenue.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Repeat Buyers LTV Table */}
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <h4 className="mb-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                    Sadık Müşteriler (2+ Sipariş &amp; LTV)
                  </h4>
                  {data.repeatBuyers.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Henüz birden fazla sipariş vermiş müşteri kaydı yok.
                    </p>
                  ) : (
                    <div className="max-h-80 overflow-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                          <tr>
                            <th className="py-2 pr-3 font-medium">Alıcı</th>
                            <th className="py-2 pr-3 font-medium">Ülke</th>
                            <th className="py-2 pr-3 font-medium">Sipariş</th>
                            <th className="py-2 text-right font-medium">Toplam Harcama</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {data.repeatBuyers.map((b) => (
                            <tr key={b.buyer_key}>
                              <td className="py-2 pr-3">
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  {b.buyer_name || b.buyer_key}
                                </p>
                                {b.buyer_email && (
                                  <p className="text-[10px] text-slate-500">{b.buyer_email}</p>
                                )}
                              </td>
                              <td className="py-2 pr-3 font-mono">{b.country_iso || '—'}</td>
                              <td className="py-2 pr-3 font-mono font-bold text-[#F1641E]">
                                {b.order_count}x
                              </td>
                              <td className="py-2 text-right font-mono font-bold text-emerald-600">
                                {b.total_spent.toFixed(2)} {b.currency}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Country Net Profitability Heatmap */}
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h4 className="mb-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                  Ülke Bazlı Net Kârlılık Analizi (Brüt, Kargo, Vergi, Kesinti, Net)
                </h4>
                {data.countryProfit.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    Henüz ülke bazlı sipariş verisi senkronize edilmemiş.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                        <tr>
                          <th className="py-2 pr-4 font-medium">Ülke</th>
                          <th className="py-2 pr-4 font-medium">Sipariş</th>
                          <th className="py-2 pr-4 font-medium">Brüt Ciro</th>
                          <th className="py-2 pr-4 font-medium">Kargo</th>
                          <th className="py-2 pr-4 font-medium">Vergi / KDV</th>
                          <th className="py-2 pr-4 font-medium">Etsy Kesinti</th>
                          <th className="py-2 pr-4 font-medium">Net Kazanç</th>
                          <th className="py-2 text-right font-medium">Net Marj %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {data.countryProfit.map((cp) => {
                          const marginPct =
                            cp.gross_revenue > 0
                              ? Math.round((cp.net_total / cp.gross_revenue) * 1000) / 10
                              : 0;
                          return (
                            <tr key={cp.country_iso} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="py-2 pr-4 font-mono font-bold text-slate-900 dark:text-white">
                                {cp.country_iso}
                              </td>
                              <td className="py-2 pr-4 font-mono">{cp.orders_count}</td>
                              <td className="py-2 pr-4 font-mono">{cp.gross_revenue.toFixed(2)}</td>
                              <td className="py-2 pr-4 font-mono text-slate-500">
                                {cp.shipping_total.toFixed(2)}
                              </td>
                              <td className="py-2 pr-4 font-mono text-slate-500">
                                {cp.tax_total.toFixed(2)}
                              </td>
                              <td className="py-2 pr-4 font-mono text-rose-500">
                                -{cp.fees_total.toFixed(2)}
                              </td>
                              <td className="py-2 pr-4 font-mono font-bold text-emerald-600">
                                {cp.net_total.toFixed(2)}
                              </td>
                              <td className="py-2 text-right font-mono font-bold">
                                <span
                                  className={
                                    marginPct >= 75
                                      ? 'text-emerald-600'
                                      : marginPct >= 50
                                        ? 'text-amber-600'
                                        : 'text-rose-500'
                                  }
                                >
                                  %{marginPct}
                                </span>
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
          )}

          {/* 5. CATALOG SEO HEALTH AUDITOR */}
          {subTab === 'seo-audit' && data && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: 'Denetlenen Aktif İlan', val: data.seoSummary.total_listings, cls: 'text-slate-900 dark:text-white' },
                  { label: 'Videosuz İlan', val: data.seoSummary.missing_video, cls: 'text-amber-600' },
                  { label: '13 Etiketten Az', val: data.seoSummary.low_tags, cls: 'text-rose-600' },
                  { label: 'Kısa Başlık (<60)', val: data.seoSummary.short_title, cls: 'text-orange-600' },
                  { label: 'Kısa Açıklama (<250)', val: data.seoSummary.short_desc, cls: 'text-sky-600' },
                  { label: 'Düşük Stok (<=3)', val: data.seoSummary.low_stock, cls: 'text-purple-600' },
                ].map((box) => (
                  <div
                    key={box.label}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <p className="text-[10px] font-medium text-slate-500">{box.label}</p>
                    <p className={`mt-1 font-mono text-xl font-extrabold ${box.cls}`}>
                      {box.val.toLocaleString('tr-TR')}
                    </p>
                  </div>
                ))}
              </div>

              {data.seoIssues.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
                  Katalogda kritik SEO eksiği tespit edilmedi.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Ürün</th>
                        <th className="py-2 pr-4 font-medium">Görüntü / Fav</th>
                        <th className="py-2 pr-4 font-medium">Tespit Edilen Eksikler</th>
                        <th className="py-2 text-right font-medium">Optimize Et</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {data.seoIssues.map((row) => (
                        <tr key={row.listing_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 pr-4">
                            <p className="max-w-[300px] truncate font-semibold text-slate-900 dark:text-white">
                              {row.title}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {row.shop_name || `#${row.listing_id}`} · ${row.price.toFixed(2)}
                            </p>
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-[11px]">
                            {row.views.toLocaleString('tr-TR')}v / {row.num_favorers.toLocaleString('tr-TR')}f
                          </td>
                          <td className="py-2.5 pr-4">
                            <div className="flex flex-wrap gap-1">
                              {row.issues.map((iss) => (
                                <span
                                  key={iss}
                                  className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                >
                                  {iss}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            <a
                              href={`/tr/etsy?view=ai-clone&clone_listing_id=${row.listing_id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#F1641E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#d85415]"
                            >
                              <Sparkles className="h-3 w-3" />
                              PodsyPro AI İyileştir
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
