'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Layers } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { createClient } from '@/lib/supabase/client';
import { getSubdomainUrl } from '@/lib/config/domains';
import { sanitizeRedirectUrl } from '@/lib/security/validation';

function LoginForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const params = useSearchParams();
  const nextUrl = params.get('next');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const forgotCopy =
    locale === 'tr'
      ? {
          link: 'Şifremi Unuttum?',
          title: 'Şifre Sıfırlama Bağlantısı',
          subtitle: 'Kayıtlı e-posta adresinizi girin, size güvenli bir şifre sıfırlama bağlantısı gönderelim.',
          btn: 'Sıfırlama Bağlantısı Gönder',
          sent: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Lütfen gelen kutunuzu ve spam klasörünüzü kontrol edin.',
          back: '← Giriş ekranına dön',
        }
      : locale === 'id'
        ? {
            link: 'Lupa Kata Sandi?',
            title: 'Atur Ulang Kata Sandi',
            subtitle: 'Masukkan email terdaftar Anda dan kami akan mengirimkan tautan pengaturan ulang kata sandi.',
            btn: 'Kirim Tautan Reset',
            sent: 'Tautan reset kata sandi telah dikirim ke email Anda. Periksa kotak masuk dan folder spam.',
            back: '← Kembali ke halaman masuk',
          }
        : {
            link: 'Forgot password?',
            title: 'Reset Your Password',
            subtitle: 'Enter your registered email address and we will send you a secure password reset link.',
            btn: 'Send Reset Link',
            sent: 'A password reset link has been sent to your email. Please check your inbox and spam folder.',
            back: '← Back to sign in',
          };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();

      if (forgotMode) {
        const prefix = locale === 'en' ? '' : `/${locale}`;
        const redirectTo = `${window.location.origin}${prefix}/reset-password`;
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo,
        });
        if (resetErr) {
          setError(resetErr.message);
        } else {
          setResetSent(true);
        }
        setLoading(false);
        return;
      }

      const { data: authData, error: err } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }

      const safeNext = sanitizeRedirectUrl(nextUrl, '');
      if (safeNext) {
        window.location.href = safeNext;
        return;
      }

      // Route each user silently to their own workspace based on role & status
      if (authData.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authData.user.id)
          .single();

        if (profile?.role === 'admin') {
          window.location.href = getSubdomainUrl('admin', '/');
          return;
        }

        if (profile?.account_status === 'suspended') {
          await supabase.auth.signOut();
          setError(
            locale === 'tr'
              ? 'Hesabınız askıya alınmıştır. Lütfen support@podsy.pro ile iletişime geçin.'
              : locale === 'id'
                ? 'Akun Anda sedang ditangguhkan. Hubungi support@podsy.pro.'
                : 'Your account is suspended. Please contact support@podsy.pro.'
          );
          setLoading(false);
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
    <div className="bg-[#F5F5F5] px-4 py-20 sm:py-28 dark:bg-[#0E0E10]">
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
          {forgotMode ? forgotCopy.title : t('loginTitle')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          {forgotMode ? forgotCopy.subtitle : t('loginSubtitle')}
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200"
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
              className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white dark:border-white/15 dark:bg-[#0E0E10] dark:text-white dark:focus:border-[#F1641E] dark:focus:bg-[#121215]"
            />
          </div>

          {!forgotMode && (
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#212121] dark:text-neutral-200"
                >
                  {t('password')}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setError(null);
                    setResetSent(false);
                  }}
                  className="text-xs font-semibold text-[#F1641E] hover:underline"
                >
                  {forgotCopy.link}
                </button>
              </div>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white dark:border-white/15 dark:bg-[#0E0E10] dark:text-white dark:focus:border-[#F1641E] dark:focus:bg-[#121215]"
              />
            </div>
          )}

          {resetSent && forgotMode && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
              {forgotCopy.sent}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || (forgotMode && resetSent)}
            className="w-full rounded-xl bg-[#212121] py-3.5 text-sm font-semibold text-white transition hover:bg-[#F1641E] disabled:opacity-50 dark:bg-[#F1641E] dark:hover:bg-[#D95314]"
          >
            {loading ? '...' : forgotMode ? forgotCopy.btn : t('signInBtn')}
          </button>

          {forgotMode && (
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError(null);
                setResetSent(false);
              }}
              className="w-full text-center text-xs font-semibold text-neutral-600 hover:text-[#F1641E] dark:text-neutral-400"
            >
              {forgotCopy.back}
            </button>
          )}
        </form>

        <p className="mt-6 text-center text-xs text-neutral-600 dark:text-neutral-400">
          {t('noAccount')}{' '}
          <Link
            href="/register"
            className="font-semibold text-[#F1641E] underline-offset-4 hover:underline"
          >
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
