'use client';

import { useMemo, useState } from 'react';
import { Award, CheckCircle2, ExternalLink, Search, ShieldAlert } from 'lucide-react';
import { issueCertificateAction, revokeCertificateAction } from '@/app/admin/actions';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import type { CertificateRecord } from '@/lib/types';

export interface StudentProgressRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
  account_status: string;
  completedLessons: number;
  certificate: CertificateRecord | null;
}

export function AdminProgressClient({
  initialRows,
  totalPublishedLessons,
  certificatesReady,
  verifyBaseUrl,
}: {
  initialRows: StudentProgressRow[];
  totalPublishedLessons: number;
  certificatesReady: boolean;
  verifyBaseUrl: string;
}) {
  const [rows, setRows] = useState<StudentProgressRow[]>(initialRows);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'ready' | 'certified' | 'revoked'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !r.full_name.toLowerCase().includes(q) && !r.email.toLowerCase().includes(q)) {
        return false;
      }
      if (filter === 'ready') {
        return totalPublishedLessons > 0 && r.completedLessons >= totalPublishedLessons && !r.certificate;
      }
      if (filter === 'certified') return r.certificate?.status === 'valid';
      if (filter === 'revoked') return r.certificate?.status === 'revoked';
      return true;
    });
  }, [rows, search, filter, totalPublishedLessons]);

  const certifiedCount = rows.filter((r) => r.certificate?.status === 'valid').length;
  const readyCount = rows.filter(
    (r) => totalPublishedLessons > 0 && r.completedLessons >= totalPublishedLessons && !r.certificate
  ).length;

  async function handleIssue(row: StudentProgressRow) {
    setBusyId(row.id);
    setFeedback(null);
    const res = await issueCertificateAction({
      userId: row.id,
      recipientName: row.full_name || row.email,
    });
    setBusyId(null);

    if (!res.ok || !res.certificateCode) {
      setFeedback({ type: 'err', text: res.error || 'Sertifika oluşturulamadı.' });
      return;
    }

    const updatedCert: CertificateRecord = row.certificate
      ? { ...row.certificate, status: 'valid', certificate_code: res.certificateCode }
      : {
          id: `temp-${Date.now()}`,
          user_id: row.id,
          certificate_code: res.certificateCode,
          recipient_name: row.full_name || row.email,
          program_title: 'Podsy Pro 365-Day Digital Store Program',
          status: 'valid',
          issued_by: null,
          issued_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        };

    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, certificate: updatedCert } : r)));
    setFeedback({
      type: 'ok',
      text: `${row.full_name || row.email} için sertifika verildi: ${res.certificateCode}`,
    });
  }

  async function handleToggleStatus(row: StudentProgressRow, nextStatus: 'valid' | 'revoked') {
    if (!row.certificate) return;
    setBusyId(row.id);
    setFeedback(null);
    const res = await revokeCertificateAction({
      certificateId: row.certificate.id,
      status: nextStatus,
    });
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Durum güncellenemedi.' });
      return;
    }
    setRows((prev) =>
      prev.map((r) =>
        r.id === row.id && r.certificate
          ? { ...r, certificate: { ...r.certificate, status: nextStatus } }
          : r
      )
    );
    setFeedback({
      type: 'ok',
      text:
        nextStatus === 'revoked'
          ? 'Sertifika iptal edildi.'
          : 'Sertifika yeniden aktifleştirildi.',
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Öğrenci İlerlemesi & Sertifika Yönetimi
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Öğrencilerin ders tamamlama yüzdelerini inceleyin, katılım sertifikası verin veya iptal edin.
        </p>
      </div>

      {!certificatesReady && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <strong>Kurulum gerekli:</strong> Sertifika tablosu henüz oluşturulmamış. Supabase SQL
          Editor üzerinden{' '}
          <code className="font-mono font-semibold">
            supabase/migrations/0012_certificates_and_announcements.sql
          </code>{' '}
          dosyasını çalıştırın.
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Toplam Öğrenci</p>
          <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            <AnimatedCounter value={rows.length} locale="tr-TR" />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Yayındaki Ders</p>
          <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-indigo-600 dark:text-indigo-400">
            <AnimatedCounter value={totalPublishedLessons} locale="tr-TR" />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Sertifikaya Hazır</p>
          <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
            <AnimatedCounter value={readyCount} locale="tr-TR" />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Geçerli Sertifika</p>
          <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
            <AnimatedCounter value={certifiedCount} locale="tr-TR" />
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="İsim veya e-posta ara..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: 'Tümü' },
            { key: 'ready', label: 'Hazır' },
            { key: 'certified', label: 'Sertifikalı' },
            { key: 'revoked', label: 'İptal Edilen' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key as typeof filter)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab.key
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
              <th className="px-5 py-3 font-medium">Öğrenci</th>
              <th className="px-4 py-3 font-medium">Rol</th>
              <th className="px-4 py-3 font-medium">İlerleme</th>
              <th className="px-4 py-3 font-medium">Sertifika</th>
              <th className="px-5 py-3 text-right font-medium">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {filtered.map((row) => {
              const pct =
                totalPublishedLessons > 0
                  ? Math.min(100, Math.round((row.completedLessons / totalPublishedLessons) * 100))
                  : 0;
              const verifyUrl = row.certificate
                ? `${verifyBaseUrl.replace(/\/$/, '')}/verify/${row.certificate.certificate_code}`
                : '';

              return (
                <tr key={row.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {row.full_name || '—'}
                    </p>
                    <p className="text-[11px] text-slate-500">{row.email}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {row.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 min-w-[160px]">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span>
                        {row.completedLessons}/{totalPublishedLessons}
                      </span>
                      <span className="font-bold text-[#F1641E]">%{pct}</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div className="h-full rounded-full bg-[#F1641E]" style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    {!row.certificate ? (
                      <span className="text-slate-400">Verilmedi</span>
                    ) : row.certificate.status === 'valid' ? (
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Geçerli
                        </span>
                        <a
                          href={verifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 font-mono text-[11px] text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {row.certificate.certificate_code}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-500/15 dark:text-rose-300">
                        <ShieldAlert className="h-3 w-3" />
                        İptal ({row.certificate.certificate_code})
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    {!row.certificate ? (
                      <button
                        type="button"
                        disabled={busyId === row.id || !certificatesReady}
                        onClick={() => handleIssue(row)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1641E] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#D95314] disabled:opacity-40"
                      >
                        <Award className="h-3.5 w-3.5" />
                        {busyId === row.id ? '...' : 'Sertifika Ver'}
                      </button>
                    ) : row.certificate.status === 'valid' ? (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => handleToggleStatus(row, 'revoked')}
                        className="rounded-lg border border-rose-300 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-40 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"
                      >
                        İptal Et
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => handleToggleStatus(row, 'valid')}
                        className="rounded-lg border border-emerald-300 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40 dark:border-emerald-500/30 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                      >
                        Yeniden Aktifleştir
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                  Kriterlere uygun öğrenci bulunamadı.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
