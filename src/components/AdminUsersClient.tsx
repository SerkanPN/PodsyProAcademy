'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AccountStatus,
  AppLocale,
  PaymentStatus,
  Profile,
  UserRole,
  UserStore,
} from '@/lib/types';

export interface UserPaymentSummary {
  id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  created_at: string;
}

interface AdminUsersClientProps {
  initialUsers: Profile[];
  storesByUser?: Record<string, UserStore[]>;
  paymentsByUser?: Record<string, UserPaymentSummary[]>;
  currentAdminId: string;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'free', label: 'Beklemede (Erişim Yok)' },
  { value: 'level_1', label: 'Öğrenci' },
  { value: 'level_2', label: 'Master' },
  { value: 'level_3', label: 'PhD' },
  { value: 'admin', label: 'Yönetici' },
];

const STATUS_OPTIONS: { value: AccountStatus; label: string }[] = [
  { value: 'pending_payment', label: 'Ödeme Bekliyor' },
  { value: 'active', label: 'Aktif' },
  { value: 'suspended', label: 'Askıya Alındı' },
];

const LOCALE_OPTIONS: { value: AppLocale; label: string }[] = [
  { value: 'tr', label: 'Türkçe (TR)' },
  { value: 'en', label: 'English (EN)' },
  { value: 'id', label: 'Bahasa Indonesia (ID)' },
];

function roleLabelTr(role: UserRole): string {
  if (role === 'level_1') return 'Öğrenci';
  if (role === 'level_2') return 'Master';
  if (role === 'level_3') return 'PhD';
  if (role === 'admin') return 'Yönetici';
  if (role === 'tools_only') return 'Eski Plan';
  return 'Beklemede';
}

function statusBadgeClass(status: AccountStatus | undefined): string {
  if (status === 'active') return 'text-emerald-700 dark:text-emerald-400';
  if (status === 'suspended') return 'text-rose-700 dark:text-rose-400';
  return 'text-amber-700 dark:text-amber-400';
}

function statusLabelTr(status: AccountStatus | undefined): string {
  if (status === 'active') return 'Aktif';
  if (status === 'suspended') return 'Askıda';
  return 'Ödeme Bekliyor';
}

function paymentStatusLabelTr(status: PaymentStatus): string {
  if (status === 'approved') return 'Onaylandı';
  if (status === 'rejected') return 'Reddedildi';
  if (status === 'refunded') return 'İade';
  return 'Bekliyor';
}

function paymentStatusBadgeClass(status: PaymentStatus): string {
  if (status === 'approved') return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300';
  if (status === 'rejected') return 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300';
  if (status === 'refunded') return 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200';
  return 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300';
}

