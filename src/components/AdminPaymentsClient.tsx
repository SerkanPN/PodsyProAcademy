'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Mail,
  MapPin,
  Phone,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { reviewPaymentAction } from '@/app/admin/actions';
import { pickI18n, type PaymentRequest, type PaymentStatus, type UserRole } from '@/lib/types';

interface ReferrerLite {
  full_name: string;
  email: string;
  referral_code: string;
}

interface AdminPaymentsClientProps {
  initialRequests: PaymentRequest[];
  referrersById?: Record<string, ReferrerLite>;
}

type StatusFilter = 'all' | PaymentStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Tümü' },
  { value: 'pending', label: 'Bekleyen' },
  { value: 'approved', label: 'Onaylanan' },
  { value: 'rejected', label: 'Reddedilen' },
  { value: 'refunded', label: 'İade' },
];

function statusLabelTr(status: PaymentStatus): string {
  if (status === 'pending') return 'Bekliyor';
  if (status === 'approved') return 'Onaylandı';
  if (status === 'rejected') return 'Reddedildi';
  return 'İade Edildi';
}

function statusBadgeClass(status: PaymentStatus): string {
  if (status === 'pending') {
    return 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300';
  }
  if (status === 'approved') {
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300';
  }
  if (status === 'rejected') {
    return 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300';
  }
  return 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200';
}

function roleLabelTr(role?: UserRole | null): string {
  if (role === 'level_1') return 'Öğrenci';
  if (role === 'level_2') return 'Master';
  if (role === 'level_3') return 'PhD';
  if (role === 'admin') return 'Yönetici';
  if (role === 'tools_only') return 'Eski Plan';
  return 'Beklemede';
}

function detectMethodTag(referenceNote?: string | null): string | null {
  if (!referenceNote) return null;
  const match = referenceNote.match(/^\[([^\]]+)\]/);
  return match ? match[1] : null;
}

function receiptUrl(path: string): string {
  return `/api/storage/signed-url?bucket=payment-receipts&path=${encodeURIComponent(path)}`;
}

function isPdfPath(path: string): boolean {
  return /\.pdf($|\?)/i.test(path);
}

