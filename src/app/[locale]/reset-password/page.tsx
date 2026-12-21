'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const locale = useLocale();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copy =
    locale === 'tr'
      ? {
          title: 'Yeni Şifre Belirle',
          subtitle: 'Hesabınız için en az 8 karakterli yeni bir şifre girin.',
          newLabel: 'Yeni Şifre',
          confirmLabel: 'Yeni Şifre (Tekrar)',
          btn: 'Şifremi Güncelle',
          mismatch: 'Şifreler birbiriyle eşleşmiyor.',
          tooShort: 'Şifre en az 8 karakter olmalıdır.',
          success: 'Şifreniz başarıyla güncellendi. Artık yeni şifrenizle giriş yapabilirsiniz.',
          goLogin: 'Giriş Yap',
        }
      : locale === 'id'
        ? {
            title: 'Buat Kata Sandi Baru',
            subtitle: 'Masukkan kata sandi baru minimal 8 karakter untuk akun Anda.',
            newLabel: 'Kata Sandi Baru',
            confirmLabel: 'Konfirmasi Kata Sandi Baru',
            btn: 'Perbarui Kata Sandi',
            mismatch: 'Kata sandi tidak cocok.',
            tooShort: 'Kata sandi minimal 8 karakter.',
            success: 'Kata sandi berhasil diperbarui. Anda sekarang dapat masuk.',
            goLogin: 'Masuk',
          }
        : {
            title: 'Set a New Password',
            subtitle: 'Enter a new password of at least 8 characters for your account.',
            newLabel: 'New Password',
            confirmLabel: 'Confirm New Password',
            btn: 'Update Password',
            mismatch: 'Passwords do not match.',
            tooShort: 'Password must be at least 8 characters.',
            success: 'Your password has been updated. You can now sign in.',
            goLogin: 'Sign In',
          };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(copy.tooShort);
      return;
    }
    if (password !== confirm) {
      setError(copy.mismatch);
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(err.message);
      } else {
        setDone(true);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unexpected error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-[#F5F5F5] px-4 py-20 sm:py-28 dark:bg-[#0E0E10]">
      <div className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-8 sm:p-10 dark:border-white/10 dark:bg-[#151518]">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
          {done ? <CheckCircle2 className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-[#212121] dark:text-white">
          {copy.title}
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          {done ? copy.success : copy.subtitle}
        </p>

        {done ? (
          <div className="mt-6">
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center rounded-xl bg-[#F1641E] py-3.5 text-sm font-semibold text-white hover:bg-[#D95314]"
            >
              {copy.goLogin}
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.newLabel}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.confirmLabel}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#F1641E] py-3.5 text-sm font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
            >
              {busy ? '...' : copy.btn}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
