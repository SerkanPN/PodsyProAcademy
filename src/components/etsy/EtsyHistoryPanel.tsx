'use client';

import { Clock, RotateCcw, Trash2 } from 'lucide-react';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyHistoryEntry } from '@/components/etsy/EtsyShellTypes';

interface EtsyHistoryPanelProps {
  items: EtsyHistoryEntry[];
  loading: boolean;
  locale: EtsyCopyLocale;
  intlLocale: string;
  onOpen: (entry: EtsyHistoryEntry) => void;
  onDelete: (id: string) => void;
}

const LABELS = {
  en: {
    title: 'My Recent Analyses',
    empty: 'Your past searches, listings, and shop analyses will appear here for quick access.',
    reopen: 'Open',
    results: 'results',
    types: {
      keyword: 'Tag',
      trend: 'Trend',
      competitor: 'Competitor',
      market: 'Market',
      listing: 'Listing',
      shop: 'Shop',
      ai: 'PodsyPro AI',
    },
  },
  tr: {
    title: 'Son Analizlerim',
    empty: 'Yaptığınız aramalar, ilan ve mağaza analizleri hızlı erişim için burada listelenir.',
    reopen: 'Aç',
    results: 'sonuç',
    types: {
      keyword: 'Etiket',
      trend: 'Trend',
      competitor: 'Rakip',
      market: 'Pazar',
      listing: 'İlan',
      shop: 'Mağaza',
      ai: 'PodsyPro AI',
    },
  },
  id: {
    title: 'Riwayat Analisis Saya',
    empty: 'Pencarian, produk, dan analisis toko Anda akan muncul di sini untuk akses cepat.',
    reopen: 'Buka',
    results: 'hasil',
    types: {
      keyword: 'Tag',
      trend: 'Tren',
      competitor: 'Kompetitor',
      market: 'Pasar',
      listing: 'Produk',
      shop: 'Toko',
      ai: 'PodsyPro AI',
    },
  },
} as const;

export function EtsyHistoryPanel({
  items,
  loading,
  locale,
  intlLocale,
  onOpen,
  onDelete,
}: EtsyHistoryPanelProps) {
  const t = LABELS[locale];

  const fmtDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(intlLocale, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  if (!loading && items.length === 0) return null;

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
      <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#212121] dark:text-white">
        <Clock className="h-3.5 w-3.5 text-[#F1641E]" />
        <span>{t.title}</span>
      </div>

      {loading ? (
        <div className="py-3 text-xs text-neutral-500">...</div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {items.slice(0, 12).map((entry) => (
            <div
              key={entry.id}
              className="group inline-flex max-w-full items-center overflow-hidden rounded-full border border-neutral-200 bg-[#F5F5F5] text-xs transition hover:border-[#F1641E] dark:border-white/10 dark:bg-white/[0.04]"
            >
              <button
                type="button"
                onClick={() => onOpen(entry)}
                className="inline-flex min-w-0 items-center gap-1.5 px-3 py-1.5 text-left"
              >
                <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-[#F1641E]">
                  {t.types[entry.analysis_type] || entry.analysis_type}
                </span>
                <span className="max-w-[160px] truncate font-medium text-[#212121] dark:text-neutral-200">
                  {entry.query}
                </span>
                {entry.results_count > 0 && (
                  <span className="shrink-0 font-mono text-[10px] text-neutral-500">
                    ({entry.results_count})
                  </span>
                )}
                <span className="hidden shrink-0 text-[10px] text-neutral-400 sm:inline">
                  · {fmtDate(entry.created_at)}
                </span>
                <RotateCcw className="h-3 w-3 shrink-0 text-neutral-400 group-hover:text-[#F1641E]" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(entry.id)}
                aria-label="Delete"
                className="border-l border-neutral-200 px-2 py-1.5 text-neutral-400 transition hover:text-rose-600 dark:border-white/10"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
