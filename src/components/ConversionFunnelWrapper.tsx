'use client';

import { useState } from 'react';
import { BarChart3, CheckCircle2, Clock, TrendingUp, Users } from 'lucide-react';
import { AnimatedCounter } from '@/components/AnimatedCounter';

export interface FunnelMetrics {
  seatsTotal: number;
  seatsFilled: number;
  seatsRemaining: number;
  totalUsers: number;
  totalRequests: number;
  pendingPayments: number;
  approvedPayments: number;
  rejectedPayments: number;
  paidMembers: number;
}

interface ConversionFunnelWrapperProps {
  metrics: FunnelMetrics;
  children?: React.ReactNode;
}

function pct(numerator: number, denominator: number): number {
  if (!denominator || denominator <= 0) return 0;
  return Math.min(100, Math.round((numerator / denominator) * 1000) / 10);
}

export function ConversionFunnelWrapper({
  metrics,
  children,
}: ConversionFunnelWrapperProps) {
  const [viewMode, setViewMode] = useState<'funnel' | 'rates'>('funnel');

  const requestRate = pct(metrics.totalRequests, metrics.totalUsers);
  const approvalRate = pct(metrics.approvedPayments, metrics.totalRequests);
  const overallConversion = pct(metrics.paidMembers, metrics.totalUsers);
  const seatFillRate = pct(metrics.seatsFilled, metrics.seatsTotal);

  const stages = [
    {
      label: 'Kayıtlı Hesaplar',
      count: metrics.totalUsers,
      width: metrics.totalUsers > 0 ? 100 : 0,
      note: 'Toplam öğrenci ve yönetici profili',
      barClass: 'bg-[#212121] dark:bg-slate-200',
    },
    {
      label: 'Gönderilen Ödeme Talepleri',
      count: metrics.totalRequests,
      width: metrics.totalUsers > 0 ? Math.max(metrics.totalRequests > 0 ? 12 : 0, requestRate) : 0,
      note: `Kayıtlı hesapların %${requestRate}'i`,
      barClass: 'bg-[#F1641E]/80',
    },
    {
      label: 'Onaylı Ücretli Üyeler',
      count: metrics.paidMembers,
      width: metrics.totalUsers > 0 ? Math.max(metrics.paidMembers > 0 ? 10 : 0, overallConversion) : 0,
      note: `Genel %${overallConversion} · Talep onay oranı %${approvalRate}`,
      barClass: 'bg-[#F1641E]',
    },
  ];

  return (
    <div className="space-y-6">
      {children}

      <section
        aria-label="Dönüşüm Hunisi Metrikleri"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF1EB] text-[#F1641E]">
                <TrendingUp className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Dönüşüm Hunisi ve Kontenjan Kullanımı
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Veritabanı kayıtlarından canlı olarak hesaplanan aşama özeti.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setViewMode('funnel')}
              className={`rounded-md px-3 py-1.5 transition ${
                viewMode === 'funnel'
                  ? 'bg-[#212121] text-white dark:bg-[#F1641E]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Huni
            </button>
            <button
              type="button"
              onClick={() => setViewMode('rates')}
              className={`rounded-md px-3 py-1.5 transition ${
                viewMode === 'rates'
                  ? 'bg-[#212121] text-white dark:bg-[#F1641E]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Oranlar
            </button>
          </div>
        </div>

        {viewMode === 'funnel' ? (
          <div className="mt-6 space-y-5">
            {stages.map((stage) => (
              <div key={stage.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {stage.label}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs text-slate-500">{stage.note}</span>
                    <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      <AnimatedCounter value={stage.count} locale="tr-TR" />
                    </span>
                  </div>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${stage.barClass}`}
                    style={{ width: `${stage.width}%` }}
                  />
                </div>
              </div>
            ))}

            {/* Kurucu Kontenjan Çubuğu */}
            <div className="mt-6 rounded-xl border border-[#F1641E]/25 bg-[#FFF1EB]/60 p-4 dark:border-[#F1641E]/30 dark:bg-[#F1641E]/10">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-[#212121] dark:text-white">
                  Kurucu Kontenjan Kapasitesi (
                  <AnimatedCounter value={metrics.seatsFilled} locale="tr-TR" /> /{' '}
                  <AnimatedCounter value={metrics.seatsTotal} locale="tr-TR" />)
                </span>
                <span className="font-mono text-[#C94B0F] dark:text-[#FDB996] tabular-nums">
                  <AnimatedCounter value={metrics.seatsRemaining} locale="tr-TR" /> kontenjan kaldı · %
                  <AnimatedCounter
                    value={seatFillRate}
                    decimals={1}
                    format={(v) => (Number.isInteger(v) ? String(v) : v.toFixed(1))}
                  />{' '}
                  dolu
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white dark:bg-slate-900">
                <div
                  className="h-full rounded-full bg-[#F1641E] transition-all duration-500"
                  style={{ width: `${seatFillRate}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <Users className="h-4 w-4 text-slate-500" />
              <p className="mt-2 text-xs text-slate-500">Kayıt → Ödeme Talebi</p>
              <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                <AnimatedCounter
                  value={requestRate}
                  prefix="%"
                  decimals={1}
                  format={(v) => (Number.isInteger(v) ? String(v) : v.toFixed(1))}
                />
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <p className="mt-2 text-xs text-slate-500">Onay Oranı</p>
              <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-emerald-600">
                <AnimatedCounter
                  value={approvalRate}
                  prefix="%"
                  decimals={1}
                  format={(v) => (Number.isInteger(v) ? String(v) : v.toFixed(1))}
                />
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <BarChart3 className="h-4 w-4 text-[#F1641E]" />
              <p className="mt-2 text-xs text-slate-500">Genel Ücretli Dönüşüm</p>
              <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#F1641E]">
                <AnimatedCounter
                  value={overallConversion}
                  prefix="%"
                  decimals={1}
                  format={(v) => (Number.isInteger(v) ? String(v) : v.toFixed(1))}
                />
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <Clock className="h-4 w-4 text-amber-600" />
              <p className="mt-2 text-xs text-slate-500">Bekleyen / Reddedilen</p>
              <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                <AnimatedCounter value={metrics.pendingPayments} locale="tr-TR" /> /{' '}
                <AnimatedCounter value={metrics.rejectedPayments} locale="tr-TR" />
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
