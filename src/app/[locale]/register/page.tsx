'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Layers } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { createClient } from '@/lib/supabase/client';
import { getSubdomainUrl } from '@/lib/config/domains';

function RegisterForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const params = useSearchParams();
  const initialRef = params.get('ref') || '';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(initialRef);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      const supabase = createClient();

      const { data, error: err } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            preferred_locale: locale,
            referral_code: referralCode.trim().toUpperCase(),
          },
          emailRedirectTo: getSubdomainUrl('root', '/api/auth/callback'),
        },
      });

      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }

      if (data.session) {
        const prefix = locale === 'en' ? '' : `/${locale}`;
        window.location.href = getSubdomainUrl('root', `${prefix}/account`);
        return;
      }

      setInfo('Account created. Please check your email to verify your address before signing in.');
      setLoading(false);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Unable to create account right now. Please try again.'
      );
      setLoading(false);
    }
  }

  return (
    <div className="bg-[#F5F5F5] px-4 py-20 sm:py-24 dark:bg-[#0E0E10]">
      <div className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-8 shadow-[0_20px_50px_-24px_rgba(33,33,33,0.16)] sm:p-10 dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
        <div className="inline-flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white">
            <Layers className="h-4 w-4" />
          </span>
          <span className="font-display text-sm font-bold text-[#212121] dark:text-white">
            Podsy <span className="text-[#F1641E]">Pro</span>
          </span>
        </div>

        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-[#212121] dark:text-white">
          {t('registerTitle')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          {t('registerSubtitle')}
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="reg-name" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
              {t('fullName')}
            </label>
            <input
              id="reg-name"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white dark:border-white/15 dark:bg-[#0E0E10] dark:text-white dark:focus:border-[#F1641E] dark:focus:bg-[#121215]"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
              {t('email')}
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white dark:border-white/15 dark:bg-[#0E0E10] dark:text-white dark:focus:border-[#F1641E] dark:focus:bg-[#121215]"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
              {t('password')}
            </label>
            <input
              id="reg-password"
              type="password"
              minLength={6}
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white dark:border-white/15 dark:bg-[#0E0E10] dark:text-white dark:focus:border-[#F1641E] dark:focus:bg-[#121215]"
            />
          </div>

          <div>
            <label htmlFor="reg-ref" className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
              {t('referralCode')}
            </label>
            <input
              id="reg-ref"
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm uppercase text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white dark:border-white/15 dark:bg-[#0E0E10] dark:text-white dark:focus:border-[#F1641E] dark:focus:bg-[#121215]"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#F1641E] py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(241,100,30,0.45)] transition hover:bg-[#D95314] disabled:opacity-50"
          >
            {loading ? '...' : t('signUpBtn')}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-neutral-600 dark:text-neutral-400">
          {t('hasAccount')}{' '}
          <Link
            href="/login"
            className="font-semibold text-[#F1641E] underline-offset-4 hover:underline"
          >
            {t('signInBtn')}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
