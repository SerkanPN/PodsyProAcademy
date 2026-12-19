'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { createClient } from '@/lib/supabase/client';
import { getSubdomainUrl } from '@/lib/config/domains';

function LoginForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const params = useSearchParams();
  const nextUrl = params.get('next');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();

      const { data: authData, error: err } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }

      if (nextUrl && (nextUrl.startsWith('https://') || nextUrl.startsWith('/'))) {
        window.location.href = nextUrl;
        return;
      }

      // Route each user silently to their own workspace based on role
      if (authData.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', authData.user.id)
          .single();

        if (profile?.role === 'admin') {
          window.location.href = getSubdomainUrl('admin', '/');
          return;
        }
      }

      const prefix = locale === 'en' ? '' : `/${locale}`;
      window.location.href = getSubdomainUrl('root', `${prefix}/account`);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Unable to sign in right now. Please try again.'
      );
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-20 sm:py-28">
      <div className="border border-stone-200 bg-white p-8 sm:p-10">
        <p className="text-xs font-medium tracking-[0.12em] text-stone-500">
          Podsy Pro
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-stone-900">
          {t('loginTitle')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          {t('loginSubtitle')}
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-semibold text-stone-800"
            >
              {t('email')}
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-semibold text-stone-800"
            >
              {t('password')}
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-900 focus:bg-white"
            />
          </div>

          {error && (
            <div className="border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-stone-950 py-3 text-sm font-semibold text-stone-50 transition hover:bg-stone-800 disabled:opacity-50"
          >
            {loading ? '...' : t('signInBtn')}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-stone-600">
          {t('noAccount')}{' '}
          <Link href="/register" className="font-semibold text-stone-950 underline underline-offset-4 hover:text-amber-700">
            {t('signUpBtn')}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
