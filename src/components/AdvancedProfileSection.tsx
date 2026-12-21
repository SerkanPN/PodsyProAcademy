'use client';

import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Globe,
  KeyRound,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { PayoutMethod, Profile } from '@/lib/types';

export interface AdvancedProfileCopy {
  identityTitle: string;
  identitySubtitle: string;
  firstNameLabel: string;
  lastNameLabel: string;
  phoneLabel: string;
  phonePlaceholder: string;
  countryLabel: string;
  cityLabel: string;
  businessLabel: string;
  websiteLabel: string;
  timezoneLabel: string;
  bioLabel: string;
  bioPlaceholder: string;
  notifTitle: string;
  notifUpdates: string;
  notifUpdatesDesc: string;
  notifOrders: string;
  notifOrdersDesc: string;
  saveProfile: string;
  saving: string;
  profileSaved: string;
  emailTitle: string;
  emailSubtitle: string;
  currentEmailLabel: string;
  newEmailLabel: string;
  currentPasswordLabel: string;
  updateEmailBtn: string;
  emailSentMsg: string;
  passwordTitle: string;
  passwordSubtitle: string;
  newPasswordLabel: string;
  confirmPasswordLabel: string;
  updatePasswordBtn: string;
  passwordUpdatedMsg: string;
  passwordMismatch: string;
  passwordTooShort: string;
  securityTitle: string;
  accountStatusLabel: string;
  tierLabel: string;
  refCodeLabel: string;
  memberSinceLabel: string;
  consentsLabel: string;
  consentsVerified: string;
  consentsPending: string;
  statusActive: string;
  statusPending: string;
  statusSuspended: string;
}

interface AdvancedProfileSectionProps {
  profile: Profile;
  planDisplayName: string;
  copy: AdvancedProfileCopy;
  onProfileUpdated: (updated: Profile) => void;
}

const TIMEZONE_OPTIONS = [
  'UTC',
  'Europe/Istanbul',
  'Europe/London',
  'Asia/Jakarta',
  'Asia/Makassar',
  'Asia/Jayapura',
  'Asia/Dubai',
  'America/New_York',
  'America/Los_Angeles',
];

function splitFullName(fullName: string | undefined, firstName?: string | null, lastName?: string | null) {
  if (firstName || lastName) {
    return { first: firstName || '', last: lastName || '' };
  }
  const clean = (fullName || '').trim();
  if (!clean) return { first: '', last: '' };
  const parts = clean.split(/\s+/);
  return {
    first: parts[0] || '',
    last: parts.slice(1).join(' '),
  };
}

