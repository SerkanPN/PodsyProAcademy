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
      <div className="border border-stone-300 bg-white p-10 text-center text-sm text-stone-600">
        {t('noPlans')}
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Currency Switch */}
      <div className="flex justify-center">
        <div className="inline-flex border border-stone-300 bg-white p-0.5 text-xs font-mono">
          {(['USD', 'TRY', 'IDR'] as const).map((cur) => (
            <button
              key={cur}
              type="button"
              onClick={() => setCurrency(cur)}
              className={`px-5 py-2 transition-colors ${
                currency === cur
                  ? 'bg-stone-950 text-stone-50 font-medium'
                  : 'text-stone-600 hover:text-stone-950'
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
              className={`flex cursor-pointer flex-col border p-7 transition-colors ${
                isSelected
                  ? 'border-stone-950 bg-stone-950 text-stone-50'
                  : 'border-stone-200 bg-white text-stone-900 hover:border-stone-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono text-[11px] uppercase tracking-wider ${
                    isSelected ? 'text-amber-400' : 'text-amber-800'
                  }`}
                >
                  {plan.grants_role}
                </span>
                <span
                  className={`text-xs ${
                    isSelected ? 'text-stone-400' : 'text-stone-500'
                  }`}
                >
                  {plan.billing_type === 'one_time'
                    ? t('oneTime')
                    : plan.billing_type === 'monthly'
                      ? t('monthly')
                      : t('yearly')}
                </span>
              </div>

              <h3
                className={`mt-4 font-display text-xl font-bold tracking-tight ${
                  isSelected ? 'text-stone-50' : 'text-stone-950'
                }`}
              >
                {pickI18n(plan.name_i18n, locale, plan.slug)}
              </h3>
              <p
                className={`mt-2 text-xs leading-relaxed ${
                  isSelected ? 'text-stone-300' : 'text-stone-600'
                }`}
              >
                {pickI18n(plan.description_i18n, locale)}
              </p>

              <p
                className={`mt-6 border-t pt-5 font-display text-3xl font-bold tabular-nums tracking-tight ${
                  isSelected
                    ? 'border-stone-800 text-stone-50'
                    : 'border-stone-200 text-stone-950'
                }`}
              >
                {formatPrice(plan)}
              </p>

              <ul
                className={`mt-6 flex-1 space-y-2.5 text-xs ${
                  isSelected ? 'text-stone-300' : 'text-stone-700'
                }`}
              >
                {features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <Check
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-amber-400' : 'text-amber-700'
                      }`}
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setSelectedId(plan.id)}
                className={`mt-8 w-full py-2.5 text-xs font-semibold tracking-wide transition-colors ${
                  isSelected
                    ? 'bg-amber-600 text-stone-950 hover:bg-amber-500'
                    : 'border border-stone-900 bg-transparent text-stone-950 hover:bg-stone-950 hover:text-stone-50'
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
        <div className="mx-auto max-w-2xl border border-stone-200 bg-white p-6 sm:p-10">
          <h2 className="font-display text-lg font-bold tracking-tight text-stone-950">
            {t('instructionsTitle')} —{' '}
            {pickI18n(selectedPlan.name_i18n, locale, selectedPlan.slug)}{' '}
            <span className="font-mono text-amber-800 tabular-nums">
              ({formatPrice(selectedPlan)})
            </span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-stone-600">
            {instructions}
          </p>
          {channelsText && (
            <div className="mt-5 whitespace-pre-line border border-stone-200 bg-[#F7F6F2] p-4 font-mono text-xs leading-relaxed text-stone-800">
              {channelsText}
            </div>
          )}

          {!isLoggedIn ? (
            <div className="mt-8 border border-stone-300 bg-[#F7F6F2] p-6 text-center text-sm text-stone-700">
              <p className="mb-4">{t('loginRequired')}</p>
              <Link
                href="/login"
                className="inline-block bg-stone-950 px-6 py-2.5 text-xs font-semibold text-stone-50 transition-colors hover:bg-amber-700"
              >
                {tNav('login')}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5 border-t border-stone-200 pt-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                  {t('referenceLabel')}
                </label>
                <textarea
                  required
                  rows={3}
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                  placeholder={t('referencePlaceholder')}
                  className="w-full border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition-colors focus:border-stone-950"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                  {t('receiptLabel')}
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 border border-dashed border-stone-400 bg-[#F7F6F2] px-4 py-3 text-xs text-stone-700 transition-colors hover:border-stone-950">
                  <Upload className="h-4 w-4 text-amber-700" />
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
                <div className="border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}
              {success && (
                <div className="border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  {t('success')}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 bg-stone-950 py-3.5 text-sm font-semibold text-stone-50 transition-colors hover:bg-amber-700 disabled:opacity-50"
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
