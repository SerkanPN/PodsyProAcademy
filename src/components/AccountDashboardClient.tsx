'use client';

import { useState } from 'react';
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  Pencil,
  Plus,
  Store,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type {
  CertificateRecord,
  PaymentRequest,
  Profile,
  StorePlatform,
  StoreStatus,
  UserStore,
} from '@/lib/types';
import { pickI18n } from '@/lib/types';
import { convertFromUsd, formatMoneyFromUsd, type GeoPricing } from '@/lib/geo';
import {
  AdvancedProfileSection,
  type AdvancedProfileCopy,
} from '@/components/AdvancedProfileSection';
import { CertificateCardClient } from '@/components/CertificateCardClient';
import { DailyAssistantWidget } from '@/components/DailyAssistantWidget';
import type { AssistantProgressState } from '@/lib/assistant/progress';

export interface AccountCopy {
  title: string;
  subtitle: string;
  tabOverview: string;
  tabStores: string;
  tabProfile: string;
  tabPayments: string;
  role: string;
  memberSince: string;
  connectedStores: string;
  activeStores: string;
  referralLink: string;
  copyLink: string;
  copied: string;
  quickAccessTitle: string;
  paymentsTitle: string;
  noPayments: string;
  planLabels: Record<string, string>;
  status: {
    pending: string;
    approved: string;
    rejected: string;
    refunded: string;
  };
  storesTitle: string;
  storesSubtitle: string;
  addStoreBtn: string;
  editStoreTitle: string;
  connectFirstStore: string;
  noStoresTitle: string;
  noStoresDesc: string;
  storesSetupNotice: string;
  storePlatform: string;
  storeName: string;
  storeNamePlaceholder: string;
  storeUrl: string;
  storeHandle: string;
  storeNiche: string;
  storeTarget: string;
  storeStatus: string;
  storeNotes: string;
  saveStore: string;
  cancel: string;
  deleteConfirm: string;
  deleteBtn: string;
  openStore: string;
  storeSaved: string;
  storeDeleted: string;
  storeStatusLabels: Record<StoreStatus, string>;
  profileTitle: string;
  profileSubtitle: string;
  fullNameLabel: string;
  emailLabel: string;
  emailReadOnly: string;
  languageLabel: string;
  saveProfile: string;
  profileSaved: string;
  advancedProfile: AdvancedProfileCopy;
  storeMetrics: {
    totalSalesLabel: string;
    totalRevenueLabel: string;
    activeListingsLabel: string;
    showOnLeaderboardLabel: string;
    showOnLeaderboardDesc: string;
    salesCol: string;
    revenueCol: string;
  };
}

interface WorkspaceLinks {
  academy: string;
  tools: string;
  community: string;
  templates: string;
  partners: string;
}

interface AccountDashboardClientProps {
  initialProfile: Profile;
  initialStores: UserStore[];
  storesTableReady: boolean;
  requests: PaymentRequest[];
  refLink: string;
  locale: string;
  geoPricing: GeoPricing;
  certificateData: {
    initialCertificate: CertificateRecord | null;
    completedLessons: number;
    totalLessons: number;
    verifyBaseUrl: string;
    canSelfIssue: boolean;
    certificatesReady: boolean;
  };
  workspaceLinks: WorkspaceLinks;
  assistantData: {
    initialProgress: AssistantProgressState;
    assistantHref: string;
  };
  copy: AccountCopy;
}

const PLATFORMS: { value: StorePlatform; label: string }[] = [
  { value: 'etsy', label: 'Etsy' },
  { value: 'shopify', label: 'Shopify' },
  { value: 'amazon', label: 'Amazon' },
  { value: 'shopee', label: 'Shopee' },
  { value: 'tiktok_shop', label: 'TikTok Shop' },
  { value: 'other', label: 'Other' },
];

const STATUS_OPTIONS: StoreStatus[] = ['pending_setup', 'active', 'paused', 'disconnected'];

