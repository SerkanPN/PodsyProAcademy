'use client';

import { useState } from 'react';
import { Check, CheckCircle2, FileText, Layers, Lock, ShieldCheck, Upload } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { pickI18n, pickI18nList, type Plan, type StructuredPaymentChannels } from '@/lib/types';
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

export interface EnrollCopy {
  kicker: string;
  title: string;
  subtitle: string;
  paidOnlyNotice: string;
  stepPlan: string;
  stepDetails: string;
  stepPayment: string;
  stepConsents: string;
  fullName: string;
  email: string;
  phone: string;
  phonePlaceholder: string;
  password: string;
  referralCode: string;
  referenceLabel: string;
  referencePlaceholder: string;
  proofLabel: string;
  proofHint: string;
  proofRequired: string;
  instructionsLabel: string;
  consentTermsPre: string;
  consentTermsLink: string;
  consentTermsPost: string;
  consentPrivacyPre: string;
  consentPrivacyLink: string;
  consentCookiesLink: string;
  consentRefundPre: string;
  consentRefundLink: string;
  consentDeliveryLink: string;
  consentRulesPre: string;
  consentRulesLink: string;
  consentDisclaimerLink: string;
  consentAffiliatePre: string;
  consentAffiliateLink: string;
  consentAffiliatePost: string;
  submitBtn: string;
  submittingBtn: string;
  noPlans: string;
  hasAccount: string;
  signInBtn: string;
  successTitle: string;
  successBody: string;
  backHome: string;
  mustAcceptAll: string;
}

interface RegisterEnrollmentClientProps {
  plans: Plan[];
  locale: string;
  geoPricing: GeoPricing;
  initialPlanSlug?: string;
  initialRef?: string;
  inviteToken: string;
  invitedEmail: string;
  initialFullName?: string;
  initialPhone?: string;
  inviteExpiresAt?: string;
  instructions: string;
  paymentChannels: StructuredPaymentChannels;
  copy: EnrollCopy;
}

