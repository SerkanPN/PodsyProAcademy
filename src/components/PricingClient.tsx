'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Check, FileText, Lock, Upload, Send } from 'lucide-react';
import { pickI18n, pickI18nList, type Plan, type StructuredPaymentChannels } from '@/lib/types';
import { Link } from '@/i18n/navigation';
import { getSubdomainUrl } from '@/lib/config/domains';
import {
  formatMoneyFromUsd,
  mapToCheckoutCurrency,
  type GeoPricing,
} from '@/lib/geo';
import {
  PaymentChannelSelector,
  type PaymentMethodKey,
} from '@/components/PaymentChannelSelector';
import { PaymentPendingModal } from '@/components/PaymentPendingModal';

interface PricingClientProps {
  plans: Plan[];
  locale: string;
  geoPricing: GeoPricing;
  isLoggedIn: boolean;
  userId: string | null;
  instructions: string;
  paymentChannels: StructuredPaymentChannels | null;
}

export function PricingClient({
  plans,
  locale,
  geoPricing,
  isLoggedIn,
  userId,
  instructions,
  paymentChannels,
}: PricingClientProps) {
  const t = useTranslations('pricing');
  const tNav = useTranslations('nav');
  const [selectedId, setSelectedId] = useState<string>(plans[0]?.id || '');
  const checkoutCurrency = mapToCheckoutCurrency(geoPricing.currency);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>('usdt');
  const [referenceNote, setReferenceNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [submittedMeta, setSubmittedMeta] = useState<{
    email: string;
    planName: string;
    paymentMethod: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedPlan = plans.find((p) => p.id === selectedId) || null;

  function formatPrice(plan: Plan) {
    return formatMoneyFromUsd(
      Number(plan.price_usd),
      geoPricing.currency,
      geoPricing.rate,
      locale
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlan || !userId) return;
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const formData = new FormData();
      formData.append('plan_id', selectedPlan.id);
      formData.append('currency', checkoutCurrency);
      formData.append('payment_method', paymentMethod);
      formData.append('reference_note', referenceNote.trim());
      if (file) {
        formData.append('receipt', file);
      }

      const res = await fetch('/api/payments/notify', {
        method: 'POST',
        body: formData,
      });

      const rawText = await res.text();
      let data: {
        error?: string;
        email?: string;
        planName?: string;
        paymentMethod?: string;
      } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (res.status === 413) {
        throw new Error(
          locale === 'tr'
            ? 'Dosya çok büyük (maks. 4 MB). Lütfen daha küçük bir ekran görüntüsü veya PDF yükleyin.'
            : 'File is too large (max 4 MB). Please upload a smaller screenshot or PDF.'
        );
      }
      if (!res.ok) throw new Error(data.error || `Failed to submit payment notification (HTTP ${res.status})`);

      setSubmittedMeta({
        email: data.email || '',
        planName: data.planName || pickI18n(selectedPlan.name_i18n, locale, selectedPlan.slug),
        paymentMethod: data.paymentMethod || paymentMethod.toUpperCase(),
      });
      setSuccess(true);
      setModalOpen(true);
      setReferenceNote('');
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  }

  if (plans.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-600 shadow-sm dark:border-white/10 dark:bg-[#151518] dark:text-neutral-400 dark:shadow-none">
        {t('noPlans')}
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Plans Grid */}
      <div className={`grid gap-6 ${plans.length === 1 ? 'mx-auto max-w-lg' : plans.length === 2 ? 'mx-auto max-w-4xl md:grid-cols-2' : 'md:grid-cols-3'}`}>
        {plans.map((plan) => {
          const isSelected = plan.id === selectedId;
          const features = pickI18nList(plan.features_i18n, locale);
          const normalUsd = plan.normal_price_usd ? Number(plan.normal_price_usd) : null;
          const normalFormatted =
            normalUsd && normalUsd > Number(plan.price_usd)
              ? formatMoneyFromUsd(normalUsd, geoPricing.currency, geoPricing.rate, locale)
              : null;

          const badgeLabel =
            plan.grants_role === 'level_1'
              ? 'Student'
              : plan.grants_role === 'level_2'
                ? 'Master'
                : plan.grants_role === 'level_3'
                  ? 'PhD'
                  : plan.grants_role.replace('_', ' ');

          return (
            <div
              key={plan.id}
              onClick={() => setSelectedId(plan.id)}
              className={`flex cursor-pointer flex-col rounded-2xl border p-8 transition-all ${
                isSelected
                  ? 'border-[#F1641E] bg-[#212121] text-white shadow-[0_24px_60px_-20px_rgba(241,100,30,0.3)] dark:bg-[#19191E]'
                  : 'border-neutral-200 bg-white text-[#212121] shadow-sm hover:border-neutral-300 dark:border-white/10 dark:bg-[#151518] dark:text-white dark:shadow-none dark:hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase ${
                    isSelected
                      ? 'bg-[#F1641E] text-white'
                      : 'bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FFA273]'
                  }`}
                >
                  {badgeLabel}
                </span>
                <span
                  className={`text-xs ${
                    isSelected ? 'text-neutral-400' : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {plan.seat_limit ? `${plan.seat_limit} seats · ` : ''}
                  {plan.billing_type === 'one_time'
                    ? t('oneTime')
                    : plan.billing_type === 'monthly'
                      ? t('monthly')
                      : t('yearly')}
                </span>
              </div>

              <h3 className="mt-5 font-display text-2xl font-bold tracking-tight">
                {pickI18n(plan.name_i18n, locale, plan.slug)}
              </h3>
              <p
                className={`mt-2 text-xs leading-relaxed ${
                  isSelected ? 'text-neutral-300' : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {pickI18n(plan.description_i18n, locale)}
              </p>

              <div
                className={`mt-6 border-t pt-5 ${
                  isSelected
                    ? 'border-neutral-800'
                    : 'border-neutral-200 dark:border-white/10'
                }`}
              >
                {normalFormatted && (
                  <p className="font-mono text-xs text-neutral-400 line-through tabular-nums">
                    {normalFormatted}
                  </p>
                )}
                <p
                  className={`font-display text-3xl font-extrabold tabular-nums tracking-tight ${
                    isSelected ? 'text-white' : 'text-[#212121] dark:text-white'
                  }`}
                >
                  {formatPrice(plan)}
                </p>
              </div>

              <ul
                className={`mt-6 flex-1 space-y-2.5 text-xs ${
                  isSelected ? 'text-neutral-200' : 'text-neutral-700 dark:text-neutral-300'
                }`}
              >
                {features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setSelectedId(plan.id)}
                className={`mt-8 w-full rounded-xl py-3 text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-[#F1641E] text-white hover:bg-[#D95314]'
                    : 'bg-[#F5F5F5] text-[#212121] hover:bg-[#212121] hover:text-white dark:bg-white/10 dark:text-white dark:hover:bg-[#F1641E]'
                }`}
              >
                {t('selectPlan')}
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment Instructions + Confirmation Form (Authenticated Members Only) OR Application Gate */}
      {selectedPlan && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-10 dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
          {!isLoggedIn || !paymentChannels ? (
            <div className="rounded-2xl border border-[#F1641E]/25 bg-[#FFF8F4] p-6 text-center text-sm text-[#212121] sm:p-8 dark:border-[#F1641E]/35 dark:bg-[#F1641E]/10 dark:text-white">
              <div className="mx-auto inline-flex items-center gap-1.5 rounded-lg border border-[#F1641E]/30 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C94B0F] dark:bg-black/30 dark:text-[#FF9E6D]">
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {locale === 'tr'
                    ? 'Ön Eleme ile Kayıt'
                    : locale === 'id'
                      ? 'Pendaftaran Melalui Seleksi'
                      : 'Selection-Only Admission'}
                </span>
              </div>
              <h2 className="mt-4 font-display text-xl font-bold tracking-tight text-[#212121] dark:text-white">
                {pickI18n(selectedPlan.name_i18n, locale, selectedPlan.slug)}{' '}
                <span className="font-mono text-[#F1641E] tabular-nums">
                  ({formatPrice(selectedPlan)})
                </span>
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-xs leading-relaxed text-neutral-600 sm:text-sm dark:text-neutral-300">
                {locale === 'tr'
                  ? 'Doğrudan ödeme kapalıdır. Önce join.podsy.pro üzerinden aday başvurusunu tamamlayın; başvurunuz onaylandığında size özel ödeme bağlantısı e-posta adresinize gönderilir.'
                  : locale === 'id'
                    ? 'Pembayaran langsung ditutup. Silakan isi formulir seleksi di join.podsy.pro terlebih dahulu; kandidat yang lolos seleksi akan menerima tautan pembayaran pribadi melalui email.'
                    : 'Direct checkout is closed. Submit your application at join.podsy.pro first; approved candidates receive a personal payment link by email.'}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={getSubdomainUrl('join')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-6 py-3 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(241,100,30,0.5)] transition hover:bg-[#D95314]"
                >
                  <span>
                    {locale === 'tr'
                      ? 'Başvuru Formuna Git (join.podsy.pro)'
                      : locale === 'id'
                        ? 'Daftar Seleksi (join.podsy.pro)'
                        : 'Apply at join.podsy.pro'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
                <Link
                  href="/login"
                  className="inline-block rounded-xl border border-neutral-300 px-6 py-3 text-xs font-semibold text-[#212121] transition hover:border-[#212121] dark:border-white/20 dark:text-white dark:hover:border-white/40"
                >
                  {tNav('login')}
                </Link>
              </div>
            </div>
          ) : (
            <>
              <h2 className="font-display text-xl font-bold tracking-tight text-[#212121] dark:text-white">
                {t('instructionsTitle')} —{' '}
                {pickI18n(selectedPlan.name_i18n, locale, selectedPlan.slug)}{' '}
                <span className="font-mono text-[#F1641E] tabular-nums">
                  ({formatPrice(selectedPlan)})
                </span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                {instructions}
              </p>
              <div className="mt-5">
                <PaymentChannelSelector
                  channels={paymentChannels}
                  selectedMethod={paymentMethod}
                  onSelectMethod={setPaymentMethod}
                  locale={locale}
                />
              </div>
              <form onSubmit={handleSubmit} className="mt-8 space-y-5 border-t border-neutral-200 pt-6 dark:border-white/10">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                  {t('referenceLabel')}
                </label>
                <textarea
                  required
                  rows={3}
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                  placeholder={t('referencePlaceholder')}
                  className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white dark:border-white/15 dark:bg-[#0E0E10] dark:text-white dark:focus:bg-[#121215]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                  {t('receiptLabel')}
                </label>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-neutral-300 bg-[#F5F5F5] px-4 py-4 text-xs text-neutral-700 transition hover:border-[#F1641E] dark:border-white/20 dark:bg-[#0E0E10] dark:text-neutral-300">
                  {file ? (
                    <FileText className="h-5 w-5 shrink-0 text-emerald-500" />
                  ) : (
                    <Upload className="h-5 w-5 shrink-0 text-[#F1641E]" />
                  )}
                  <span className="truncate font-medium">
                    {file ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)` : 'PNG / JPG / WEBP / PDF (max 4 MB)'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const selected = e.target.files?.[0] || null;
                      if (selected && selected.size > 4 * 1024 * 1024) {
                        setError(
                          locale === 'tr'
                            ? 'Dosya boyutu en fazla 4 MB olabilir.'
                            : 'Proof file must be 4 MB or smaller.'
                        );
                        setFile(null);
                        e.target.value = '';
                        return;
                      }
                      setError(null);
                      setFile(selected);
                    }}
                  />
                </label>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                  {error}
                </div>
              )}
              {success && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                  {t('success')}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(241,100,30,0.45)] transition hover:bg-[#D95314] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? '...' : t('submitNotice')}
              </button>
            </form>
            </>
          )}
        </div>
      )}

      <PaymentPendingModal
        open={modalOpen}
        locale={locale}
        email={submittedMeta?.email}
        planName={submittedMeta?.planName}
        paymentMethod={submittedMeta?.paymentMethod}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
