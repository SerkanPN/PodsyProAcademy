'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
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
    <div className="mx-auto max-w-md px-4 py-20 sm:py-24">
      <div className="border border-stone-200 bg-white p-8 sm:p-10">
        <p className="text-xs font-medium tracking-[0.12em] text-stone-500">
          Podsy Pro
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-stone-900">
          {t('registerTitle')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          {t('registerSubtitle')}
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="reg-name" className="mb-1.5 block text-xs font-semibold text-stone-800">
              {t('fullName')}
            </label>
            <input
              id="reg-name"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-stone-800">
              {t('email')}
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-stone-800">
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
              className="w-full border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="reg-ref" className="mb-1.5 block text-xs font-semibold text-stone-800">
              {t('referralCode')}
            </label>
            <input
              id="reg-ref"
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              className="w-full border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm uppercase text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white"
            />
          </div>

          {error && (
            <div className="border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}
          {info && (
            <div className="border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-stone-950 py-3 text-sm font-semibold text-stone-50 transition hover:bg-stone-800 disabled:opacity-50"
          >
            {loading ? '...' : t('signUpBtn')}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-stone-600">
          {t('hasAccount')}{' '}
          <Link href="/login" className="font-semibold text-stone-950 underline underline-offset-4 hover:text-amber-700">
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
