'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Upload, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { pickI18n, pickI18nList, type Plan } from '@/lib/types';
import { Link } from '@/i18n/navigation';

interface PricingClientProps {
  plans: Plan[];
  locale: string;
  isLoggedIn: boolean;
  userId: string | null;
  instructions: string;
  channelsText: string;
}

export function PricingClient({
  plans,
  locale,
  isLoggedIn,
  userId,
  instructions,
  channelsText,
}: PricingClientProps) {
  const t = useTranslations('pricing');
  const tNav = useTranslations('nav');
  const [selectedId, setSelectedId] = useState<string>(plans[0]?.id || '');
  const [currency, setCurrency] = useState<'USD' | 'TRY' | 'IDR'>(
    locale === 'tr' ? 'TRY' : locale === 'id' ? 'IDR' : 'USD'
  );
  const [referenceNote, setReferenceNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedPlan = plans.find((p) => p.id === selectedId) || null;

  function formatPrice(plan: Plan) {
    if (currency === 'TRY') return `₺${Number(plan.price_try).toLocaleString('tr-TR')}`;
    if (currency === 'IDR') return `Rp ${Number(plan.price_idr).toLocaleString('id-ID')}`;
    return `$${Number(plan.price_usd).toLocaleString('en-US')}`;
  }

  function getAmount(plan: Plan) {
    if (currency === 'TRY') return plan.price_try;
    if (currency === 'IDR') return plan.price_idr;
    return plan.price_usd;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlan || !userId) return;
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      let receiptPath: string | null = null;
      if (file) {
        const supabase = createClient();
        const ext = file.name.split('.').pop() || 'png';
        const path = `${userId}/${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from('payment-receipts')
          .upload(path, file, { upsert: false });
        if (uploadErr) throw uploadErr;
        receiptPath = path;
      }

      const res = await fetch('/api/payments/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan_id: selectedPlan.id,
          currency,
          amount: getAmount(selectedPlan),
          reference_note: referenceNote.trim(),
          receipt_path: receiptPath,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit payment notification');

      setSuccess(true);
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
      {/* Currency Switch */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-xl border border-neutral-200 bg-white p-1 text-xs font-mono shadow-sm dark:border-white/10 dark:bg-[#151518]">
          {(['USD', 'TRY', 'IDR'] as const).map((cur) => (
            <button
              key={cur}
              type="button"
              onClick={() => setCurrency(cur)}
              className={`rounded-lg px-5 py-2 font-semibold transition-all ${
                currency === cur
                  ? 'bg-[#212121] text-white shadow-sm dark:bg-[#F1641E]'
                  : 'text-neutral-600 hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      {/* Plans Grid */}
      <div className={`grid gap-6 ${plans.length === 1 ? 'mx-auto max-w-lg' : plans.length === 2 ? 'mx-auto max-w-4xl md:grid-cols-2' : 'md:grid-cols-3'}`}>
        {plans.map((plan) => {
          const isSelected = plan.id === selectedId;
          const features = pickI18nList(plan.features_i18n, locale);
          const normalPrice =
            currency === 'USD'
              ? plan.normal_price_usd
              : currency === 'IDR'
                ? plan.normal_price_idr
                : null;
          const normalFormatted =
            normalPrice && Number(normalPrice) > Number(getAmount(plan))
              ? currency === 'IDR'
                ? `Rp ${Number(normalPrice).toLocaleString('id-ID')}`
                : `$${Number(normalPrice).toLocaleString('en-US')}`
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

      {/* Payment Instructions + Confirmation Form */}
      {selectedPlan && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-10 dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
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
          {channelsText && (
            <div className="mt-5 whitespace-pre-line rounded-xl border border-neutral-200 bg-[#F5F5F5] p-4 font-mono text-xs leading-relaxed text-[#212121] dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-200">
              {channelsText}
            </div>
          )}

          {!isLoggedIn ? (
            <div className="mt-8 rounded-xl border border-[#F1641E]/25 bg-[#FFF1EB] p-6 text-center text-sm text-[#212121] dark:border-[#F1641E]/35 dark:bg-[#F1641E]/10 dark:text-white">
              <p className="mb-4 font-medium">{t('loginRequired')}</p>
              <Link
                href="/login"
                className="inline-block rounded-xl bg-[#F1641E] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314]"
              >
                {tNav('login')}
              </Link>
            </div>
          ) : (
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
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-xs text-neutral-700 transition hover:border-[#F1641E] dark:border-white/20 dark:bg-[#0E0E10] dark:text-neutral-300">
                  <Upload className="h-4 w-4 text-[#F1641E]" />
                  <span>{file ? file.name : 'PNG / JPG / PDF'}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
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
          )}
        </div>
      )}
    </div>
  );
}