const STORE_STATUS_STYLES: Record<StoreStatus, string> = {
  active: 'text-emerald-700 dark:text-emerald-400',
  pending_setup: 'text-amber-700 dark:text-amber-400',
  paused: 'text-neutral-600 dark:text-neutral-400',
  disconnected: 'text-rose-700 dark:text-rose-400',
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  pending: 'text-amber-700 dark:text-amber-400',
  approved: 'text-emerald-700 dark:text-emerald-400',
  rejected: 'text-rose-700 dark:text-rose-400',
  refunded: 'text-neutral-500 dark:text-neutral-400',
};

function platformLabel(platform: StorePlatform): string {
  return PLATFORMS.find((p) => p.value === platform)?.label || platform;
}

interface StoreFormState {
  platform: StorePlatform;
  store_name: string;
  store_url: string;
  store_handle: string;
  niche: string;
  monthly_target_idr: string;
  total_sales: string;
  total_revenue: string;
  active_listings: string;
  show_on_leaderboard: boolean;
  status: StoreStatus;
  notes: string;
}

const EMPTY_FORM: StoreFormState = {
  platform: 'etsy',
  store_name: '',
  store_url: '',
  store_handle: '',
  niche: '',
  monthly_target_idr: '6500',
  total_sales: '0',
  total_revenue: '0',
  active_listings: '0',
  show_on_leaderboard: true,
  status: 'pending_setup',
  notes: '',
};

