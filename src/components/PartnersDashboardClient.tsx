'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink, Gift, Settings, Users, Wallet } from 'lucide-react';
import type { AffiliateLink } from '@/lib/types';
import { pickI18n } from '@/lib/types';
import { getNextAffiliatePayoutWindow } from '@/lib/affiliate/payout-window';
import { getSubdomainUrl } from '@/lib/config/domains';
import { AnimatedCounter } from '@/components/AnimatedCounter';

export interface PartnerInvitedRow {
  id: string;
  displayName: string;
  joinedAt: string;
  paymentState: 'approved' | 'pending' | 'unpaid';
  commissionAmount: number | null;
  currency: string;
  commissionStatus: 'pending' | 'approved' | 'paid' | 'cancelled' | 'none';
}

interface PartnersDashboardClientProps {
  locale: string;
  refUrl: string;
  referralCode: string;
  payoutConfigured: boolean;
  payoutMethodLabel: string;
  accountPayoutUrl: string;
  commissionRatePercent: number;
  invited: PartnerInvitedRow[];
  totalsByCurrency: Record<string, { pending: number; approved: number; paid: number }>;
  links: AffiliateLink[];
}

export function PartnersDashboardClient({
  locale,
  refUrl,
  referralCode,
  payoutConfigured,
  payoutMethodLabel,
  accountPayoutUrl,
  commissionRatePercent,
  invited,
  totalsByCurrency,
  links,
}: PartnersDashboardClientProps) {
  const [copied, setCopied] = useState(false);

  const c =
    locale === 'tr'
      ? {
          title: 'Ortaklık & Referans Paneli',
          subtitle: 'Kişisel referans bağlantınızı paylaşın, davet ettiğiniz öğrencileri ve hakediş ödemelerinizi takip edin.',
          linkLabel: 'Kişisel Referans Bağlantınız',
          codeLabel: 'Referans Kodu',
          rateLabel: 'Komisyon Oranı',
          copy: 'Kopyala',
          copied: 'Kopyalandı',
          payoutBtn: payoutConfigured ? 'Ödeme Bilgilerini Düzenle' : 'Ödeme Adresi Ekle',
          payoutWarning: 'Ay sonu hakediş ödemenizi alabilmek için Hesap → Profil bölümünden ödeme yöntemi ve adresinizi ekleyin.',
          payoutReady: 'Kayıtlı ödeme yöntemi:',
          kpiInvited: 'Davet Edilen Öğrenci',
          kpiApproved: 'Onaylı Kayıt',
          kpiPending: 'Bekleyen Hakediş',
          kpiPaid: 'Ödenen Hakediş',
          tableTitle: 'Davet Ettiğiniz Öğrenciler',
          colStudent: 'Öğrenci',
          colDate: 'Kayıt Tarihi',
          colPayment: 'Üyelik Durumu',
          colCommission: 'Hakediş',
          colPayout: 'Ödeme Durumu',
          emptyInvited: 'Henüz referans kodunuzla kayıt olan öğrenci yok. Bağlantınızı paylaşarak ilk kazancınızı oluşturabilirsiniz.',
          linksTitle: 'Önerilen Ekosistem Partnerleri',
          emptyLinks: 'Henüz partner bağlantısı eklenmemiş.',
          payStatus: { approved: 'Onaylı', pending: 'İnceleniyor', unpaid: 'Ödeme Bekliyor' },
          commStatus: { pending: 'Beklemede', approved: 'Onaylandı', paid: 'Ödendi', cancelled: 'İptal', none: '—' },
        }
      : locale === 'id'
        ? {
            title: 'Dasbor Afiliasi & Referral',
            subtitle: 'Bagikan tautan referral Anda dan pantau siswa yang bergabung serta komisi pembayaran Anda.',
            linkLabel: 'Tautan Referral Pribadi',
            codeLabel: 'Kode Referral',
            rateLabel: 'Tarif Komisi',
            copy: 'Salin',
            copied: 'Tersalin',
            payoutBtn: payoutConfigured ? 'Ubah Info Pembayaran' : 'Tambah Alamat Payout',
            payoutWarning: 'Tambahkan metode dan alamat payout di menu Akun → Profil agar komisi bulanan dapat dikirim.',
            payoutReady: 'Metode payout aktif:',
            kpiInvited: 'Siswa Diundang',
            kpiApproved: 'Konversi Disetujui',
            kpiPending: 'Komisi Tertunda',
            kpiPaid: 'Komisi Dibayar',
            tableTitle: 'Daftar Siswa Undangan Anda',
            colStudent: 'Siswa',
            colDate: 'Tanggal Gabung',
            colPayment: 'Status Keanggotaan',
            colCommission: 'Komisi',
            colPayout: 'Status Payout',
            emptyInvited: 'Belum ada siswa yang mendaftar dengan kode Anda.',
            linksTitle: 'Partner Ekosistem Pilihan',
            emptyLinks: 'Belum ada tautan partner yang dikonfigurasi.',
            payStatus: { approved: 'Aktif', pending: 'Menunggu', unpaid: 'Belum Bayar' },
            commStatus: { pending: 'Menunggu', approved: 'Disetujui', paid: 'Dibayar', cancelled: 'Dibatalkan', none: '—' },
          }
        : {
            title: 'Affiliate & Referral Dashboard',
            subtitle: 'Share your personal referral link and track your invited students, commissions, and payouts.',
            linkLabel: 'Your Personal Referral Link',
            codeLabel: 'Referral Code',
            rateLabel: 'Commission Rate',
            copy: 'Copy Link',
            copied: 'Copied',
            payoutBtn: payoutConfigured ? 'Edit Payout Settings' : 'Add Payout Method',
            payoutWarning: 'Please add your payout method and address in Account → Profile so monthly commissions can be sent to you.',
            payoutReady: 'Active payout method:',
            kpiInvited: 'Invited Students',
            kpiApproved: 'Approved Conversions',
            kpiPending: 'Pending / Approved',
            kpiPaid: 'Total Paid',
            tableTitle: 'Invited Students',
            colStudent: 'Student',
            colDate: 'Joined Date',
            colPayment: 'Membership',
            colCommission: 'Commission',
            colPayout: 'Payout Status',
            emptyInvited: 'No students have signed up with your referral link yet.',
            linksTitle: 'Curated Ecosystem Partners',
            emptyLinks: 'No partner links configured yet.',
            payStatus: { approved: 'Approved', pending: 'Pending', unpaid: 'Unpaid' },
            commStatus: { pending: 'Pending', approved: 'Approved', paid: 'Paid', cancelled: 'Cancelled', none: '—' },
          };

  const approvedCount = invited.filter((r) => r.paymentState === 'approved').length;
  const currencyKeys = Object.keys(totalsByCurrency);

  function renderAnimatedGroup(field: 'pending' | 'approved' | 'paid') {
    if (currencyKeys.length === 0) {
      return <AnimatedCounter value={0} prefix="$" decimals={2} />;
    }
    return (
      <>
        {currencyKeys.map((cur, idx) => {
          const val =
            field === 'pending'
              ? totalsByCurrency[cur].pending + totalsByCurrency[cur].approved
              : totalsByCurrency[cur][field];
          return (
            <span key={cur}>
              {idx > 0 ? ' · ' : ''}
              <AnimatedCounter
                value={val}
                decimals={2}
                format={(v) => v.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                suffix={` ${cur}`}
              />
            </span>
          );
        })}
      </>
    );
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(refUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  const commBadgeClass: Record<PartnerInvitedRow['commissionStatus'], string> = {
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    approved: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
    paid: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
    cancelled: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
    none: 'text-slate-400',
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {c.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{c.subtitle}</p>
        </div>
        <a
          href={accountPayoutUrl}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          <Settings className="h-3.5 w-3.5" />
          {c.payoutBtn}
        </a>
      </div>

      {/* Payout Status Notice */}
      {!payoutConfigured ? (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-xs text-amber-900 sm:flex-row sm:items-center dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <Wallet className="h-4 w-4 shrink-0" />
            <span>{c.payoutWarning}</span>
          </div>
          <a
            href={accountPayoutUrl}
            className="font-bold underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            {c.payoutBtn} →
          </a>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <Wallet className="h-4 w-4 shrink-0" />
          <span>
            {c.payoutReady} <strong>{payoutMethodLabel}</strong>
          </span>
        </div>
      )}

      {/* 30-Day Same-Day-Next-Month Payout Schedule Notice */}
      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900 sm:flex-row sm:items-center dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
        <span>
          {locale === 'tr'
            ? 'Ödeme Takvimi: Onaylı her ödemenin komisyonu 30 gün sonra, gelecek ayın aynı gününde hesabınıza ödenmeye hazır olur (min. $50 USD eşdeğeri).'
            : locale === 'id'
              ? 'Jadwal Pembayaran: Komisi dari setiap pembayaran terverifikasi matang 30 hari kemudian pada tanggal yang sama bulan berikutnya (min. $50 USD).'
              : 'Payout Schedule: Commissions mature 30 days after payment approval—payable on the exact same calendar day next month ($50 USD min threshold).'}
        </span>
        <a
          href={getSubdomainUrl('root', `${locale === 'en' ? '' : `/${locale}`}/legal/affiliate`)}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold underline underline-offset-4 whitespace-nowrap shrink-0"
        >
          {locale === 'tr' ? 'Affiliate Kuralları →' : locale === 'id' ? 'Aturan Afiliasi →' : 'Affiliate Rules →'}
        </a>
      </div>

      {/* Referral Link Card */}
      <div className="rounded-2xl border border-[#F1641E]/30 bg-white p-6 shadow-sm dark:border-[#F1641E]/25 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#F1641E]">
              {c.linkLabel}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
                {refUrl}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? c.copied : c.copy}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-slate-100 px-4 py-2.5 text-center dark:bg-slate-800">
              <p className="text-[10px] font-bold uppercase text-slate-500">{c.codeLabel}</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-white">
                {referralCode}
              </p>
            </div>
            <div className="rounded-xl bg-[#FFF1EB] px-4 py-2.5 text-center dark:bg-[#F1641E]/15">
              <p className="text-[10px] font-bold uppercase text-[#C94B0F] dark:text-orange-300">
                {c.rateLabel}
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-[#F1641E]">
                %{commissionRatePercent}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{c.kpiInvited}</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            <AnimatedCounter value={invited.length} />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{c.kpiApproved}</span>
            <Gift className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
            <AnimatedCounter value={approvedCount} />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">{c.kpiPending}</p>
          <p className="mt-2 font-mono text-lg font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
            {renderAnimatedGroup('pending')}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">{c.kpiPaid}</p>
          <p className="mt-2 font-mono text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
            {renderAnimatedGroup('paid')}
          </p>
        </div>
      </div>

      {/* Invited Students Table */}
      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{c.tableTitle}</h2>
        </div>
        {invited.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">{c.emptyInvited}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="px-6 py-3 font-medium">{c.colStudent}</th>
                  <th className="px-4 py-3 font-medium">{c.colDate}</th>
                  <th className="px-4 py-3 font-medium">{c.colPayment}</th>
                  <th className="px-4 py-3 font-medium">{c.colCommission}</th>
                  <th className="px-6 py-3 text-right font-medium">{c.colPayout}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {invited.map((row) => (
                  <tr key={row.id}>
                    <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {row.displayName}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-500">
                      {new Date(row.joinedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          row.paymentState === 'approved'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : row.paymentState === 'pending'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {c.payStatus[row.paymentState]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {row.commissionAmount !== null
                        ? `${Number(row.commissionAmount).toLocaleString()} ${row.currency}`
                        : '—'}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${commBadgeClass[row.commissionStatus]}`}
                      >
                        {c.commStatus[row.commissionStatus]}
                      </span>
                      {row.paymentState === 'approved' &&
                        row.commissionStatus !== 'paid' &&
                        row.commissionStatus !== 'cancelled' &&
                        (() => {
                          const win = getNextAffiliatePayoutWindow(row.joinedAt);
                          const label =
                            locale === 'tr'
                              ? win.isEligibleNow
                                ? `Uygun: ${win.windowLabelTr}`
                                : `${win.daysRemaining}g kaldı · ${win.windowLabelTr}`
                              : locale === 'id'
                                ? win.isEligibleNow
                                  ? `Siap: ${win.windowLabelId}`
                                  : `${win.daysRemaining}h lagi · ${win.windowLabelId}`
                                : win.isEligibleNow
                                  ? `Eligible: ${win.windowLabelEn}`
                                  : `${win.daysRemaining}d hold · ${win.windowLabelEn}`;
                          return (
                            <p className="mt-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                              {label}
                            </p>
                          );
                        })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Curated Partner Links */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{c.linksTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {links.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 sm:col-span-2 dark:border-slate-700">
              {c.emptyLinks}
            </div>
          ) : (
            links.map((item) => (
              <a
                key={item.id}
                href={item.target_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#F1641E] dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {item.category}
                  </span>
                  <h3 className="mt-2 font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {pickI18n(item.description_i18n, locale)}
                  </p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
              </a>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