export function AdminUsersClient({
  initialUsers,
  storesByUser = {},
  paymentsByUser = {},
  currentAdminId,
}: AdminUsersClientProps) {
  const [users, setUsers] = useState<Profile[]>(initialUsers);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');

  const [editing, setEditing] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);

  // Edit form state
  const [editEmail, setEditEmail] = useState('');
  const [editName, setEditName] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editBusiness, setEditBusiness] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editTimezone, setEditTimezone] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editLocale, setEditLocale] = useState<AppLocale>('tr');
  const [editRole, setEditRole] = useState<UserRole>('level_1');
  const [editStatus, setEditStatus] = useState<AccountStatus>('active');
  const [editNotes, setEditNotes] = useState('');
  const [editPassword, setEditPassword] = useState('');

  // Create form state
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newLocale, setNewLocale] = useState<AppLocale>('tr');
  const [newRole, setNewRole] = useState<UserRole>('level_1');
  const [newStatus, setNewStatus] = useState<AccountStatus>('active');
  const [newNotes, setNewNotes] = useState('');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      const effectiveStatus: AccountStatus =
        u.account_status || (u.role === 'free' ? 'pending_payment' : 'active');
      if (statusFilter !== 'all' && effectiveStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.country || '').toLowerCase().includes(q) ||
        (u.city || '').toLowerCase().includes(q) ||
        (u.business_name || '').toLowerCase().includes(q) ||
        (u.referral_code || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  function openEdit(u: Profile) {
    setEditing(u);
    setEditEmail(u.email);
    setEditName(u.full_name || '');
    setEditFirstName(u.first_name || '');
    setEditLastName(u.last_name || '');
    setEditPhone(u.phone || '');
    setEditCountry(u.country || '');
    setEditCity(u.city || '');
    setEditBusiness(u.business_name || '');
    setEditWebsite(u.website_url || '');
    setEditTimezone(u.timezone || '');
    setEditBio(u.bio || '');
    setEditLocale(u.preferred_locale || 'en');
    setEditRole(u.role === 'tools_only' ? 'level_1' : u.role);
    setEditStatus(u.account_status || (u.role === 'free' ? 'pending_payment' : 'active'));
    setEditNotes(u.admin_notes || '');
    setEditPassword('');
    setConfirmDeleteId(null);
    setFeedback(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/users/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: editEmail.trim(),
          full_name: editName.trim(),
          first_name: editFirstName.trim() || null,
          last_name: editLastName.trim() || null,
          phone: editPhone.trim(),
          country: editCountry.trim() || null,
          city: editCity.trim() || null,
          business_name: editBusiness.trim() || null,
          website_url: editWebsite.trim() || null,
          timezone: editTimezone.trim() || null,
          bio: editBio.trim() || null,
          preferred_locale: editLocale,
          role: editRole,
          account_status: editStatus,
          admin_notes: editNotes.trim() || null,
          new_password: editPassword.trim() || '',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Güncelleme başarısız oldu.');

      setUsers((prev) => prev.map((u) => (u.id === editing.id ? json.user : u)));
      setEditing(null);
      setFeedback({ type: 'ok', text: 'Öğrenci bilgileri başarıyla güncellendi.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Beklenmeyen bir hata oluştu.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newEmail.trim(),
          full_name: newName.trim(),
          phone: newPhone.trim(),
          password: newPassword,
          preferred_locale: newLocale,
          role: newRole,
          account_status: newStatus,
          admin_notes: newNotes.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Öğrenci oluşturulamadı.');

      setUsers((prev) => [json.user, ...prev]);
      setCreating(false);
      setNewEmail('');
      setNewName('');
      setNewPhone('');
      setNewPassword('');
      setNewNotes('');
      setFeedback({ type: 'ok', text: 'Yeni öğrenci başarıyla eklendi.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Beklenmeyen bir hata oluştu.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(userId: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Silme işlemi başarısız oldu.');
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setEditing(null);
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: 'Öğrenci hesabı silindi.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Beklenmeyen bir hata oluştu.',
      });
    } finally {
      setBusy(false);
    }
  }

  const editingStores = editing ? storesByUser[editing.id] || [] : [];
  const editingPayments = editing ? paymentsByUser[editing.id] || [] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Öğrenciler ve Tam Erişim Kontrolü
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tüm öğrencilerin e-posta, telefon, dil, paket, hesap durumu, şifre, mağaza, ödeme geçmişi ve sözleşme onay kayıtlarını görüntüleyip düzenleyin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCreating(true);
            setFeedback(null);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314]"
        >
          <Plus className="h-4 w-4" />
          Yeni Öğrenci Ekle
        </button>
      </div>

      {feedback && !editing && !creating && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Kapat">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Arama ve Filtreler */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="İsim, e-posta, telefon, ülke, marka veya referans kodu ara..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="all">Tüm Paketler</option>
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | AccountStatus)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="all">Tüm Durumlar</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Tablo */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Öğrenci</th>
              <th className="px-4 py-3 font-medium">E-posta</th>
              <th className="px-4 py-3 font-medium">Telefon</th>
              <th className="px-4 py-3 font-medium">Dil</th>
              <th className="px-4 py-3 font-medium">Paket / Rol</th>
              <th className="px-4 py-3 font-medium">Durum</th>
              <th className="px-4 py-3 font-medium">Mağaza / Ödeme</th>
              <th className="px-4 py-3 font-medium">Sözleşmeler</th>
              <th className="px-4 py-3 font-medium">Kayıt Tarihi</th>
              <th className="px-4 py-3 text-right font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((u) => {
              const effStatus: AccountStatus =
                u.account_status || (u.role === 'free' ? 'pending_payment' : 'active');
              const hasAllConsents = Boolean(
                u.terms_accepted_at &&
                  u.privacy_accepted_at &&
                  u.distance_sales_accepted_at &&
                  u.rules_accepted_at
              );
              const storeCount = (storesByUser[u.id] || []).length;
              const paymentCount = (paymentsByUser[u.id] || []).length;
              const referrer = u.referred_by ? users.find((x) => x.id === u.referred_by) : null;

              return (
                <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {u.full_name || '—'}
                    </p>
                    <p className="font-mono text-[10px] text-slate-400">
                      {u.referral_code}
                      {u.city || u.country
                        ? ` · ${[u.city, u.country].filter(Boolean).join(', ')}`
                        : ''}
                    </p>
                    {referrer && (
                      <Link
                        href="/affiliate"
                        className="mt-0.5 inline-block text-[10px] font-semibold text-[#C94B0F] hover:underline dark:text-[#FF9B6B]"
                      >
                        Davet Eden: {referrer.full_name || referrer.email} ({referrer.referral_code})
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{u.email}</td>
                  <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">
                    {u.phone || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono uppercase text-slate-600 dark:text-slate-300">
                    {u.preferred_locale}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                    {roleLabelTr(u.role)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`font-semibold whitespace-nowrap ${statusBadgeClass(effStatus)}`}>
                      {statusLabelTr(effStatus)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {storeCount} mağaza · {paymentCount} ödeme
                  </td>
                  <td className="px-4 py-3">
                    {hasAllConsents ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Tamam
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-400 tabular-nums whitespace-nowrap">
                    {new Date(u.created_at).toLocaleDateString('tr-TR')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(u)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                    >
                      <Pencil className="h-3 w-3" />
                      Detay / Düzenle
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                  Filtreye uygun öğrenci bulunamadı.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Öğrenci Detay & Düzenleme Modalı */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Öğrenci Bilgileri ve Erişim Ayarları
                </h2>
                <p className="font-mono text-[11px] text-slate-400">
                  ID: {editing.id} · Referans: {editing.referral_code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-5 space-y-5">
              {(() => {
                const ref = editing.referred_by
                  ? users.find((x) => x.id === editing.referred_by)
                  : null;
                if (!ref) return null;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F1641E]/25 bg-[#FFF1EB]/70 px-4 py-2.5 text-xs dark:border-[#F1641E]/30 dark:bg-[#F1641E]/10">
                    <div>
                      <span className="font-semibold text-[#C94B0F] dark:text-[#FF9B6B]">
                        Davet Eden Referans:{' '}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {ref.full_name || ref.email}
                      </span>{' '}
                      <span className="font-mono text-slate-600 dark:text-slate-300">
                        ({ref.referral_code} · {ref.email})
                      </span>
                    </div>
                    <Link
                      href="/affiliate"
                      className="text-[11px] font-semibold text-[#C94B0F] hover:underline dark:text-[#FF9B6B]"
                    >
                      Affiliate Paneli →
                    </Link>
                  </div>
                );
              })()}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Ad Soyad
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Telefon / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Ad
                  </label>
                  <input
                    type="text"
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Soyad
                  </label>
                  <input
                    type="text"
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    E-posta Adresi (Giriş / Auth ile senkronize edilir)
                  </label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Tercih Edilen Dil
                  </label>
                  <select
                    value={editLocale}
                    onChange={(e) => setEditLocale(e.target.value as AppLocale)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {LOCALE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Paket / Rol
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Hesap Durumu
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Şifre Sıfırla (isteğe bağlı)
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    placeholder="Mevcut şifreyi korumak için boş bırakın"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Ülke
                  </label>
                  <input
                    type="text"
                    value={editCountry}
                    onChange={(e) => setEditCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Şehir
                  </label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Marka / Stüdyo Adı
                  </label>
                  <input
                    type="text"
                    value={editBusiness}
                    onChange={(e) => setEditBusiness(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Web Sitesi
                  </label>
                  <input
                    type="url"
                    value={editWebsite}
                    onChange={(e) => setEditWebsite(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Saat Dilimi
                  </label>
                  <input
                    type="text"
                    value={editTimezone}
                    onChange={(e) => setEditTimezone(e.target.value)}
                    placeholder="Europe/Istanbul"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Kısa Biyografi
                  </label>
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Yönetici Notları
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              {/* Bağlı Mağazalar */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950">
                <p className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                  <Store className="h-3.5 w-3.5 text-[#F1641E]" />
                  Bağlı Mağazalar ({editingStores.length})
                </p>
                {editingStores.length === 0 ? (
                  <p className="mt-1.5 text-[11px] text-slate-500">Bu öğrencinin ekli mağazası yok.</p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {editingStores.map((st) => (
                      <div
                        key={st.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {st.store_name}
                          </span>{' '}
                          <span className="uppercase text-slate-400">({st.platform})</span>
                        </div>
                        {st.store_url && (
                          <a
                            href={st.store_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                          >
                            Mağazayı Aç
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ödeme Geçmişi Özeti */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                    <CreditCard className="h-3.5 w-3.5 text-[#F1641E]" />
                    Ödeme Talepleri ({editingPayments.length})
                  </p>
                  <Link href="/payments" className="text-[11px] font-semibold text-[#F1641E] hover:underline">
                    Ödemeler Ekranına Git →
                  </Link>
                </div>
                {editingPayments.length === 0 ? (
                  <p className="mt-1.5 text-[11px] text-slate-500">Bu öğrencinin henüz ödeme talebi yok.</p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {editingPayments.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-900"
                      >
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {p.amount} {p.currency}
                        </span>
                        <span className="font-mono text-slate-400">
                          {new Date(p.created_at).toLocaleDateString('tr-TR')}
                        </span>
                        <span className={`rounded px-2 py-0.5 font-semibold ${paymentStatusBadgeClass(p.status)}`}>
                          {paymentStatusLabelTr(p.status)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Yasal Sözleşme Onay Kayıtları */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <p className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#F1641E]" />
                  Yasal Sözleşme Onay Kayıtları
                </p>
                <div className="mt-1.5 grid gap-1 font-mono sm:grid-cols-2">
                  <span>
                    Hizmet Şartları:{' '}
                    {editing.terms_accepted_at
                      ? new Date(editing.terms_accepted_at).toLocaleString('tr-TR')
                      : '—'}
                  </span>
                  <span>
                    Gizlilik:{' '}
                    {editing.privacy_accepted_at
                      ? new Date(editing.privacy_accepted_at).toLocaleString('tr-TR')
                      : '—'}
                  </span>
                  <span>
                    İade/Teslimat:{' '}
                    {editing.distance_sales_accepted_at
                      ? new Date(editing.distance_sales_accepted_at).toLocaleString('tr-TR')
                      : '—'}
                  </span>
                  <span>
                    Akademi Kuralları:{' '}
                    {editing.rules_accepted_at
                      ? new Date(editing.rules_accepted_at).toLocaleString('tr-TR')
                      : '—'}
                  </span>
                </div>
                {(editing.consent_version || editing.consent_ip) && (
                  <p className="mt-1 font-mono text-[10px]">
                    Versiyon: {editing.consent_version || '—'} · IP: {editing.consent_ip || '—'}
                  </p>
                )}
              </div>

              {feedback && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                  {feedback.text}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                {editing.id !== currentAdminId ? (
                  confirmDeleteId === editing.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(editing.id)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        Silmeyi Onayla
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        Vazgeç
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(editing.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Öğrenciyi Sil
                    </button>
                  )
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
                  >
                    {busy ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Yeni Öğrenci Ekle Modalı */}
      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Yeni Öğrenci Ekle
              </h2>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Ad Soyad *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Telefon / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    E-posta *
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Şifre (en az 8 karakter) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Dil
                  </label>
                  <select
                    value={newLocale}
                    onChange={(e) => setNewLocale(e.target.value as AppLocale)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {LOCALE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Paket / Rol
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Hesap Durumu
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as AccountStatus)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Yönetici Notları
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              {feedback && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                  {feedback.text}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
                >
                  {busy ? 'Oluşturuluyor...' : 'Öğrenci Oluştur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