export function AccountDashboardClient({
  initialProfile,
  initialStores,
  storesTableReady,
  requests,
  refLink,
  locale,
  geoPricing,
  certificateData,
  assistantData,
  copy,
}: AccountDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'stores' | 'profile' | 'payments'>('overview');
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [stores, setStores] = useState<UserStore[]>(initialStores);
  const [copiedRef, setCopiedRef] = useState(false);

  // Store editor state
  const [showStoreForm, setShowStoreForm] = useState(false);
  const [editingStoreId, setEditingStoreId] = useState<string | null>(null);
  const [storeForm, setStoreForm] = useState<StoreFormState>(EMPTY_FORM);
  const [storeBusy, setStoreBusy] = useState(false);
  const [storeMessage, setStoreMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeStoresCount = stores.filter((s) => s.status === 'active').length;
  const planDisplayName =
    copy.planLabels[profile.role] || copy.planLabels.free || profile.role;

  async function handleCopyReferral() {
    try {
      await navigator.clipboard.writeText(refLink);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted iframe contexts
    }
  }

  function idrToVisitorValue(idrValue: number): number {
    const usd = idrValue / (geoPricing.idrRate || 16200);
    return convertFromUsd(usd, geoPricing.currency, geoPricing.rate);
  }

  function visitorValueToIdr(val: number): number {
    const usd = val / (geoPricing.rate || 1);
    return Math.round(usd * (geoPricing.idrRate || 16200));
  }

  function visitorValueToUsd(val: number): number {
    const rate = geoPricing.rate || 1;
    return Math.round((val / rate) * 100) / 100;
  }

  function openNewStoreForm() {
    setEditingStoreId(null);
    setStoreForm({
      ...EMPTY_FORM,
      monthly_target_idr: String(convertFromUsd(6500, geoPricing.currency, geoPricing.rate)),
    });
    setStoreMessage(null);
    setShowStoreForm(true);
    setActiveTab('stores');
  }

  function openEditStoreForm(store: UserStore) {
    setEditingStoreId(store.id);
    const revUsd = Number(store.total_revenue_usd ?? 0);
    setStoreForm({
      platform: store.platform,
      store_name: store.store_name,
      store_url: store.store_url || '',
      store_handle: store.store_handle || '',
      niche: store.niche || '',
      monthly_target_idr:
        store.monthly_target_idr !== null && store.monthly_target_idr !== undefined
          ? String(idrToVisitorValue(Number(store.monthly_target_idr)))
          : '',
      total_sales: String(store.total_sales ?? 0),
      total_revenue: String(convertFromUsd(revUsd, geoPricing.currency, geoPricing.rate)),
      active_listings: String(store.active_listings ?? 0),
      show_on_leaderboard: store.show_on_leaderboard ?? true,
      status: store.status,
      notes: store.notes || '',
    });
    setStoreMessage(null);
    setShowStoreForm(true);
  }

  async function handleSaveStore(e: React.FormEvent) {
    e.preventDefault();
    setStoreBusy(true);
    setStoreMessage(null);

    const parsedTarget =
      storeForm.monthly_target_idr.trim() === ''
        ? null
        : Number(storeForm.monthly_target_idr);

    const parsedSales = Math.max(0, Math.floor(Number(storeForm.total_sales || 0) || 0));
    const parsedRevLocal = Math.max(0, Number(storeForm.total_revenue || 0) || 0);
    const parsedListings = Math.max(0, Math.floor(Number(storeForm.active_listings || 0) || 0));

    const payload = {
      platform: storeForm.platform,
      store_name: storeForm.store_name.trim(),
      store_url: storeForm.store_url.trim() || null,
      store_handle: storeForm.store_handle.trim() || null,
      niche: storeForm.niche.trim() || null,
      monthly_target_idr:
        parsedTarget !== null && Number.isFinite(parsedTarget) && parsedTarget >= 0
          ? visitorValueToIdr(parsedTarget)
          : null,
      total_sales: parsedSales,
      total_revenue_usd: visitorValueToUsd(parsedRevLocal),
      active_listings: parsedListings,
      show_on_leaderboard: storeForm.show_on_leaderboard,
      status: storeForm.status,
      notes: storeForm.notes.trim() || null,
    };

    try {
      const endpoint = editingStoreId
        ? `/api/account/stores/${editingStoreId}`
        : '/api/account/stores';
      const method = editingStoreId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not save store.');
      }

      if (editingStoreId) {
        setStores((prev) => prev.map((s) => (s.id === editingStoreId ? json.store : s)));
      } else {
        setStores((prev) => [json.store, ...prev]);
      }

      setShowStoreForm(false);
      setEditingStoreId(null);
      setStoreForm(EMPTY_FORM);
      setStoreMessage({ type: 'ok', text: copy.storeSaved });
    } catch (err) {
      setStoreMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setStoreBusy(false);
    }
  }

  async function handleDeleteStore(storeId: string) {
    setStoreBusy(true);
    setStoreMessage(null);
    try {
      const res = await fetch(`/api/account/stores/${storeId}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not remove store.');
      }
      setStores((prev) => prev.filter((s) => s.id !== storeId));
      setConfirmDeleteId(null);
      setStoreMessage({ type: 'ok', text: copy.storeDeleted });
    } catch (err) {
      setStoreMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setStoreBusy(false);
    }
  }

  const tabs = [
    { key: 'overview' as const, label: copy.tabOverview, icon: LayoutDashboard },
    { key: 'stores' as const, label: `${copy.tabStores} (${stores.length})`, icon: Store },
    { key: 'profile' as const, label: copy.tabProfile, icon: User },
    { key: 'payments' as const, label: copy.tabPayments, icon: CreditCard },
  ];

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Top Member Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end dark:border-white/10">
          <div>
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {profile.email} · {planDisplayName}
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#212121] dark:text-white">
              {profile.full_name || copy.title}
            </h1>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              {copy.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={openNewStoreForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {copy.addStoreBtn}
          </button>
        </div>

        {/* Segmented Navigation Tabs */}
        <div
          className="mt-6 flex flex-wrap gap-1 rounded-xl border border-neutral-200 bg-white p-1 dark:border-white/10 dark:bg-[#151518]"
          role="tablist"
          aria-label="Account sections"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#212121] text-white dark:bg-[#F1641E]'
                    : 'text-neutral-600 hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB: Overview */}
        {activeTab === 'overview' && (
          <div className="mt-8 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{copy.role}</p>
                <p className="mt-2 font-display text-xl font-bold text-[#212121] dark:text-white">
                  {planDisplayName}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{copy.connectedStores}</p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#212121] dark:text-white">
                  {stores.length}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{copy.activeStores}</p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F1641E]">
                  {activeStoresCount}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{copy.memberSince}</p>
                <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-[#212121] dark:text-white">
                  {new Date(profile.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            <DailyAssistantWidget
              userId={profile.id}
              locale={locale}
              initialProgress={assistantData.initialProgress}
              assistantHref={assistantData.assistantHref}
            />

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Connected Stores Summary */}
              <div className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-7 dark:border-white/10 dark:bg-[#151518]">
                <div className="flex items-center justify-between gap-4 border-b border-neutral-200 pb-4 dark:border-white/10">
                  <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                    {copy.storesTitle}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('stores')}
                    className="text-xs font-semibold text-[#F1641E] hover:underline whitespace-nowrap shrink-0"
                  >
                    {copy.tabStores} →
                  </button>
                </div>

                {stores.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-sm font-semibold text-[#212121] dark:text-white">
                      {copy.noStoresTitle}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {copy.noStoresDesc}
                    </p>
                    <button
                      type="button"
                      onClick={openNewStoreForm}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.connectFirstStore}
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-200 dark:divide-white/10">
                    {stores.slice(0, 4).map((store) => (
                      <div
                        key={store.id}
                        className="flex items-center justify-between gap-4 py-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#212121] dark:text-white">
                            {store.store_name}
                          </p>
                          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                            {platformLabel(store.platform)}
                            {store.niche ? ` · ${store.niche}` : ''}
                            {typeof store.total_sales === 'number' && store.total_sales > 0
                              ? ` · ${store.total_sales} ${copy.storeMetrics.salesCol}`
                              : ''}
                            {typeof store.total_revenue_usd === 'number' && Number(store.total_revenue_usd) > 0
                              ? ` · ${formatMoneyFromUsd(
                                  Number(store.total_revenue_usd),
                                  geoPricing.currency,
                                  geoPricing.rate,
                                  locale
                                )}`
                              : ''}
                          </p>
                        </div>
                        <span className={`text-xs font-semibold whitespace-nowrap ${STORE_STATUS_STYLES[store.status]}`}>
                          {copy.storeStatusLabels[store.status]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Referral Link */}
              <div className="space-y-6 lg:col-span-5">
                <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
                  <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    {copy.referralLink}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-2 font-mono text-xs text-[#212121] dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-200">
                      {refLink}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyReferral}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-white/[0.06] dark:text-white whitespace-nowrap shrink-0"
                    >
                      {copiedRef ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                          {copy.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          {copy.copyLink}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <CertificateCardClient
              initialCertificate={certificateData.initialCertificate}
              completedLessons={certificateData.completedLessons}
              totalLessons={certificateData.totalLessons}
              locale={locale}
              verifyBaseUrl={certificateData.verifyBaseUrl}
              canSelfIssue={certificateData.canSelfIssue}
              certificatesReady={certificateData.certificatesReady}
            />
          </div>
        )}

        {/* TAB: My Stores */}
        {activeTab === 'stores' && (
          <div className="mt-8 space-y-6">
            {!storesTableReady && (
              <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                {copy.storesSetupNotice}
              </div>
            )}

            {storeMessage && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs font-medium ${
                  storeMessage.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
                }`}
              >
                {storeMessage.text}
              </div>
            )}

            {showStoreForm && (
              <form
                onSubmit={handleSaveStore}
                className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]"
              >
                <div className="flex items-center justify-between border-b border-neutral-200 pb-4 dark:border-white/10">
                  <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                    {editingStoreId ? copy.editStoreTitle : copy.addStoreBtn}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowStoreForm(false)}
                    aria-label={copy.cancel}
                    className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-[#212121] dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storePlatform}
                    </label>
                    <select
                      value={storeForm.platform}
                      onChange={(e) =>
                        setStoreForm((prev) => ({
                          ...prev,
                          platform: e.target.value as StorePlatform,
                        }))
                      }
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeName}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={storeForm.store_name}
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, store_name: e.target.value }))
                      }
                      placeholder={copy.storeNamePlaceholder}
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeUrl}
                    </label>
                    <input
                      type="url"
                      value={storeForm.store_url}
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, store_url: e.target.value }))
                      }
                      placeholder="https://www.etsy.com/shop/yourshop"
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeHandle}
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={storeForm.store_handle}
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, store_handle: e.target.value }))
                      }
                      placeholder="@yourshop"
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeNiche}
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={storeForm.niche}
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, niche: e.target.value }))
                      }
                      placeholder="Wall Art, Digital Planners..."
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeStatus}
                    </label>
                    <select
                      value={storeForm.status}
                      onChange={(e) =>
                        setStoreForm((prev) => ({
                          ...prev,
                          status: e.target.value as StoreStatus,
                        }))
                      }
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {copy.storeStatusLabels[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeTarget}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={geoPricing.currency === 'IDR' || geoPricing.currency === 'VND' ? 100000 : 100}
                      value={storeForm.monthly_target_idr}
                      onChange={(e) =>
                        setStoreForm((prev) => ({
                          ...prev,
                          monthly_target_idr: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeMetrics.totalSalesLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={storeForm.total_sales}
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, total_sales: e.target.value }))
                      }
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeMetrics.totalRevenueLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={geoPricing.currency === 'IDR' || geoPricing.currency === 'VND' ? 50000 : 10}
                      value={storeForm.total_revenue}
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, total_revenue: e.target.value }))
                      }
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeMetrics.activeListingsLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={storeForm.active_listings}
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, active_listings: e.target.value }))
                      }
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-[#F5F5F5]/60 p-3.5 dark:border-white/10 dark:bg-[#0E0E10]">
                    <input
                      id="show_on_leaderboard"
                      type="checkbox"
                      checked={storeForm.show_on_leaderboard}
                      onChange={(e) =>
                        setStoreForm((prev) => ({
                          ...prev,
                          show_on_leaderboard: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 rounded border-neutral-300 text-[#F1641E] focus:ring-[#F1641E]"
                    />
                    <label htmlFor="show_on_leaderboard" className="text-xs leading-relaxed">
                      <span className="block font-semibold text-[#212121] dark:text-white">
                        {copy.storeMetrics.showOnLeaderboardLabel}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-neutral-500 dark:text-neutral-400">
                        {copy.storeMetrics.showOnLeaderboardDesc}
                      </span>
                    </label>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-[#212121] dark:text-neutral-200">
                      {copy.storeNotes}
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={storeForm.notes}
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, notes: e.target.value }))
                      }
                      className="w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-3.5 py-2.5 text-sm text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={storeBusy || !storesTableReady}
                    className="rounded-xl bg-[#F1641E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                  >
                    {storeBusy ? '...' : copy.saveStore}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowStoreForm(false)}
                    className="rounded-xl border border-neutral-200 px-5 py-2.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-400 dark:border-white/15 dark:text-neutral-300 dark:hover:text-white"
                  >
                    {copy.cancel}
                  </button>
                </div>
              </form>
            )}

            <div className="rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
              <div className="flex flex-col justify-between gap-3 border-b border-neutral-200 p-6 sm:flex-row sm:items-center dark:border-white/10">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                    {copy.storesTitle}
                  </h2>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {copy.storesSubtitle}
                  </p>
                </div>
                {!showStoreForm && (
                  <button
                    type="button"
                    onClick={openNewStoreForm}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-[#F5F5F5] px-4 py-2 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-white/[0.06] dark:text-white whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.addStoreBtn}
                  </button>
                )}
              </div>

              {stores.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <Store className="mx-auto h-8 w-8 text-neutral-400" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-[#212121] dark:text-white">
                    {copy.noStoresTitle}
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-xs text-neutral-500 dark:text-neutral-400">
                    {copy.noStoresDesc}
                  </p>
                  <button
                    type="button"
                    onClick={openNewStoreForm}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {copy.connectFirstStore}
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                        <th className="px-6 py-3 font-medium">{copy.storeName}</th>
                        <th className="px-4 py-3 font-medium">{copy.storePlatform}</th>
                        <th className="px-4 py-3 text-right font-medium">{copy.storeMetrics.salesCol}</th>
                        <th className="px-4 py-3 text-right font-medium">{copy.storeMetrics.revenueCol}</th>
                        <th className="px-4 py-3 text-right font-medium">{copy.storeTarget}</th>
                        <th className="px-4 py-3 font-medium">{copy.storeStatus}</th>
                        <th className="px-6 py-3 text-right font-medium" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-white/10">
                      {stores.map((store) => (
                        <tr
                          key={store.id}
                          className="transition-colors hover:bg-neutral-50 dark:hover:bg-white/[0.03]"
                        >
                          <td className="px-6 py-4">
                            <p className="font-semibold text-[#212121] dark:text-white">
                              {store.store_name}
                            </p>
                            <p className="mt-0.5 text-neutral-500 dark:text-neutral-400">
                              {store.niche || store.store_handle || '—'}
                            </p>
                          </td>
                          <td className="px-4 py-4 text-neutral-700 dark:text-neutral-300">
                            {platformLabel(store.platform)}
                          </td>
                          <td className="px-4 py-4 text-right font-mono tabular-nums text-[#212121] dark:text-neutral-200">
                            {Number(store.total_sales ?? 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-4 text-right font-mono tabular-nums font-semibold text-[#212121] dark:text-white">
                            {formatMoneyFromUsd(
                              Number(store.total_revenue_usd ?? 0),
                              geoPricing.currency,
                              geoPricing.rate,
                              locale
                            )}
                          </td>
                          <td className="px-4 py-4 text-right font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                            {store.monthly_target_idr !== null
                              ? formatMoneyFromUsd(
                                  Number(store.monthly_target_idr) / (geoPricing.idrRate || 16200),
                                  geoPricing.currency,
                                  geoPricing.rate,
                                  locale
                                )
                              : '—'}
                          </td>
                          <td className="px-4 py-4">
                            <span className={`font-semibold whitespace-nowrap ${STORE_STATUS_STYLES[store.status]}`}>
                              {copy.storeStatusLabels[store.status]}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              {store.store_url && store.store_url.startsWith('https://') && (
                                <a
                                  href={store.store_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={copy.openStore}
                                  title={copy.openStore}
                                  className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-[#212121] dark:hover:bg-white/10 dark:hover:text-white"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditStoreForm(store)}
                                aria-label={copy.editStoreTitle}
                                className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-[#212121] dark:hover:bg-white/10 dark:hover:text-white"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {confirmDeleteId === store.id ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={storeBusy}
                                    onClick={() => handleDeleteStore(store.id)}
                                    className="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                                  >
                                    {copy.deleteBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-[11px] font-medium text-neutral-500 hover:text-[#212121] dark:hover:text-white"
                                  >
                                    {copy.cancel}
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(store.id)}
                                  aria-label={copy.deleteConfirm}
                                  className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: Profile */}
        {activeTab === 'profile' && (
          <AdvancedProfileSection
            profile={profile}
            planDisplayName={planDisplayName}
            copy={copy.advancedProfile}
            onProfileUpdated={(updated) => setProfile(updated)}
          />
        )}

        {/* TAB: Payments */}
        {activeTab === 'payments' && (
          <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
            <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
              {copy.paymentsTitle}
            </h2>

            {requests.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">
                {copy.noPayments}
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                      <th className="py-2.5 pr-4 font-medium">Plan</th>
                      <th className="py-2.5 pr-4 font-medium">Amount</th>
                      <th className="py-2.5 pr-4 font-medium">Reference</th>
                      <th className="py-2.5 pr-4 font-medium">Status</th>
                      <th className="py-2.5 text-right font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-white/10">
                    {requests.map((req) => (
                      <tr key={req.id}>
                        <td className="py-3.5 pr-4 font-semibold text-[#212121] dark:text-white">
                          {pickI18n(req.plans?.name_i18n, locale, req.plans?.slug || '')}
                        </td>
                        <td className="py-3.5 pr-4 font-mono tabular-nums text-[#212121] dark:text-neutral-200">
                          {req.amount} {req.currency}
                        </td>
                        <td className="py-3.5 pr-4 text-neutral-500 dark:text-neutral-400">
                          {req.reference_note || '—'}
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className={`font-semibold ${PAYMENT_STATUS_STYLES[req.status] || ''}`}>
                            {copy.status[req.status]}
                          </span>
                        </td>
                        <td className="py-3.5 text-right font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                          {new Date(req.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