export function AdvancedProfileSection({
  profile,
  planDisplayName,
  copy,
  onProfileUpdated,
}: AdvancedProfileSectionProps) {
  const initialSplit = splitFullName(profile.full_name, profile.first_name, profile.last_name);

  // Personal & business details state
  const [firstName, setFirstName] = useState(initialSplit.first);
  const [lastName, setLastName] = useState(initialSplit.last);
  const [phone, setPhone] = useState(profile.phone || '');
  const [country, setCountry] = useState(profile.country || '');
  const [city, setCity] = useState(profile.city || '');
  const [businessName, setBusinessName] = useState(profile.business_name || '');
  const [websiteUrl, setWebsiteUrl] = useState(profile.website_url || '');
  const [timezone, setTimezone] = useState(profile.timezone || 'UTC');
  const [bio, setBio] = useState(profile.bio || '');
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod | ''>(profile.payout_method || '');
  const [payoutAddress, setPayoutAddress] = useState(profile.payout_address || '');
  const [payoutAccountName, setPayoutAccountName] = useState(profile.payout_account_name || '');
  const [notifyUpdates, setNotifyUpdates] = useState(profile.notify_email_updates ?? true);
  const [notifyOrders, setNotifyOrders] = useState(profile.notify_order_alerts ?? true);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Email change state
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passBusy, setPassBusy] = useState(false);
  const [passMsg, setPassMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const initials = (
    (firstName?.[0] || '') + (lastName?.[0] || '') ||
    profile.email?.[0] ||
    'P'
  ).toUpperCase();

  const statusText =
    profile.account_status === 'suspended'
      ? copy.statusSuspended
      : profile.account_status === 'pending_payment'
        ? copy.statusPending
        : copy.statusActive;

  const statusTone =
    profile.account_status === 'suspended'
      ? 'text-rose-600 dark:text-rose-400'
      : profile.account_status === 'pending_payment'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-emerald-600 dark:text-emerald-400';

  const hasConsents = Boolean(
    profile.terms_accepted_at &&
      profile.privacy_accepted_at &&
      profile.distance_sales_accepted_at &&
      profile.rules_accepted_at
  );

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setProfileBusy(true);
    setProfileMsg(null);
    try {
      const fullNameCombined = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName.trim() || null,
          last_name: lastName.trim() || null,
          full_name: fullNameCombined,
          phone: phone.trim() || null,
          country: country.trim() || null,
          city: city.trim() || null,
          business_name: businessName.trim() || null,
          website_url: websiteUrl.trim() || null,
          timezone: timezone || 'UTC',
          bio: bio.trim() || null,
          payout_method: payoutMethod || null,
          payout_address: payoutAddress.trim() || null,
          payout_account_name: payoutAccountName.trim() || null,
          notify_email_updates: notifyUpdates,
          notify_order_alerts: notifyOrders,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not update profile.');
      }
      onProfileUpdated(json.profile as Profile);
      setProfileMsg({ type: 'ok', text: copy.profileSaved });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setProfileBusy(false);
    }
  }

  async function handleChangeEmail(e: React.FormEvent) {
    e.preventDefault();
    setEmailBusy(true);
    setEmailMsg(null);
    try {
      const res = await fetch('/api/account/security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_email',
          current_password: emailPassword,
          new_email: newEmail.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not request email change.');
      setEmailPassword('');
      setNewEmail('');
      setEmailMsg({ type: 'ok', text: copy.emailSentMsg });
    } catch (err) {
      setEmailMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassMsg(null);

    if (newPassword.length < 8) {
      setPassMsg({ type: 'err', text: copy.passwordTooShort });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassMsg({ type: 'err', text: copy.passwordMismatch });
      return;
    }

    setPassBusy(true);
    try {
      const res = await fetch('/api/account/security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_password',
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not update password.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPassMsg({ type: 'ok', text: copy.passwordUpdatedMsg });
    } catch (err) {
      setPassMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setPassBusy(false);
    }
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-12">
      {/* LEFT COLUMN: Personal, Business & Notification Preferences */}
      <div className="space-y-6 lg:col-span-8">
        <form
          onSubmit={handleSaveDetails}
          className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]"
        >
          <div className="flex flex-wrap items-center gap-4 border-b border-neutral-200 pb-6 dark:border-white/10">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F1641E] to-[#FF8A4C] font-display text-lg font-extrabold text-white shadow-sm">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-[#F1641E]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                  {copy.identityTitle}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                {copy.identitySubtitle}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.firstNameLabel} *
              </label>
              <input
                type="text"
                required
                minLength={1}
                maxLength={60}
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.lastNameLabel} *
              </label>
              <input
                type="text"
                required
                minLength={1}
                maxLength={60}
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.phoneLabel}
              </label>
              <input
                type="tel"
                maxLength={40}
                autoComplete="tel"
                placeholder={copy.phonePlaceholder}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.businessLabel}
              </label>
              <input
                type="text"
                maxLength={120}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Digital Craft Studio"
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.countryLabel}
              </label>
              <input
                type="text"
                maxLength={80}
                autoComplete="country-name"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.cityLabel}
              </label>
              <input
                type="text"
                maxLength={80}
                autoComplete="address-level2"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                <Globe className="mr-1 inline h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
                {copy.websiteLabel}
              </label>
              <input
                type="url"
                maxLength={300}
                placeholder="https://yourstore.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.timezoneLabel}
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                {copy.bioLabel}
              </label>
              <textarea
                rows={3}
                maxLength={500}
                placeholder={copy.bioPlaceholder}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>
          </div>

          {/* Affiliate Payout Info */}
          {(() => {
            const loc = profile.preferred_locale || 'en';
            const pt =
              loc === 'tr'
                ? {
                    title: 'Referans / Affiliate Ödeme Bilgileri',
                    desc: 'Referans kodunuzla kayıt olan öğrencilerden kazandığınız ay sonu hakedişlerin gönderileceği hesap.',
                    method: 'Ödeme Yöntemi',
                    methodEmpty: 'Seçiniz...',
                    addr: 'Ödeme Adresi / Cüzdan / IBAN / Numara',
                    addrPlaceholder: 'TRC20 / BEP20 adresi, telefon no, IBAN veya Payoneer e-posta',
                    name: 'Hesap Sahibi Adı',
                  }
                : loc === 'id'
                  ? {
                      title: 'Informasi Pencairan Affiliate / Referral',
                      desc: 'Rekening tujuan pencairan komisi bulanan dari siswa yang mendaftar memakai kode referral Anda.',
                      method: 'Metode Pembayaran',
                      methodEmpty: 'Pilih...',
                      addr: 'Alamat / Wallet / Nomor / Rekening',
                      addrPlaceholder: 'Alamat USDT, nomor GoPay/ShopeePay, rekening bank, atau Payoneer',
                      name: 'Nama Pemilik Akun',
                    }
                  : {
                      title: 'Affiliate / Referral Payout Details',
                      desc: 'Where your monthly commission payouts are sent when students enroll using your referral code.',
                      method: 'Payout Method',
                      methodEmpty: 'Select...',
                      addr: 'Payout Address / Wallet / Account / IBAN',
                      addrPlaceholder: 'USDT wallet, GoPay/ShopeePay number, bank IBAN, or Payoneer email',
                      name: 'Account Holder Name',
                    };

            return (
              <div className="mt-6 border-t border-neutral-200 pt-6 dark:border-white/10">
                <h3 className="text-sm font-bold text-[#212121] dark:text-white">{pt.title}</h3>
                <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">{pt.desc}</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {pt.method}
                    </label>
                    <select
                      value={payoutMethod}
                      onChange={(e) => setPayoutMethod(e.target.value as PayoutMethod | '')}
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    >
                      <option value="">{pt.methodEmpty}</option>
                      <option value="usdt_trc20">USDT (TRC20)</option>
                      <option value="usdt_bep20">USDT (BEP20)</option>
                      <option value="gopay">GoPay</option>
                      <option value="shopeepay">ShopeePay</option>
                      <option value="bank">Bank / IBAN</option>
                      <option value="payoneer">Payoneer</option>
                      <option value="other">Other / Diğer</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {pt.name}
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={payoutAccountName}
                      onChange={(e) => setPayoutAccountName(e.target.value)}
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {pt.addr}
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder={pt.addrPlaceholder}
                      value={payoutAddress}
                      onChange={(e) => setPayoutAddress(e.target.value)}
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-2.5 font-mono text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Notification Preferences */}
          <div className="mt-6 border-t border-neutral-200 pt-6 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#F1641E]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[#212121] dark:text-white">
                {copy.notifTitle}
              </h3>
            </div>
            <div className="mt-3 space-y-3">
              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-neutral-200 bg-[#F5F5F5]/60 p-3.5 dark:border-white/10 dark:bg-[#0E0E10]">
                <div>
                  <p className="text-xs font-semibold text-[#212121] dark:text-white">
                    {copy.notifUpdates}
                  </p>
                  <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    {copy.notifUpdatesDesc}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notifyUpdates}
                  onChange={(e) => setNotifyUpdates(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#F1641E]"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-neutral-200 bg-[#F5F5F5]/60 p-3.5 dark:border-white/10 dark:bg-[#0E0E10]">
                <div>
                  <p className="text-xs font-semibold text-[#212121] dark:text-white">
                    {copy.notifOrders}
                  </p>
                  <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    {copy.notifOrdersDesc}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notifyOrders}
                  onChange={(e) => setNotifyOrders(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#F1641E]"
                />
              </label>
            </div>
          </div>

          {profileMsg && (
            <div
              className={`mt-5 rounded-xl border px-4 py-3 text-xs font-medium ${
                profileMsg.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <div className="mt-6">
            <button
              type="submit"
              disabled={profileBusy}
              className="rounded-xl bg-[#F1641E] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-50"
            >
              {profileBusy ? copy.saving : copy.saveProfile}
            </button>
          </div>
        </form>
      </div>

      {/* RIGHT COLUMN: Security, Email Change, Password Change & Account Summary */}
      <div className="space-y-6 lg:col-span-4">
        {/* Account Overview / Compliance Card */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center gap-2 border-b border-neutral-200 pb-3 dark:border-white/10">
            <ShieldCheck className="h-4 w-4 text-[#F1641E]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
              {copy.securityTitle}
            </h3>
          </div>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-neutral-500 dark:text-neutral-400">{copy.accountStatusLabel}</dt>
              <dd className={`font-bold ${statusTone}`}>{statusText}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-neutral-500 dark:text-neutral-400">{copy.tierLabel}</dt>
              <dd className="font-semibold text-[#212121] dark:text-white">{planDisplayName}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-neutral-500 dark:text-neutral-400">{copy.refCodeLabel}</dt>
              <dd className="font-mono font-semibold text-[#212121] dark:text-neutral-200">
                {profile.referral_code}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-neutral-500 dark:text-neutral-400">{copy.memberSinceLabel}</dt>
              <dd className="font-mono text-[#212121] dark:text-neutral-200">
                {new Date(profile.created_at).toLocaleDateString()}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-neutral-500 dark:text-neutral-400">{copy.consentsLabel}</dt>
              <dd className="inline-flex items-center gap-1 font-semibold">
                {hasConsents ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span className="text-emerald-600 dark:text-emerald-400">{copy.consentsVerified}</span>
                  </>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400">{copy.consentsPending}</span>
                )}
              </dd>
            </div>
          </dl>
        </div>

        {/* Email Change Form */}
        <form
          onSubmit={handleChangeEmail}
          className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]"
        >
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#F1641E]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
              {copy.emailTitle}
            </h3>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            {copy.emailSubtitle}
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                {copy.currentEmailLabel}
              </label>
              <input
                type="email"
                disabled
                value={profile.email}
                className="w-full cursor-not-allowed rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs text-neutral-500 dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#212121] dark:text-neutral-200">
                {copy.newEmailLabel}
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new@email.com"
                className="w-full rounded-lg border border-neutral-300 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#212121] dark:text-neutral-200">
                {copy.currentPasswordLabel}
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>
          </div>

          {emailMsg && (
            <div
              className={`mt-3 rounded-lg border px-3 py-2 text-[11px] font-medium ${
                emailMsg.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
              }`}
            >
              {emailMsg.text}
            </div>
          )}

          <button
            type="submit"
            disabled={emailBusy}
            className="mt-4 w-full rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:border-[#F1641E]"
          >
            {emailBusy ? copy.saving : copy.updateEmailBtn}
          </button>
        </form>

        {/* Password Change Form */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#F1641E]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
              {copy.passwordTitle}
            </h3>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            {copy.passwordSubtitle}
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#212121] dark:text-neutral-200">
                {copy.currentPasswordLabel}
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#212121] dark:text-neutral-200">
                {copy.newPasswordLabel}
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#212121] dark:text-neutral-200">
                {copy.confirmPasswordLabel}
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-[#F5F5F5] px-3 py-2 text-xs text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
              />
            </div>
          </div>

          {passMsg && (
            <div
              className={`mt-3 rounded-lg border px-3 py-2 text-[11px] font-medium ${
                passMsg.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
              }`}
            >
              {passMsg.text}
            </div>
          )}

          <button
            type="submit"
            disabled={passBusy}
            className="mt-4 w-full rounded-lg bg-[#212121] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#F1641E] disabled:opacity-50 dark:bg-[#F1641E] dark:hover:bg-[#D95314]"
          >
            {passBusy ? copy.saving : copy.updatePasswordBtn}
          </button>
        </form>
      </div>
    </div>
  );
}