export function AdminPaymentsClient({
  initialRequests,
  referrersById = {},
}: AdminPaymentsClientProps) {
  const [requests, setRequests] = useState<PaymentRequest[]>(initialRequests);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [previewReq, setPreviewReq] = useState<PaymentRequest | null>(null);

  const counts = useMemo(() => {
    const c = { all: requests.length, pending: 0, approved: 0, rejected: 0, refunded: 0 };
    for (const r of requests) {
      if (r.status === 'pending') c.pending += 1;
      else if (r.status === 'approved') c.approved += 1;
      else if (r.status === 'rejected') c.rejected += 1;
      else if (r.status === 'refunded') c.refunded += 1;
    }
    return c;
  }, [requests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (!q) return true;
      const planTitle = pickI18n(req.plans?.name_i18n, 'tr', req.plans?.slug || '');
      return (
        (req.profiles?.full_name || '').toLowerCase().includes(q) ||
        (req.profiles?.email || '').toLowerCase().includes(q) ||
        (req.profiles?.phone || '').toLowerCase().includes(q) ||
        (req.reference_note || '').toLowerCase().includes(q) ||
        (req.external_tx_id || '').toLowerCase().includes(q) ||
        planTitle.toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, search]);

  async function handleDecision(req: PaymentRequest, decision: 'approved' | 'rejected') {
    setBusyId(req.id);
    setFeedback(null);
    const adminNote = notesById[req.id] ?? '';

    try {
      const result = await reviewPaymentAction({
        requestId: req.id,
        decision,
        adminNote,
      });

      if (!result.ok) {
        setFeedback({ type: 'err', text: result.error || 'İşlem başarısız oldu.' });
        return;
      }

      setRequests((prev) =>
        prev.map((item) =>
          item.id === req.id
            ? {
                ...item,
                status: decision,
                admin_note: adminNote.trim() || item.admin_note,
                reviewed_at: result.reviewedAt || new Date().toISOString(),
              }
            : item
        )
      );

      setFeedback({
        type: 'ok',
        text:
          decision === 'approved'
            ? `${req.profiles?.full_name || req.profiles?.email || 'Öğrenci'} ödemesi onaylandı. Erişim yetkisi açıldı.`
            : `${req.profiles?.full_name || req.profiles?.email || 'Öğrenci'} ödemesi reddedildi.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Beklenmeyen bir hata oluştu.',
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Ödeme Talepleri ve Dekont Onay Merkezi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tüm ödemeleri, yüklenen dekont/kanıt dosyalarını ve öğrenci bilgilerini inceleyin. Onayladığınız anda öğrencinin paketi ve erişimi otomatik açılır.
          </p>
        </div>
      </div>

      {/* Özet Kartlar / Durum Filtreleri */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            const count = counts[tab.value];
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[#F1641E] bg-[#F1641E] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#F1641E] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="İsim, e-posta, telefon, TXID veya paket ara..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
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
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="Bildirimi kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Liste */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Clock className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
            {requests.length === 0
              ? 'Henüz gönderilmiş ödeme talebi yok.'
              : 'Seçili filtreye uygun ödeme talebi bulunamadı.'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {requests.length === 0
              ? 'Bir öğrenci kayıt ekranından (/tr/register) ödeme kanıtı gönderdiğinde tüm bilgileri ve dekontu anında burada görünür.'
              : 'Farklı bir durum sekmesi seçin veya arama metnini temizleyin.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const methodTag = detectMethodTag(req.reference_note);
            const planTitle = pickI18n(req.plans?.name_i18n, 'tr', req.plans?.slug || 'Paket');
            const isBusy = busyId === req.id;

            return (
              <div
                key={req.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                  {/* Sol: Öğrenci & Ödeme Detayları */}
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-md px-2.5 py-0.5 font-bold ${statusBadgeClass(req.status)}`}
                      >
                        {statusLabelTr(req.status)}
                      </span>
                      <span className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                        {req.amount} {req.currency}
                      </span>
                      {methodTag && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {methodTag}
                        </span>
                      )}
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {planTitle} → {roleLabelTr(req.plans?.grants_role)}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {new Date(req.created_at).toLocaleString('tr-TR')}
                      </span>
                      {req.profiles?.referred_by && referrersById[req.profiles.referred_by] && (
                        <Link
                          href="/affiliate"
                          className="rounded-md bg-[#FFF1EB] px-2 py-0.5 text-[11px] font-semibold text-[#C94B0F] hover:underline dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]"
                        >
                          Referans: {referrersById[req.profiles.referred_by].full_name || 'Üye'} (
                          {referrersById[req.profiles.referred_by].referral_code})
                        </Link>
                      )}
                    </div>

                    {/* Öğrenci Bilgileri */}
                    <div className="space-y-1">
                      <p className="text-base font-bold text-slate-900 dark:text-white">
                        {req.profiles?.full_name || 'İsimsiz Öğrenci'}
                        {req.profiles?.business_name ? (
                          <span className="ml-2 text-xs font-medium text-slate-500">
                            ({req.profiles.business_name})
                          </span>
                        ) : null}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {req.profiles?.email || '—'}
                        </span>
                        {req.profiles?.phone && (
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {req.profiles.phone}
                          </span>
                        )}
                        {(req.profiles?.city || req.profiles?.country) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {[req.profiles?.city, req.profiles?.country].filter(Boolean).join(', ')}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Referans Notu */}
                    <div className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Ödeme Referansı / TXID:{' '}
                      </span>
                      <span className="break-all font-mono">{req.reference_note || '—'}</span>
                    </div>

                    {/* Kanıt / Dekont */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {req.receipt_path ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setPreviewReq(req)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                          >
                            {isPdfPath(req.receipt_path) ? (
                              <FileText className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                            Dekontu Önizle
                          </button>
                          <a
                            href={receiptUrl(req.receipt_path)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#F1641E] hover:underline dark:text-slate-300"
                          >
                            Yeni Sekmede Aç
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">Dekont dosyası yüklenmemiş</span>
                      )}
                    </div>

                    {/* Yönetici İnceleme Notu (eğer daha önce incelendiyse) */}
                    {req.status !== 'pending' && (req.admin_note || req.reviewed_at) && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {req.reviewed_at
                          ? `İnceleme tarihi: ${new Date(req.reviewed_at).toLocaleString('tr-TR')}`
                          : ''}
                        {req.admin_note ? ` · Not: ${req.admin_note}` : ''}
                      </p>
                    )}
                  </div>

                  {/* Sağ: Onay / Red İşlemleri */}
                  {req.status === 'pending' && (
                    <div className="flex w-full flex-col gap-2.5 lg:w-72 shrink-0">
                      <input
                        type="text"
                        value={notesById[req.id] || ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="İsteğe bağlı yönetici notu..."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDecision(req, 'approved')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isBusy ? 'İşleniyor...' : 'Onayla'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDecision(req, 'rejected')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {isBusy ? 'İşleniyor...' : 'Reddet'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dekont Önizleme Modalı */}
      {previewReq && previewReq.receipt_path && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPreviewReq(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  Ödeme Kanıtı — {previewReq.profiles?.full_name || previewReq.profiles?.email}
                </h3>
                <p className="truncate font-mono text-[11px] text-slate-500">
                  {previewReq.amount} {previewReq.currency} · {previewReq.reference_note || '—'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={receiptUrl(previewReq.receipt_path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                >
                  Yeni Sekme
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewReq(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                  aria-label="Kapat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-slate-100 p-4 dark:bg-slate-950">
              {isPdfPath(previewReq.receipt_path) ? (
                <iframe
                  src={receiptUrl(previewReq.receipt_path)}
                  title="Ödeme Kanıtı PDF"
                  className="h-[72vh] w-full rounded-xl border border-slate-200 bg-white dark:border-slate-800"
                />
              ) : (
                <img
                  src={receiptUrl(previewReq.receipt_path)}
                  alt="Ödeme Kanıtı Dekontu"
                  className="mx-auto max-h-[75vh] w-auto rounded-xl border border-slate-200 object-contain shadow-sm dark:border-slate-800"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
