'use client';

import { useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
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
