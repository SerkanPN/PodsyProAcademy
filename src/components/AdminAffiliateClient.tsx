'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Pencil,
  Search,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  markReferrerEventsPaidAction,
  updateAffiliateDefaultRateAction,
  updateAffiliatePayoutInfoAction,
  updateReferralEventAction,
  upsertReferralEventForPaymentAction,
} from '@/app/admin/actions';
import { getNextAffiliatePayoutWindow } from '@/lib/affiliate/payout-window';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import type {
  AccountStatus,
  PayoutMethod,
  ReferralEvent,
  ReferralEventStatus,
  UserRole,
} from '@/lib/types';

export interface AffiliateProfileLite {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: UserRole;
  account_status?: AccountStatus;
  referral_code: string;
  referred_by: string | null;
  payout_method?: PayoutMethod | null;
  payout_address?: string | null;
  payout_account_name?: string | null;
  affiliate_rate_percent?: number | null;
  created_at: string;
}

export interface AffiliatePaymentLite {
  id: string;
  user_id: string;
  plan_id: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
  plan_name: string;
}

interface AdminAffiliateClientProps {
  profiles: AffiliateProfileLite[];
  payments: AffiliatePaymentLite[];
  initialEvents: ReferralEvent[];
  initialDefaultRate: number;
  migration0011Ready: boolean;
}

const PAYOUT_METHOD_LABELS: Record<string, string> = {
  usdt_trc20: 'USDT (TRC20)',
  usdt_bep20: 'USDT (BEP20)',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank: 'Banka / IBAN',
  payoneer: 'Payoneer',
  other: 'Diğer',
};

function payoutMethodLabel(method?: string | null): string {
  if (!method) return 'Tanımlanmadı';
  return PAYOUT_METHOD_LABELS[method] || method;
}

function eventStatusLabelTr(status: ReferralEventStatus | 'none'): string {
  if (status === 'paid') return 'Ödendi';
  if (status === 'approved') return 'Ödenecek (Onaylı)';
  if (status === 'pending') return 'Bekliyor';
  if (status === 'cancelled') return 'İptal';
  return 'Hesaplanmadı';
}

function eventStatusBadgeClass(status: ReferralEventStatus | 'none'): string {
  if (status === 'paid') return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300';
  if (status === 'approved') return 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300';
  if (status === 'pending') return 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300';
  if (status === 'cancelled') return 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300';
  return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
}

function paymentStatusLabelTr(status?: string): string {
  if (status === 'approved') return 'Ödeme Onaylı';
  if (status === 'pending') return 'Ödeme Bekliyor';
  if (status === 'rejected') return 'Ödeme Reddedildi';
  if (status === 'refunded') return 'İade';
  return 'Ödeme Yok';
}

function formatMonthKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabelTr(monthKey: string): string {
  if (monthKey === 'all') return 'Tüm Zamanlar';
  const [y, m] = monthKey.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('tr-TR', { year: 'numeric', month: 'long' });
}

function formatTotals(totals: Record<string, number>): string {
  const entries = Object.entries(totals).filter(([, v]) => v > 0);
  if (entries.length === 0) return '0';
  return entries
    .map(([cur, val]) => `${val.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ${cur}`)
    .join(' + ');
}