export function RegisterEnrollmentClient({
  plans,
  locale,
  geoPricing,
  initialPlanSlug,
  initialRef = '',
  inviteToken,
  invitedEmail,
  initialFullName = '',
  initialPhone = '',
  inviteExpiresAt,
  instructions,
  paymentChannels,
  copy,
}: RegisterEnrollmentClientProps) {
  const defaultPlan =
    plans.find((p) => p.slug === initialPlanSlug) || plans[0] || null;
  const [selectedId, setSelectedId] = useState<string>(defaultPlan?.id || '');
  const checkoutCurrency = mapToCheckoutCurrency(geoPricing.currency);

  const [fullName, setFullName] = useState(initialFullName);
  const [email] = useState(invitedEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(initialRef);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>('usdt');
  const [referenceNote, setReferenceNote] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);

  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [acceptDistanceSales, setAcceptDistanceSales] = useState(false);
  const [acceptRules, setAcceptRules] = useState(false);
  const [acceptAffiliateTerms, setAcceptAffiliateTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [submittedMeta, setSubmittedMeta] = useState<{
    email: string;
    planName: string;
    paymentMethod: string;
  } | null>(null);

  const selectedPlan = plans.find((p) => p.id === selectedId) || null;
  const allConsentsAccepted =
    acceptTerms && acceptPrivacy && acceptDistanceSales && acceptRules && acceptAffiliateTerms;

  function formatPlanPrice(amountUsd: number) {
    return formatMoneyFromUsd(amountUsd, geoPricing.currency, geoPricing.rate, locale);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlan) return;
    if (!allConsentsAccepted) {
      setError(copy.mustAcceptAll);
      return;
    }
    if (!proofFile) {
      setError(copy.proofRequired);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('invite_token', inviteToken);
      formData.append('full_name', fullName.trim());
      formData.append('email', email.trim());
      formData.append('phone', phone.trim());
      formData.append('password', password);
      formData.append('referral_code', referralCode.trim().toUpperCase());
      formData.append('preferred_locale', locale === 'tr' || locale === 'id' ? locale : 'en');
      formData.append('plan_id', selectedPlan.id);
      formData.append('currency', checkoutCurrency);
      formData.append('payment_method', paymentMethod);
      formData.append('reference_note', referenceNote.trim());
      formData.append('accept_terms', String(acceptTerms));
      formData.append('accept_privacy', String(acceptPrivacy));
      formData.append('accept_distance_sales', String(acceptDistanceSales));
      formData.append('accept_rules', String(acceptRules));
      formData.append('accept_affiliate_terms', String(acceptAffiliateTerms));
      formData.append('receipt', proofFile);

      const res = await fetch('/api/auth/enroll', {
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
        setError(
          locale === 'tr'
            ? 'Yüklediğiniz dosya çok büyük (maks. 4 MB). Lütfen daha küçük bir ekran görüntüsü veya PDF seçin.'
            : 'Uploaded file is too large (max 4 MB). Please upload a smaller screenshot or PDF.'
        );
        setLoading(false);
        return;
      }

      if (!res.ok) {
        setError(data.error || `Enrollment failed (HTTP ${res.status}). Please try again.`);
        setLoading(false);
        return;
      }

      setSubmittedMeta({
        email: data.email || email.trim(),
        planName: data.planName || pickI18n(selectedPlan.name_i18n, locale, selectedPlan.slug),
        paymentMethod: data.paymentMethod || paymentMethod.toUpperCase(),
      });
      setSubmitted(true);
      setModalOpen(true);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to submit enrollment right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <>
        <PaymentPendingModal
          open={modalOpen}
          locale={locale}
          email={submittedMeta?.email}
          planName={submittedMeta?.planName}
          paymentMethod={submittedMeta?.paymentMethod}
          onClose={() => setModalOpen(false)}
        />
        <div className="bg-[#F5F5F5] px-4 py-20 sm:py-28 dark:bg-[#0E0E10]">
          <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm sm:p-10 dark:border-emerald-500/30 dark:bg-[#151518]">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-[#212121] dark:text-white">
              {copy.successTitle}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {copy.successBody}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className="rounded-xl bg-[#F1641E] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#D95314]"
              >
                {copy.backHome}
              </Link>
              <Link
                href="/login"
                className="rounded-xl border border-neutral-300 px-6 py-3 text-xs font-semibold text-[#212121] transition hover:border-[#212121] dark:border-white/15 dark:text-white dark:hover:border-white/40"
              >
                {copy.signInBtn}
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="bg-[#F5F5F5] px-4 py-14 sm:py-20 dark:bg-[#0E0E10]">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white">
              <Layers className="h-4 w-4" />
            </span>
            <span className="font-display text-sm font-bold text-[#212121] dark:text-white">
              Podsy <span className="text-[#F1641E]">Pro</span>
            </span>
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
            {copy.kicker}
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl dark:text-white">
            {copy.title}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
            {copy.subtitle}
          </p>
          <div className="mx-auto mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>{copy.paidOnlyNotice}</span>
            <span className="font-mono text-[11px] opacity-90">({invitedEmail})</span>
            {inviteExpiresAt && (
              <span className="font-mono text-[11px] opacity-75">
                · {locale === 'tr' ? 'Geçerlilik:' : locale === 'id' ? 'Berlaku hingga:' : 'Valid until:'}{' '}
                {new Date(inviteExpiresAt).toLocaleDateString(
                  locale === 'tr' ? 'tr-TR' : locale === 'id' ? 'id-ID' : 'en-US'
                )}
              </span>
            )}
          </div>
        </div>

        {plans.length === 0 ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-600 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-400">
            {copy.noPlans}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-6">
            {/* Step 1: Mandatory Plan Selection */}
            <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]">
              <h2 className="font-display text-base font-bold text-[#212121] dark:text-white">
                {copy.stepPlan}
              </h2>
              <div
                className={`mt-4 grid gap-4 ${
                  plans.length === 1 ? 'grid-cols-1' : 'md:grid-cols-2'
                }`}
              >
                {plans.map((plan) => {
                  const selected = plan.id === selectedId;
                  const features = pickI18nList(plan.features_i18n, locale);
                  const normalUsd = plan.normal_price_usd
                    ? Number(plan.normal_price_usd)
                    : null;

                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedId(plan.id)}
                      className={`rounded-2xl border p-5 text-left transition ${
                        selected
                          ? 'border-[#F1641E] bg-[#FFF8F4] dark:bg-[#F1641E]/10'
                          : 'border-neutral-200 hover:border-neutral-300 dark:border-white/10 dark:hover:border-white/25'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="font-display text-xl font-extrabold text-[#212121] dark:text-white">
                            {pickI18n(plan.name_i18n, locale, plan.slug)}
                          </span>
                          <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                            {pickI18n(plan.description_i18n, locale)}
                          </p>
                        </div>
                        <div className="text-right">
                          {normalUsd && normalUsd > Number(plan.price_usd) && (
                            <p className="font-mono text-xs text-neutral-400 line-through tabular-nums">
                              {formatPlanPrice(normalUsd)}
                            </p>
                          )}
                          <p className="font-display text-2xl font-extrabold text-[#F1641E] tabular-nums">
                            {formatPlanPrice(Number(plan.price_usd))}
                          </p>
                        </div>
                      </div>
                      {features.length > 0 && (
                        <ul className="mt-4 grid gap-1.5 text-xs text-neutral-700 sm:grid-cols-2 dark:text-neutral-300">
                          {features.slice(0, 4).map((feat, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F1641E]" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Student Details */}
            <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]">
              <h2 className="font-display text-base font-bold text-[#212121] dark:text-white">
                {copy.stepDetails}
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="enr-name" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                    {copy.fullName} *
                  </label>
                  <input
                    id="enr-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="enr-phone" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                    {copy.phone} *
                  </label>
                  <input
                    id="enr-phone"
                    type="tel"
                    required
                    minLength={6}
                    maxLength={40}
                    autoComplete="tel"
                    placeholder={copy.phonePlaceholder}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="enr-email" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                    {copy.email} *
                  </label>
                  <input
                    id="enr-email"
                    type="email"
                    required
                    readOnly
                    autoComplete="email"
                    value={email}
                    className="w-full cursor-not-allowed rounded-xl border border-emerald-300 bg-emerald-50/70 px-4 py-2.5 text-sm font-medium text-[#212121] outline-none dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="enr-password" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                    {copy.password} *
                  </label>
                  <input
                    id="enr-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="enr-ref" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                    {copy.referralCode}
                  </label>
                  <input
                    id="enr-ref"
                    type="text"
                    maxLength={32}
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm uppercase text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                  />
                </div>
              </div>
            </section>

            {/* Step 3: Mandatory Payment Details */}
            {selectedPlan && (
              <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#212121] dark:text-white">
                    {copy.stepPayment}
                  </h2>
                  <span className="font-mono text-sm font-extrabold text-[#F1641E] tabular-nums">
                    {formatPlanPrice(Number(selectedPlan.price_usd))}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {instructions || copy.instructionsLabel}
                </p>

                <div className="mt-5">
                  <PaymentChannelSelector
                    channels={paymentChannels}
                    selectedMethod={paymentMethod}
                    onSelectMethod={setPaymentMethod}
                    locale={locale}
                  />
                </div>

                <div className="mt-5">
                  <label htmlFor="enr-reference" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                    {copy.referenceLabel} *
                  </label>
                  <textarea
                    id="enr-reference"
                    required
                    minLength={3}
                    maxLength={1000}
                    rows={3}
                    placeholder={copy.referencePlaceholder}
                    value={referenceNote}
                    onChange={(e) => setReferenceNote(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                  />
                </div>

                <div className="mt-5">
                  <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                    {copy.proofLabel} *
                  </label>
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-[#F5F5F5] px-4 py-6 text-center text-xs text-neutral-700 transition hover:border-[#F1641E] dark:border-white/20 dark:bg-[#0E0E10] dark:text-neutral-300">
                    {proofFile ? (
                      <>
                        <FileText className="h-6 w-6 text-emerald-500" />
                        <span className="font-semibold text-[#212121] dark:text-white">
                          {proofFile.name}
                        </span>
                        <span className="text-[11px] text-neutral-500">
                          {(proofFile.size / 1024 / 1024).toFixed(2)} MB · {copy.proofHint}
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-6 w-6 text-[#F1641E]" />
                        <span className="font-semibold">{copy.proofHint}</span>
                        <span className="text-[11px] text-neutral-500">PNG · JPG · WEBP · PDF (max 4 MB)</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const selected = e.target.files?.[0] || null;
                        if (selected && selected.size > 4 * 1024 * 1024) {
                          setError(
                            locale === 'tr'
                              ? 'Dosya boyutu en fazla 4 MB olabilir. Lütfen daha küçük bir ekran görüntüsü veya PDF seçin.'
                              : 'Proof file must be 4 MB or smaller. Please upload a smaller screenshot or PDF.'
                          );
                          setProofFile(null);
                          e.target.value = '';
                          return;
                        }
                        setError(null);
                        setProofFile(selected);
                      }}
                    />
                  </label>
                </div>
              </section>
            )}

            {/* Step 4: Mandatory Legal Consents */}
            <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#F1641E]" />
                <h2 className="font-display text-base font-bold text-[#212121] dark:text-white">
                  {copy.stepConsents}
                </h2>
              </div>

              <div className="mt-4 space-y-3 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    required
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-[#F1641E]"
                  />
                  <span>
                    {copy.consentTermsPre}{' '}
                    <Link
                      href="/legal/terms"
                      target="_blank"
                      className="font-semibold text-[#F1641E] underline underline-offset-2"
                    >
                      {copy.consentTermsLink}
                    </Link>{' '}
                    {copy.consentTermsPost}
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    required
                    checked={acceptPrivacy}
                    onChange={(e) => setAcceptPrivacy(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-[#F1641E]"
                  />
                  <span>
                    {copy.consentPrivacyPre}{' '}
                    <Link
                      href="/legal/privacy"
                      target="_blank"
                      className="font-semibold text-[#F1641E] underline underline-offset-2"
                    >
                      {copy.consentPrivacyLink}
                    </Link>{' '}
                    &amp;{' '}
                    <Link
                      href="/legal/cookies"
                      target="_blank"
                      className="font-semibold text-[#F1641E] underline underline-offset-2"
                    >
                      {copy.consentCookiesLink}
                    </Link>
                    .
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    required
                    checked={acceptDistanceSales}
                    onChange={(e) => setAcceptDistanceSales(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-[#F1641E]"
                  />
                  <span>
                    {copy.consentRefundPre}{' '}
                    <Link
                      href="/legal/refund"
                      target="_blank"
                      className="font-semibold text-[#F1641E] underline underline-offset-2"
                    >
                      {copy.consentRefundLink}
                    </Link>{' '}
                    &amp;{' '}
                    <Link
                      href="/legal/delivery"
                      target="_blank"
                      className="font-semibold text-[#F1641E] underline underline-offset-2"
                    >
                      {copy.consentDeliveryLink}
                    </Link>
                    .
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    required
                    checked={acceptRules}
                    onChange={(e) => setAcceptRules(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-[#F1641E]"
                  />
                  <span>
                    {copy.consentRulesPre}{' '}
                    <Link
                      href="/legal/acceptable-use"
                      target="_blank"
                      className="font-semibold text-[#F1641E] underline underline-offset-2"
                    >
                      {copy.consentRulesLink}
                    </Link>{' '}
                    &amp;{' '}
                    <Link
                      href="/legal/disclaimer"
                      target="_blank"
                      className="font-semibold text-[#F1641E] underline underline-offset-2"
                    >
                      {copy.consentDisclaimerLink}
                    </Link>
                    .
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    required
                    checked={acceptAffiliateTerms}
                    onChange={(e) => setAcceptAffiliateTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-[#F1641E]"
                  />
                  <span>
                    {copy.consentAffiliatePre}{' '}
                    <Link
                      href="/legal/affiliate"
                      target="_blank"
                      className="font-semibold text-[#F1641E] underline underline-offset-2"
                    >
                      {copy.consentAffiliateLink}
                    </Link>{' '}
                    {copy.consentAffiliatePost}
                  </span>
                </label>
              </div>
            </section>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !allConsentsAccepted || !selectedPlan}
              className="w-full rounded-xl bg-[#F1641E] py-4 text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(241,100,30,0.5)] transition hover:bg-[#D95314] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? copy.submittingBtn : copy.submitBtn}
            </button>

            <p className="text-center text-xs text-neutral-600 dark:text-neutral-400">
              {copy.hasAccount}{' '}
              <Link
                href="/login"
                className="font-semibold text-[#F1641E] underline-offset-4 hover:underline"
              >
                {copy.signInBtn}
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
