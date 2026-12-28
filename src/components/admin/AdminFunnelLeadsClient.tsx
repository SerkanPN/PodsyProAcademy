'use client';

import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Link2,
  MessageCircle,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import type { FunnelKind, FunnelLeadRow, FunnelLeadStatus } from '@/lib/funnel/types';
import { getSubdomainUrl } from '@/lib/config/domains';

const STATUS_OPTIONS: FunnelLeadStatus[] = [
  'new',
  'contacted',
  'approved',
  'rejected',
  'archived',
];

function normalizeWhatsAppHref(raw: string): string | null {
  const digits = raw.replace(/\D+/g, '');
  if (digits.length < 8) return null;
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

export function AdminFunnelLeadsClient({
  initialLeads,
  migrationRequired,
}: {
  initialLeads: FunnelLeadRow[];
  migrationRequired: boolean;
}) {
  const [leads, setLeads] = useState<FunnelLeadRow[]>(initialLeads);
  const [filterKind, setFilterKind] = useState<'all' | FunnelKind>('all');
  const [query, setQuery] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [invitingKey, setInvitingKey] = useState<string | null>(null);
  const [generatedInvite, setGeneratedInvite] = useState<{
    email: string;
    url: string;
    expiresAtIso: string;
  } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [manualEmail, setManualEmail] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualLocale, setManualLocale] = useState<'id' | 'tr' | 'en'>('id');
  const [manualPlan, setManualPlan] = useState('level_1');

  const counts = useMemo(() => {
    return {
      all: leads.length,
      ebook: leads.filter((l) => l.funnel_kind === 'ebook').length,
      student_apply: leads.filter((l) => l.funnel_kind === 'student_apply').length,
      highclass_waitlist: leads.filter((l) => l.funnel_kind === 'highclass_waitlist').length,
    };
  }, [leads]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((lead) => {
      if (filterKind !== 'all' && lead.funnel_kind !== filterKind) return false;
      if (!q) return true;
      return (
        lead.full_name.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.whatsapp.toLowerCase().includes(q) ||
        (lead.city || '').toLowerCase().includes(q) ||
        (lead.priority_code || '').toLowerCase().includes(q)
      );
    });
  }, [leads, filterKind, query]);

  async function handleStatusChange(id: string, status: FunnelLeadStatus) {
    setSavingId(id);
    try {
      const res = await fetch('/api/admin/funnel-leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setLeads((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status } : item))
        );
      }
    } finally {
      setSavingId(null);
    }
  }

  async function copyToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Clipboard API may be unavailable in some iframes; user can copy from input directly
    }
  }

  async function generateInvite(params: {
    key: string;
    email: string;
    fullName?: string;
    phone?: string;
    leadId?: string;
    locale?: 'id' | 'tr' | 'en';
    planSlug?: string;
  }) {
    setInvitingKey(params.key);
    setInviteError(null);
    setCopiedUrl(false);
    try {
      const res = await fetch('/api/admin/funnel-leads/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: params.email,
          fullName: params.fullName || '',
          phone: params.phone || '',
          leadId: params.leadId,
          locale: params.locale || 'id',
          planSlug: params.planSlug || 'level_1',
          markApproved: Boolean(params.leadId),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        email?: string;
        inviteUrl?: string;
        expiresAtIso?: string;
      };
      if (!res.ok || !data.inviteUrl) {
        setInviteError(data.error || 'Davet bağlantısı oluşturulamadı.');
        return;
      }

      setGeneratedInvite({
        email: data.email || params.email,
        url: data.inviteUrl,
        expiresAtIso: data.expiresAtIso || '',
      });
      if (params.leadId) {
        setLeads((prev) =>
          prev.map((item) =>
            item.id === params.leadId ? { ...item, status: 'approved' } : item
          )
        );
      }
      await copyToClipboard(data.inviteUrl);
    } catch {
      setInviteError('Bağlantı oluşturma isteği başarısız oldu.');
    } finally {
      setInvitingKey(null);
    }
  }

  async function handleManualInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualEmail.trim()) return;
    await generateInvite({
      key: 'manual',
      email: manualEmail.trim(),
      fullName: manualName.trim(),
      locale: manualLocale,
      planSlug: manualPlan,
    });
  }

  return (
    <div className="space-y-6">
      {/* Header & Quick Funnel Links */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            2027 Funnel Leads (ID)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            E-Kitap indirmeleri (form), Student Level başvuruları (join) ve High-Class Waitlist kayıtları.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <a
            href={getSubdomainUrl('form')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>form.podsy.pro</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={getSubdomainUrl('join')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Users className="h-3.5 w-3.5" />
            <span>join.podsy.pro</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={getSubdomainUrl('waitlist')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>waitlist.podsy.pro</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {migrationRequired && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          Veritabanında <code>funnel_leads</code> tablosu henüz oluşturulmamış.{' '}
          <code>supabase/migrations/0025_funnel_leads.sql</code> dosyasını Supabase SQL Editor üzerinden çalıştırdığınızda tüm yeni kayıtlar burada listelenecektir.
        </div>
      )}

      {/* Personal Invite-Only Payment Link Generator */}
      <div className="rounded-2xl border border-[#F1641E]/25 bg-white p-5 shadow-sm dark:border-[#F1641E]/35 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E]/15 text-[#F1641E]">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Kişiye Özel Ödeme Davet Linki Oluştur
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                <code>/register?plan=level_1</code> sayfasına yalnızca buradan imzalı davet linki üretilen adaylar girebilir.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleManualInviteSubmit} className="mt-4 grid gap-2.5 sm:grid-cols-12">
          <input
            type="email"
            required
            value={manualEmail}
            onChange={(e) => setManualEmail(e.target.value)}
            placeholder="Aday e-posta adresi (ornek@mail.com)"
            className="sm:col-span-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <input
            type="text"
            value={manualName}
            onChange={(e) => setManualName(e.target.value)}
            placeholder="Ad Soyad (opsiyonel)"
            className="sm:col-span-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <select
            value={manualLocale}
            onChange={(e) => setManualLocale(e.target.value as 'id' | 'tr' | 'en')}
            className="sm:col-span-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="id">ID</option>
            <option value="tr">TR</option>
            <option value="en">EN</option>
          </select>
          <select
            value={manualPlan}
            onChange={(e) => setManualPlan(e.target.value)}
            className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="level_1">Student (level_1)</option>
            <option value="level_2">Master (level_2)</option>
            <option value="level_3">PhD (level_3)</option>
          </select>
          <button
            type="submit"
            disabled={invitingKey === 'manual'}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-50"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>{invitingKey === 'manual' ? '...' : 'Link Üret'}</span>
          </button>
        </form>

        {inviteError && (
          <p className="mt-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            {inviteError}
          </p>
        )}

        {generatedInvite && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              <span>
                Kişisel ödeme linki hazır: <strong>{generatedInvite.email}</strong>
              </span>
              {generatedInvite.expiresAtIso && (
                <span className="font-mono opacity-80">
                  Son geçerlilik:{' '}
                  {new Date(generatedInvite.expiresAtIso).toLocaleDateString('tr-TR')}
                </span>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={generatedInvite.url}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-800 dark:border-emerald-500/40 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => copyToClipboard(generatedInvite.url)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedUrl ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all' as const, label: `Tümü (${counts.all})` },
            { key: 'ebook' as const, label: `E-Book PDF (${counts.ebook})` },
            { key: 'student_apply' as const, label: `Student Level (${counts.student_apply})` },
            {
              key: 'highclass_waitlist' as const,
              label: `High-Class Waitlist (${counts.highclass_waitlist})`,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterKind(tab.key)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                filterKind === tab.key
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="İsim, e-posta, şehir, kod..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Leads List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Henüz bu filtrede kayıt bulunmuyor.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Tarih / Kaynak</th>
                <th className="px-4 py-3">Kişi &amp; İletişim</th>
                <th className="px-4 py-3">Detaylar</th>
                <th className="px-4 py-3">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((lead) => {
                const waHref = normalizeWhatsAppHref(lead.whatsapp);
                return (
                  <tr key={lead.id} className="align-top">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          lead.funnel_kind === 'student_apply'
                            ? 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300'
                            : lead.funnel_kind === 'highclass_waitlist'
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                        }`}
                      >
                        {lead.funnel_kind === 'student_apply'
                          ? 'Student Level'
                          : lead.funnel_kind === 'highclass_waitlist'
                          ? 'High-Class'
                          : 'E-Book PDF'}
                      </span>
                      <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                        {new Date(lead.created_at).toLocaleString('tr-TR', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </div>
                      {lead.priority_code && (
                        <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          {lead.priority_code}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {lead.full_name}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">{lead.email}</div>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-mono text-slate-500">{lead.whatsapp}</span>
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                          >
                            <MessageCircle className="h-3 w-3" />
                            WA
                          </a>
                        )}
                      </div>
                      {lead.city && (
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Şehir: {lead.city}
                        </div>
                      )}
                    </td>

                    <td className="max-w-md px-4 py-3.5 space-y-1 text-slate-700 dark:text-slate-300">
                      {lead.profession && (
                        <div>
                          <strong className="text-slate-500">Meslek:</strong> {lead.profession}
                        </div>
                      )}
                      {lead.experience_level && (
                        <div>
                          <strong className="text-slate-500">Deneyim:</strong>{' '}
                          {lead.experience_level} ·{' '}
                          <strong className="text-slate-500">Cihaz:</strong> {lead.device_type} ·{' '}
                          <strong className="text-slate-500">Rutin:</strong> {lead.daily_commitment}
                        </div>
                      )}
                      {lead.motivation && (
                        <p className="rounded-lg bg-slate-50 p-2 text-[11px] leading-relaxed dark:bg-slate-800/70">
                          {lead.motivation}
                        </p>
                      )}
                      {lead.seller_profile && (
                        <div>
                          <strong className="text-slate-500">Profil:</strong> {lead.seller_profile}
                        </div>
                      )}
                      {lead.marketplaces && lead.marketplaces.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {lead.marketplaces.map((mp) => (
                            <span
                              key={mp}
                              className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-slate-800"
                            >
                              {mp}
                            </span>
                          ))}
                        </div>
                      )}
                      {lead.biggest_challenge && (
                        <p className="rounded-lg bg-slate-50 p-2 text-[11px] leading-relaxed dark:bg-slate-800/70">
                          {lead.biggest_challenge}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex flex-col gap-2">
                        <select
                          value={lead.status}
                          disabled={savingId === lead.id}
                          onChange={(e) =>
                            handleStatusChange(lead.id, e.target.value as FunnelLeadStatus)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={invitingKey === lead.id}
                          onClick={() =>
                            generateInvite({
                              key: lead.id,
                              email: lead.email,
                              fullName: lead.full_name,
                              phone: lead.whatsapp,
                              leadId: lead.id,
                              locale: 'id',
                              planSlug: 'level_1',
                            })
                          }
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#F1641E] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                        >
                          <Link2 className="h-3 w-3" />
                          <span>{invitingKey === lead.id ? '...' : 'Ödeme Linki'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