function AnimatedCurrencyTotals({ totals }: { totals: Record<string, number> }) {
  const entries = Object.entries(totals).filter(([, v]) => v > 0);
  if (entries.length === 0) {
    return <AnimatedCounter value={0} locale="tr-TR" />;
  }
  return (
    <>
      {entries.map(([cur, val], idx) => (
        <span key={cur}>
          {idx > 0 ? ' + ' : ''}
          <AnimatedCounter
            value={val}
            decimals={2}
            format={(v) => v.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
            suffix={` ${cur}`}
          />
        </span>
      ))}
    </>
  );
}

function addCurrency(bucket: Record<string, number>, currency: string, amount: number) {
  const cur = currency || 'USD';
  bucket[cur] = (bucket[cur] || 0) + (Number(amount) || 0);
}

function csvCell(val: unknown): string {
  const s = String(val ?? '');
  return `"${s.replaceAll('"', '""')}"`;
}

interface EnrichedReferralRow {
  student: AffiliateProfileLite;
  referrer: AffiliateProfileLite;
  latestPayment: AffiliatePaymentLite | null;
  event: ReferralEvent | null;
  monthKey: string;
  effectiveRate: number;
  computedCommission: number;
  effectiveCurrency: string;
  effectiveStatus: ReferralEventStatus | 'none';
}

export function AdminAffiliateClient({
  profiles: initialProfiles,
  payments,
  initialEvents,
  initialDefaultRate,
  migration0011Ready,
}: AdminAffiliateClientProps) {
  const [profiles, setProfiles] = useState<AffiliateProfileLite[]>(initialProfiles);
  const [events, setEvents] = useState<ReferralEvent[]>(initialEvents);
  const [defaultRate, setDefaultRate] = useState<number>(initialDefaultRate);
  const [rateDraft, setRateDraft] = useState<string>(String(initialDefaultRate));

  const [view, setView] = useState<'referrers' | 'ledger'>('referrers');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Payout info modal
  const [editingReferrer, setEditingReferrer] = useState<AffiliateProfileLite | null>(null);
  const [payoutMethodDraft, setPayoutMethodDraft] = useState<PayoutMethod | ''>('');
  const [payoutAddressDraft, setPayoutAddressDraft] = useState('');
  const [payoutNameDraft, setPayoutNameDraft] = useState('');
  const [payoutRateDraft, setPayoutRateDraft] = useState('');

  // Commission / payout modal for a single student referral row
  const [editingRow, setEditingRow] = useState<EnrichedReferralRow | null>(null);
  const [rowStatusDraft, setRowStatusDraft] = useState<ReferralEventStatus>('approved');
  const [rowAmountDraft, setRowAmountDraft] = useState('0');
  const [rowCurrencyDraft, setRowCurrencyDraft] = useState('IDR');
  const [rowNoteDraft, setRowNoteDraft] = useState('');

  // Bulk pay modal for a referrer
  const [bulkPayTarget, setBulkPayTarget] = useState<{
    referrer: AffiliateProfileLite;
    eventIds: string[];
    totalText: string;
  } | null>(null);
  const [bulkPayNote, setBulkPayNote] = useState('');

  const profileById = useMemo(() => {
    const map: Record<string, AffiliateProfileLite> = {};
    for (const p of profiles) map[p.id] = p;
    return map;
  }, [profiles]);

  const latestPaymentByUser = useMemo(() => {
    const map: Record<string, AffiliatePaymentLite> = {};
    for (const p of payments) {
      if (!map[p.user_id] || new Date(p.created_at) > new Date(map[p.user_id].created_at)) {
        map[p.user_id] = p;
      }
    }
    return map;
  }, [payments]);

  const eventByStudentAndPayment = useMemo(() => {
    const byPayment: Record<string, ReferralEvent> = {};
    const byStudent: Record<string, ReferralEvent> = {};
    for (const ev of events) {
      if (ev.payment_request_id) byPayment[ev.payment_request_id] = ev;
      if (
        !byStudent[ev.referred_user_id] ||
        new Date(ev.created_at) > new Date(byStudent[ev.referred_user_id].created_at)
      ) {
        byStudent[ev.referred_user_id] = ev;
      }
    }
    return { byPayment, byStudent };
  }, [events]);

  // Build every referred student row (even if referral_events hasn't been inserted yet)
  const allRows = useMemo<EnrichedReferralRow[]>(() => {
    const list: EnrichedReferralRow[] = [];
    for (const student of profiles) {
      if (!student.referred_by) continue;
      const referrer = profileById[student.referred_by];
      if (!referrer) continue;
      const latestPayment = latestPaymentByUser[student.id] || null;
      const event =
        (latestPayment && eventByStudentAndPayment.byPayment[latestPayment.id]) ||
        eventByStudentAndPayment.byStudent[student.id] ||
        null;

      const effectiveRate =
        event?.commission_rate && event.commission_rate > 0
          ? Number(event.commission_rate)
          : referrer.affiliate_rate_percent !== null && referrer.affiliate_rate_percent !== undefined
            ? Number(referrer.affiliate_rate_percent)
            : defaultRate;

      const effectiveCurrency = event?.currency || latestPayment?.currency || 'USD';
      const orderAmt = Number(event?.order_amount || latestPayment?.amount || 0);
      const computedCommission =
        event && Number(event.commission_amount) > 0
          ? Number(event.commission_amount)
          : latestPayment?.status === 'approved'
            ? Math.round(orderAmt * effectiveRate) / 100
            : 0;

      list.push({
        student,
        referrer,
        latestPayment,
        event,
        monthKey: formatMonthKey(event?.created_at || latestPayment?.created_at || student.created_at),
        effectiveRate,
        computedCommission,
        effectiveCurrency,
        effectiveStatus: event?.status || 'none',
      });
    }
    list.sort(
      (a, b) => new Date(b.student.created_at).getTime() - new Date(a.student.created_at).getTime()
    );
    return list;
  }, [profiles, profileById, latestPaymentByUser, eventByStudentAndPayment, defaultRate]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    set.add(formatMonthKey(new Date().toISOString()));
    for (const r of allRows) {
      if (r.monthKey) set.add(r.monthKey);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [allRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((row) => {
      if (monthFilter !== 'all' && row.monthKey !== monthFilter) return false;
      if (!q) return true;
      return (
        row.referrer.full_name.toLowerCase().includes(q) ||
        row.referrer.email.toLowerCase().includes(q) ||
        (row.referrer.phone || '').toLowerCase().includes(q) ||
        row.referrer.referral_code.toLowerCase().includes(q) ||
        (row.referrer.payout_address || '').toLowerCase().includes(q) ||
        row.student.full_name.toLowerCase().includes(q) ||
        row.student.email.toLowerCase().includes(q) ||
        (row.student.phone || '').toLowerCase().includes(q)
      );
    });
  }, [allRows, monthFilter, search]);

  // Group filtered rows by referrer
  const referrerGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        referrer: AffiliateProfileLite;
        rows: EnrichedReferralRow[];
        pendingTotals: Record<string, number>;
        approvedTotals: Record<string, number>;
        paidTotals: Record<string, number>;
        openEventIds: string[];
      }
    >();

    for (const row of filteredRows) {
      if (!map.has(row.referrer.id)) {
        map.set(row.referrer.id, {
          referrer: row.referrer,
          rows: [],
          pendingTotals: {},
          approvedTotals: {},
          paidTotals: {},
          openEventIds: [],
        });
      }
      const g = map.get(row.referrer.id)!;
      g.rows.push(row);
      if (row.effectiveStatus === 'paid') {
        addCurrency(g.paidTotals, row.effectiveCurrency, row.computedCommission);
      } else if (row.effectiveStatus === 'approved') {
        addCurrency(g.approvedTotals, row.effectiveCurrency, row.computedCommission);
        if (row.event) g.openEventIds.push(row.event.id);
      } else if (row.effectiveStatus === 'pending' || (row.effectiveStatus === 'none' && row.latestPayment?.status === 'approved')) {
        addCurrency(g.pendingTotals, row.effectiveCurrency, row.computedCommission);
        if (row.event) g.openEventIds.push(row.event.id);
      }
    }

    return Array.from(map.values()).sort((a, b) => b.rows.length - a.rows.length);
  }, [filteredRows]);

  const kpis = useMemo(() => {
    const pending: Record<string, number> = {};
    const approved: Record<string, number> = {};
    const paid: Record<string, number> = {};

    for (const r of filteredRows) {
      if (r.effectiveStatus === 'paid') addCurrency(paid, r.effectiveCurrency, r.computedCommission);
      else if (r.effectiveStatus === 'approved')
        addCurrency(approved, r.effectiveCurrency, r.computedCommission);
      else if (
        r.effectiveStatus === 'pending' ||
        (r.effectiveStatus === 'none' && r.latestPayment?.status === 'approved')
      ) {
        addCurrency(pending, r.effectiveCurrency, r.computedCommission);
      }
    }

    return {
      totalReferred: filteredRows.length,
      activeReferrers: referrerGroups.length,
      pending,
      approved,
      paid,
    };
  }, [filteredRows, referrerGroups.length]);

  function handleCopy(text: string, key: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    });
  }

  async function handleSaveDefaultRate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await updateAffiliateDefaultRateAction(Number(rateDraft));
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Komisyon oranı kaydedilemedi.' });
      return;
    }
    setDefaultRate(res.rate ?? Number(rateDraft));
    setFeedback({ type: 'ok', text: `Varsayılan komisyon oranı %${res.rate} olarak güncellendi.` });
  }

  function openEditReferrer(ref: AffiliateProfileLite) {
    setEditingReferrer(ref);
    setPayoutMethodDraft((ref.payout_method || '') as PayoutMethod | '');
    setPayoutAddressDraft(ref.payout_address || '');
    setPayoutNameDraft(ref.payout_account_name || '');
    setPayoutRateDraft(
      ref.affiliate_rate_percent !== null && ref.affiliate_rate_percent !== undefined
        ? String(ref.affiliate_rate_percent)
        : ''
    );
    setFeedback(null);
  }

  async function handleSaveReferrerPayout(e: React.FormEvent) {
    e.preventDefault();
    if (!editingReferrer) return;
    setBusy(true);
    setFeedback(null);
    const res = await updateAffiliatePayoutInfoAction({
      userId: editingReferrer.id,
      payoutMethod: payoutMethodDraft,
      payoutAddress: payoutAddressDraft,
      payoutAccountName: payoutNameDraft,
      affiliateRatePercent: payoutRateDraft,
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Ödeme bilgileri kaydedilemedi.' });
      return;
    }

    const parsedRate = payoutRateDraft.trim() === '' ? null : Number(payoutRateDraft);
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === editingReferrer.id
          ? {
              ...p,
              payout_method: (payoutMethodDraft || null) as PayoutMethod | null,
              payout_address: payoutAddressDraft.trim() || null,
              payout_account_name: payoutNameDraft.trim() || null,
              affiliate_rate_percent: parsedRate,
            }
          : p
      )
    );
    setEditingReferrer(null);
    setFeedback({ type: 'ok', text: 'Referans sahibinin ödeme bilgileri güncellendi.' });
  }

  function openEditRow(row: EnrichedReferralRow) {
    setEditingRow(row);
    setRowStatusDraft(row.event?.status || (row.latestPayment?.status === 'approved' ? 'approved' : 'pending'));
    setRowAmountDraft(String(row.computedCommission || 0));
    setRowCurrencyDraft(row.effectiveCurrency || 'IDR');
    setRowNoteDraft(row.event?.payout_note || '');
    setFeedback(null);
  }

  async function handleSaveRow(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRow) return;
    setBusy(true);
    setFeedback(null);
    const amountNum = Number(rowAmountDraft);

    if (editingRow.event) {
      const res = await updateReferralEventAction({
        eventId: editingRow.event.id,
        status: rowStatusDraft,
        commissionAmount: amountNum,
        currency: rowCurrencyDraft,
        payoutNote: rowNoteDraft,
      });
      setBusy(false);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error || 'Hakediş güncellenemedi.' });
        return;
      }
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === editingRow.event!.id
            ? {
                ...ev,
                status: rowStatusDraft,
                commission_amount: amountNum,
                currency: rowCurrencyDraft,
                paid_at: res.paidAt,
                payout_note: rowNoteDraft.trim() || null,
              }
            : ev
        )
      );
    } else {
      const res = await upsertReferralEventForPaymentAction({
        referrerId: editingRow.referrer.id,
        referredUserId: editingRow.student.id,
        paymentRequestId: editingRow.latestPayment?.id || null,
        planId: editingRow.latestPayment?.plan_id || null,
        orderAmount: Number(editingRow.latestPayment?.amount || 0),
        currency: rowCurrencyDraft,
        commissionRate: editingRow.effectiveRate,
        commissionAmount: amountNum,
        status: rowStatusDraft,
        payoutNote: rowNoteDraft,
      });
      setBusy(false);
      if (!res.ok || !res.id) {
        setFeedback({ type: 'err', text: res.error || 'Hakediş kaydı oluşturulamadı.' });
        return;
      }
      setEvents((prev) => [
        {
          id: res.id!,
          referrer_id: editingRow.referrer.id,
          referred_user_id: editingRow.student.id,
          plan_id: editingRow.latestPayment?.plan_id || null,
          payment_request_id: editingRow.latestPayment?.id || null,
          order_amount: Number(editingRow.latestPayment?.amount || 0),
          currency: rowCurrencyDraft,
          commission_rate: editingRow.effectiveRate,
          commission_amount: amountNum,
          status: rowStatusDraft,
          paid_at: rowStatusDraft === 'paid' ? new Date().toISOString() : null,
          payout_note: rowNoteDraft.trim() || null,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    }

    setEditingRow(null);
    setFeedback({ type: 'ok', text: 'Hakediş ve ödeme durumu kaydedildi.' });
  }

  async function handleConfirmBulkPay(e: React.FormEvent) {
    e.preventDefault();
    if (!bulkPayTarget) return;
    setBusy(true);
    setFeedback(null);
    const res = await markReferrerEventsPaidAction({
      eventIds: bulkPayTarget.eventIds,
      payoutNote: bulkPayNote,
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Toplu ödeme işaretleme başarısız.' });
      return;
    }
    const idSet = new Set(bulkPayTarget.eventIds);
    setEvents((prev) =>
      prev.map((ev) =>
        idSet.has(ev.id)
          ? { ...ev, status: 'paid', paid_at: res.paidAt, payout_note: bulkPayNote.trim() || ev.payout_note }
          : ev
      )
    );
    setBulkPayTarget(null);
    setBulkPayNote('');
    setFeedback({
      type: 'ok',
      text: `${res.count} adet hakediş kaydı "Ödendi" olarak işaretlendi.`,
    });
  }

  function handleExportCsv() {
    const header = [
      'Referans Sahibi',
      'Referans Email',
      'Referans Telefon',
      'Referans Kodu',
      'Ödeme Yöntemi',
      'Ödeme Adresi',
      'Hesap Sahibi Adı',
      'Kullanan Öğrenci',
      'Öğrenci Email',
      'Öğrenci Telefon',
      'Kayıt Tarihi',
      'Paket',
      'Öğrenci Ödemesi',
      'Para Birimi',
      'Öğrenci Ödeme Durumu',
      'Komisyon Oranı (%)',
      'Hakediş Tutarı',
      'Hakediş Durumu',
      'Ödeme Notu',
    ];
    const lines = [header.map(csvCell).join(',')];
    for (const r of filteredRows) {
      lines.push(
        [
          r.referrer.full_name,
          r.referrer.email,
          r.referrer.phone || '',
          r.referrer.referral_code,
          payoutMethodLabel(r.referrer.payout_method),
          r.referrer.payout_address || '',
          r.referrer.payout_account_name || '',
          r.student.full_name,
          r.student.email,
          r.student.phone || '',
          new Date(r.student.created_at).toLocaleString('tr-TR'),
          r.latestPayment?.plan_name || '—',
          r.latestPayment?.amount ?? 0,
          r.effectiveCurrency,
          paymentStatusLabelTr(r.latestPayment?.status),
          r.effectiveRate,
          r.computedCommission,
          eventStatusLabelTr(r.effectiveStatus),
          r.event?.payout_note || '',
        ]
          .map(csvCell)
          .join(',')
      );
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `podsy-affiliate-${monthFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Affiliate &amp; Referans Hakediş Yönetimi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Referans kodunu kullanan tüm öğrencileri, tarihlerini, referans sahiplerinin ödeme adreslerini ve ay sonu hakedişlerini tek ekrandan yönetin.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Download className="h-3.5 w-3.5" />
          CSV / Excel İndir
        </button>
      </div>

      {/* Migration uyarısı */}
      {!migration0011Ready && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">
              Ödeme adresi ve otomatik komisyon sütunları henüz veritabanına eklenmemiş.
            </p>
            <p className="mt-0.5 opacity-90">
              Referans kullanımlarını şu an görebiliyorsunuz; ancak ödeme yöntemi, ödeme adresi, özel komisyon oranı ve ödeme tarihi kaydetmek için Supabase SQL Editor&apos;da{' '}
              <code className="font-mono font-semibold">0011_affiliate_payout_system.sql</code> dosyasını çalıştırmanız gerekir.
            </p>
          </div>
        </div>
      )}

      {/* 30 Günlük (Gelecek Ayın Aynı Günü) Ödeme Kuralı */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-900 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
        <span>
          <strong>Ödeme Takvimi Kuralı:</strong> Onaylı hakedişler güvenlik ve iade kontrolü için <strong>30 gün</strong> bekletilir; bugün onaylanan ödemenin komisyonu <strong>gelecek ayın aynı gününde</strong> hesaba ödenmeye hazır olur (min. $50 USD eşdeğeri).
        </span>
      </div>

      {/* KPI Kartları */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">Referanslı Öğrenci</p>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-indigo-600">
            <AnimatedCounter value={kpis.totalReferred} locale="tr-TR" />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">Aktif Referans Sahibi</p>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-[#F1641E]">
            <AnimatedCounter value={kpis.activeReferrers} locale="tr-TR" />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">Bekleyen Hakediş</p>
          <p className="mt-2 font-mono text-lg font-extrabold tabular-nums text-amber-600">
            <AnimatedCurrencyTotals totals={kpis.pending} />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">Ödenecek (Onaylı)</p>
          <p className="mt-2 font-mono text-lg font-extrabold tabular-nums text-sky-600">
            <AnimatedCurrencyTotals totals={kpis.approved} />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">Toplam Ödenen</p>
          <p className="mt-2 font-mono text-lg font-extrabold tabular-nums text-emerald-600">
            <AnimatedCurrencyTotals totals={kpis.paid} />
          </p>
        </div>
      </div>

      {/* Kontrol Çubuğu: Görünüm + Ay Filtresi + Arama + Varsayılan Oran */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setView('referrers')}
              className={`rounded-lg px-3 py-1.5 transition ${
                view === 'referrers'
                  ? 'bg-[#F1641E] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Referans Sahipleri ({referrerGroups.length})
            </button>
            <button
              type="button"
              onClick={() => setView('ledger')}
              className={`rounded-lg px-3 py-1.5 transition ${
                view === 'ledger'
                  ? 'bg-[#F1641E] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Tüm Hareketler ({filteredRows.length})
            </button>
          </div>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">Tüm Zamanlar</option>
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabelTr(m)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="İsim, e-posta, telefon, kod ara..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <form onSubmit={handleSaveDefaultRate} className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
              Varsayılan %:
            </span>
            <input
              type="number"
              step="0.5"
              min="0"
              max="100"
              value={rateDraft}
              onChange={(e) => setRateDraft(e.target.value)}
              className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              Kaydet
            </button>
          </form>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Kapat">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Görünüm 1: Referans Sahipleri */}
      {view === 'referrers' ? (
        referrerGroups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <Users className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
              Seçili dönemde referans koduyla kayıt olmuş öğrenci bulunamadı.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Bir öğrenci kayıt formuna referans kodu girerek kaydolduğunda referans sahibi ve ay sonu hakediş bilgileri burada listelenir.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {referrerGroups.map((group) => {
              const ref = group.referrer;
              const isOpen = expandedIds[ref.id] ?? true;
              const openTotalText = formatTotals({
                ...Object.entries(group.approvedTotals).reduce(
                  (acc, [k, v]) => ({ ...acc, [k]: (acc[k] || 0) + v }),
                  {} as Record<string, number>
                ),
                ...Object.entries(group.pendingTotals).reduce(
                  (acc, [k, v]) => ({ ...acc, [k]: (acc[k] || 0) + v }),
                  { ...group.approvedTotals }
                ),
              });
              const refRate =
                ref.affiliate_rate_percent !== null && ref.affiliate_rate_percent !== undefined
                  ? ref.affiliate_rate_percent
                  : defaultRate;

              return (
                <div
                  key={ref.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  {/* Referans Sahibi Üst Kart */}
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 dark:border-slate-800 lg:flex-row lg:items-center">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {ref.full_name || 'İsimsiz Kullanıcı'}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF1EB] px-2 py-0.5 font-mono text-xs font-bold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
                          {ref.referral_code}
                          <button
                            type="button"
                            onClick={() => handleCopy(ref.referral_code, `code-${ref.id}`)}
                            aria-label="Referans kodunu kopyala"
                          >
                            {copiedKey === `code-${ref.id}` ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          Komisyon: %{refRate}
                        </span>
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {group.rows.length} öğrenci
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span>{ref.email}</span>
                        <span className="font-mono">{ref.phone || 'Telefon girilmemiş'}</span>
                      </div>

                      {/* Ödeme Bilgisi */}
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950">
                        <Wallet className="h-3.5 w-3.5 text-[#F1641E]" />
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {payoutMethodLabel(ref.payout_method)}:
                        </span>
                        {ref.payout_address ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-slate-700 dark:text-slate-300">
                            {ref.payout_address}
                            <button
                              type="button"
                              onClick={() => handleCopy(ref.payout_address!, `addr-${ref.id}`)}
                              className="text-[#F1641E]"
                              aria-label="Ödeme adresini kopyala"
                            >
                              {copiedKey === `addr-${ref.id}` ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </span>
                        ) : (
                          <span className="italic text-amber-600 dark:text-amber-400">
                            Henüz ödeme adresi girilmemiş
                          </span>
                        )}
                        {ref.payout_account_name && (
                          <span className="text-slate-500">({ref.payout_account_name})</span>
                        )}
                      </div>
                    </div>

                    {/* Sağ: Hakediş Özeti & İşlemler */}
                    <div className="flex flex-col items-start gap-2.5 lg:items-end shrink-0">
                      <div className="flex flex-wrap gap-3 text-xs lg:justify-end">
                        <div className="rounded-lg bg-sky-50 px-3 py-1.5 dark:bg-sky-500/10">
                          <span className="text-slate-500">Ödenecek: </span>
                          <span className="font-mono font-bold text-sky-700 dark:text-sky-300">
                            {formatTotals(group.approvedTotals)}
                          </span>
                        </div>
                        <div className="rounded-lg bg-amber-50 px-3 py-1.5 dark:bg-amber-500/10">
                          <span className="text-slate-500">Bekleyen: </span>
                          <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                            {formatTotals(group.pendingTotals)}
                          </span>
                        </div>
                        <div className="rounded-lg bg-emerald-50 px-3 py-1.5 dark:bg-emerald-500/10">
                          <span className="text-slate-500">Ödenen: </span>
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                            {formatTotals(group.paidTotals)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditReferrer(ref)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                        >
                          <Pencil className="h-3 w-3" />
                          Ödeme Bilgisi Düzenle
                        </button>
                        {group.openEventIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setBulkPayTarget({
                                referrer: ref,
                                eventIds: group.openEventIds,
                                totalText: openTotalText,
                              });
                              setBulkPayNote('');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Toplu Ödendi İşaretle
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedIds((prev) => ({ ...prev, [ref.id]: !isOpen }))
                          }
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-slate-900 dark:border-slate-700 dark:hover:text-white"
                          aria-label="Öğrencileri aç/kapat"
                        >
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Alt Tablo: Bu kodu kullanan öğrenciler */}
                  {isOpen && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-100 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                          <tr>
                            <th className="px-4 py-2.5 font-medium">Kullanan Öğrenci</th>
                            <th className="px-4 py-2.5 font-medium">İletişim</th>
                            <th className="px-4 py-2.5 font-medium">Kayıt Tarihi</th>
                            <th className="px-4 py-2.5 font-medium">Paket / Ödeme</th>
                            <th className="px-4 py-2.5 font-medium">Hakediş</th>
                            <th className="px-4 py-2.5 font-medium">Hakediş Durumu</th>
                            <th className="px-4 py-2.5 text-right font-medium">İşlem</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {group.rows.map((row) => (
                            <tr key={row.student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                {row.student.full_name || '—'}
                              </td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                <p>{row.student.email}</p>
                                {row.student.phone && (
                                  <p className="font-mono text-[11px] text-slate-400">
                                    {row.student.phone}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                {new Date(row.student.created_at).toLocaleString('tr-TR')}
                              </td>
                              <td className="px-4 py-3">
                                {row.latestPayment ? (
                                  <div>
                                    <p className="font-mono font-semibold text-slate-900 dark:text-white">
                                      {row.latestPayment.amount} {row.latestPayment.currency}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      {row.latestPayment.plan_name} ·{' '}
                                      {paymentStatusLabelTr(row.latestPayment.status)}
                                    </p>
                                  </div>
                                ) : (
                                  <span className="text-slate-400">Ödeme yok</span>
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                {row.computedCommission.toLocaleString('tr-TR', {
                                  maximumFractionDigits: 2,
                                })}{' '}
                                {row.effectiveCurrency}
                                <span className="ml-1 text-[10px] font-normal text-slate-400">
                                  (%{row.effectiveRate})
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${eventStatusBadgeClass(
                                    row.effectiveStatus
                                  )}`}
                                >
                                  {eventStatusLabelTr(row.effectiveStatus)}
                                </span>
                                {row.event?.paid_at ? (
                                  <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                                    {new Date(row.event.paid_at).toLocaleDateString('tr-TR')}
                                  </p>
                                ) : row.effectiveStatus !== 'cancelled' && row.latestPayment?.status === 'approved' ? (
                                  (() => {
                                    const win = getNextAffiliatePayoutWindow(
                                      row.event?.created_at || row.latestPayment?.created_at || row.student.created_at
                                    );
                                    return (
                                      <p className="mt-0.5 text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                                        {win.isEligibleNow
                                          ? `Uygun: ${win.windowLabelTr}`
                                          : `60g bekleme (${win.daysRemaining}g) · ${win.windowLabelTr}`}
                                      </p>
                                    );
                                  })()
                                ) : null}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => openEditRow(row)}
                                  className="rounded-lg border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                                >
                                  {row.event ? 'Düzenle' : 'Hakediş Oluştur'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* Görünüm 2: Tüm Referans Hareketleri */
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950">
              <tr>
                <th className="px-4 py-3 font-medium">Tarih</th>
                <th className="px-4 py-3 font-medium">Referans Sahibi &amp; Kod</th>
                <th className="px-4 py-3 font-medium">Kullanan Öğrenci</th>
                <th className="px-4 py-3 font-medium">Paket / Ödeme</th>
                <th className="px-4 py-3 font-medium">Hakediş</th>
                <th className="px-4 py-3 font-medium">Durum</th>
                <th className="px-4 py-3 text-right font-medium">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRows.map((row) => (
                <tr key={row.student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {new Date(row.student.created_at).toLocaleString('tr-TR')}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {row.referrer.full_name}
                    </p>
                    <p className="font-mono text-[11px] text-[#C94B0F] dark:text-[#FF9B6B]">
                      {row.referrer.referral_code}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {row.student.full_name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {row.student.email}
                      {row.student.phone ? ` · ${row.student.phone}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {row.latestPayment ? (
                      <span className="font-mono">
                        {row.latestPayment.amount} {row.latestPayment.currency} (
                        {paymentStatusLabelTr(row.latestPayment.status)})
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                    {row.computedCommission.toLocaleString('tr-TR', {
                      maximumFractionDigits: 2,
                    })}{' '}
                    {row.effectiveCurrency}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${eventStatusBadgeClass(
                        row.effectiveStatus
                      )}`}
                    >
                      {eventStatusLabelTr(row.effectiveStatus)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEditRow(row)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                    >
                      {row.event ? 'Düzenle' : 'Oluştur'}
                    </button>
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Kayıt bulunamadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: Referans Sahibi Ödeme Bilgileri Düzenle */}
      {editingReferrer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Ödeme Bilgileri — {editingReferrer.full_name}
                </h2>
                <p className="font-mono text-[11px] text-slate-400">
                  {editingReferrer.referral_code} · {editingReferrer.email}
                </p>
              </div>
              <button type="button" onClick={() => setEditingReferrer(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveReferrerPayout} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ödeme Yöntemi
                </label>
                <select
                  value={payoutMethodDraft}
                  onChange={(e) => setPayoutMethodDraft(e.target.value as PayoutMethod | '')}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">Seçiniz...</option>
                  {Object.entries(PAYOUT_METHOD_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ödeme Adresi / Cüzdan / IBAN / Numara
                </label>
                <input
                  type="text"
                  value={payoutAddressDraft}
                  onChange={(e) => setPayoutAddressDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Hesap Sahibi Adı
                </label>
                <input
                  type="text"
                  value={payoutNameDraft}
                  onChange={(e) => setPayoutNameDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Özel Komisyon Oranı % (boş bırakırsanız varsayılan %{defaultRate} kullanılır)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  value={payoutRateDraft}
                  onChange={(e) => setPayoutRateDraft(e.target.value)}
                  placeholder={String(defaultRate)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingReferrer(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
                >
                  {busy ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tekil Hakediş Düzenle / Oluştur */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Hakediş Kaydı
                </h2>
                <p className="text-[11px] text-slate-500">
                  {editingRow.referrer.full_name} ← {editingRow.student.full_name}
                </p>
              </div>
              <button type="button" onClick={() => setEditingRow(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveRow} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Hakediş Tutarı
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={rowAmountDraft}
                    onChange={(e) => setRowAmountDraft(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Para Birimi
                  </label>
                  <select
                    value={rowCurrencyDraft}
                    onChange={(e) => setRowCurrencyDraft(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="IDR">IDR</option>
                    <option value="TRY">TRY</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Hakediş Durumu
                </label>
                <select
                  value={rowStatusDraft}
                  onChange={(e) => setRowStatusDraft(e.target.value as ReferralEventStatus)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="pending">Bekliyor</option>
                  <option value="approved">Ödenecek (Onaylı)</option>
                  <option value="paid">Ödendi</option>
                  <option value="cancelled">İptal</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ödeme Dekont / Notu
                </label>
                <textarea
                  rows={2}
                  value={rowNoteDraft}
                  onChange={(e) => setRowNoteDraft(e.target.value)}
                  placeholder="Örn. 31.12.2026 USDT TRC20 TXID..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
                >
                  {busy ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Toplu Ödendi İşaretle */}
      {bulkPayTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Toplu Ödeme Onayı
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              <strong className="text-slate-900 dark:text-white">
                {bulkPayTarget.referrer.full_name}
              </strong>{' '}
              adlı referans sahibine ait <strong>{bulkPayTarget.eventIds.length}</strong> adet açık hakediş ({bulkPayTarget.totalText}) <strong>Ödendi</strong> olarak işaretlenecek.
            </p>
            <form onSubmit={handleConfirmBulkPay} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Transfer Notu / TXID (isteğe bağlı)
                </label>
                <input
                  type="text"
                  value={bulkPayNote}
                  onChange={(e) => setBulkPayNote(e.target.value)}
                  placeholder="Örn. Aralık 2026 toplu ödeme - TXID..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBulkPayTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busy ? 'İşleniyor...' : 'Ödendi İşaretle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
