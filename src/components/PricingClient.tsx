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
      <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700">
        {t('noPlans')}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Currency Switch */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {(['USD', 'TRY', 'IDR'] as const).map((cur) => (
            <button
              key={cur}
              onClick={() => setCurrency(cur)}
              className={`rounded-lg px-4 py-1.5 transition ${
                currency === cur
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      {/* Plans Grid */}
      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isSelected = plan.id === selectedId;
          const features = pickI18nList(plan.features_i18n, locale);
          return (
            <div
              key={plan.id}
              onClick={() => setSelectedId(plan.id)}
              className={`cursor-pointer rounded-2xl border p-6 transition ${
                isSelected
                  ? 'border-indigo-600 bg-white shadow-md ring-2 ring-indigo-600/20 dark:bg-slate-900'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold uppercase text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {plan.grants_role}
                </span>
                <span className="text-xs text-slate-400">
                  {plan.billing_type === 'one_time'
                    ? t('oneTime')
                    : plan.billing_type === 'monthly'
                      ? t('monthly')
                      : t('yearly')}
                </span>
              </div>

              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                {pickI18n(plan.name_i18n, locale, plan.slug)}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {pickI18n(plan.description_i18n, locale)}
              </p>

              <p className="mt-5 text-3xl font-extrabold text-slate-900 dark:text-white">
                {formatPrice(plan)}
              </p>

              <ul className="mt-5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setSelectedId(plan.id)}
                className={`mt-6 w-full rounded-lg py-2 text-xs font-semibold transition ${
                  isSelected
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {t('selectPlan')}
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment Instructions + Manual Confirmation Form */}
      {selectedPlan && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t('instructionsTitle')} — {pickI18n(selectedPlan.name_i18n, locale, selectedPlan.slug)} ({formatPrice(selectedPlan)})
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {instructions}
          </p>
          {channelsText && (
            <div className="mt-4 whitespace-pre-line rounded-xl bg-slate-50 p-4 font-mono text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
              {channelsText}
            </div>
          )}

          {!isLoggedIn ? (
            <div className="mt-6 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-center text-sm text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
              <p className="mb-3">{t('loginRequired')}</p>
              <Link
                href="/login"
                className="inline-block rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Sign In / Create Account
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t('referenceLabel')}
                </label>
                <textarea
                  required
                  rows={3}
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                  placeholder={t('referencePlaceholder')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t('receiptLabel')}
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-4 py-3 text-xs text-slate-600 hover:border-indigo-400 dark:border-slate-700 dark:text-slate-300">
                  <Upload className="h-4 w-4 text-indigo-500" />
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
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  {error}
                </div>
              )}
              {success && (
                <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  {t('success')}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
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
