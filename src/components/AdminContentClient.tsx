'use client';

import { useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  deleteAffiliateLinkAction,
  deleteTemplateAction,
  saveAffiliateLinkAction,
  saveTemplateAction,
} from '@/app/admin/actions';
import { pickI18n, type AffiliateLink, type TemplateItem, type UserRole } from '@/lib/types';

const ROLE_OPTIONS: UserRole[] = ['level_1', 'level_2', 'level_3', 'tools_only', 'admin'];

export function AdminContentClient({
  initialTemplates,
  initialLinks,
}: {
  initialTemplates: TemplateItem[];
  initialLinks: AffiliateLink[];
}) {
  const [tab, setTab] = useState<'templates' | 'links'>('templates');
  const [templates, setTemplates] = useState<TemplateItem[]>(initialTemplates);
  const [links, setLinks] = useState<AffiliateLink[]>(initialLinks);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [tplForm, setTplForm] = useState<{
    id?: string;
    slug: string;
    title_tr: string;
    title_en: string;
    title_id: string;
    desc_tr: string;
    desc_en: string;
    desc_id: string;
    preview_image_path: string;
    storage_file_path: string;
    category: string;
    sort_order: string;
    is_published: boolean;
    required_role: UserRole[];
  } | null>(null);

  const [linkForm, setLinkForm] = useState<{
    id?: string;
    slug: string;
    title: string;
    desc_tr: string;
    desc_en: string;
    desc_id: string;
    target_url: string;
    category: string;
    sort_order: string;
    is_active: boolean;
  } | null>(null);

  async function handleSaveTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tplForm) return;
    setBusy(true);
    setFeedback(null);
    const res = await saveTemplateAction({
      ...tplForm,
      sort_order: Number(tplForm.sort_order) || 0,
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Şablon kaydedilemedi.' });
      return;
    }
    const item: TemplateItem = {
      id: tplForm.id || res.id || `tpl-${Date.now()}`,
      slug: tplForm.slug.trim().toLowerCase(),
      title_i18n: {
        tr: tplForm.title_tr || tplForm.title_en,
        en: tplForm.title_en || tplForm.title_tr,
        id: tplForm.title_id || tplForm.title_en,
      },
      description_i18n: { tr: tplForm.desc_tr, en: tplForm.desc_en, id: tplForm.desc_id },
      preview_image_path: tplForm.preview_image_path || null,
      storage_file_path: tplForm.storage_file_path,
      category: tplForm.category || 'general',
      sort_order: Number(tplForm.sort_order) || 0,
      is_published: tplForm.is_published,
      required_role: tplForm.required_role,
    };
    setTemplates((prev) =>
      (tplForm.id ? prev.map((t) => (t.id === tplForm.id ? item : t)) : [...prev, item]).sort(
        (a, b) => a.sort_order - b.sort_order
      )
    );
    setTplForm(null);
    setFeedback({ type: 'ok', text: 'Şablon kaydedildi.' });
  }

  async function handleDeleteTemplate(id: string) {
    setBusy(true);
    const res = await deleteTemplateAction(id);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Silinemedi.' });
      return;
    }
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    setConfirmDeleteId(null);
    setFeedback({ type: 'ok', text: 'Şablon silindi.' });
  }

  async function handleSaveLink(e: React.FormEvent) {
    e.preventDefault();
    if (!linkForm) return;
    setBusy(true);
    setFeedback(null);
    const res = await saveAffiliateLinkAction({
      ...linkForm,
      sort_order: Number(linkForm.sort_order) || 0,
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Bağlantı kaydedilemedi.' });
      return;
    }
    const item: AffiliateLink = {
      id: linkForm.id || res.id || `lnk-${Date.now()}`,
      slug: linkForm.slug.trim().toLowerCase(),
      title: linkForm.title,
      description_i18n: { tr: linkForm.desc_tr, en: linkForm.desc_en, id: linkForm.desc_id },
      target_url: linkForm.target_url,
      category: linkForm.category || 'partner',
      sort_order: Number(linkForm.sort_order) || 0,
      is_active: linkForm.is_active,
    };
    setLinks((prev) =>
      (linkForm.id ? prev.map((l) => (l.id === linkForm.id ? item : l)) : [...prev, item]).sort(
        (a, b) => a.sort_order - b.sort_order
      )
    );
    setLinkForm(null);
    setFeedback({ type: 'ok', text: 'Partner bağlantısı kaydedildi.' });
  }

  async function handleDeleteLink(id: string) {
    setBusy(true);
    const res = await deleteAffiliateLinkAction(id);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Silinemedi.' });
      return;
    }
    setLinks((prev) => prev.filter((l) => l.id !== id));
    setConfirmDeleteId(null);
    setFeedback({ type: 'ok', text: 'Partner bağlantısı silindi.' });
  }

  function toggleRole(role: UserRole) {
    if (!tplForm) return;
    const has = tplForm.required_role.includes(role);
    setTplForm({
      ...tplForm,
      required_role: has
        ? tplForm.required_role.filter((r) => r !== role)
        : [...tplForm.required_role, role],
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Şablon Kataloğu & Partner Bağlantıları
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            templates.podsy.pro ve partners.podsy.pro üzerinde gösterilen içerikleri yönetin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            if (tab === 'templates') {
              setTplForm({
                slug: '',
                title_tr: '',
                title_en: '',
                title_id: '',
                desc_tr: '',
                desc_en: '',
                desc_id: '',
                preview_image_path: '',
                storage_file_path: '',
                category: 'general',
                sort_order: '0',
                is_published: true,
                required_role: ['level_1', 'level_2', 'admin'],
              });
            } else {
              setLinkForm({
                slug: '',
                title: '',
                desc_tr: '',
                desc_en: '',
                desc_id: '',
                target_url: 'https://',
                category: 'partner',
                sort_order: '0',
                is_active: true,
              });
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D95314] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          {tab === 'templates' ? 'Yeni Şablon' : 'Yeni Partner Bağlantısı'}
        </button>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setTab('templates');
            setTplForm(null);
            setLinkForm(null);
          }}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            tab === 'templates'
              ? 'bg-[#212121] text-white dark:bg-[#F1641E]'
              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          Şablonlar ({templates.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('links');
            setTplForm(null);
            setLinkForm(null);
          }}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            tab === 'links'
              ? 'bg-[#212121] text-white dark:bg-[#F1641E]'
              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          Partner Bağlantıları ({links.length})
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {tab === 'templates' && tplForm && (
        <form
          onSubmit={handleSaveTemplate}
          className="space-y-4 rounded-2xl border border-[#F1641E]/40 bg-white p-6 dark:border-[#F1641E]/30 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="text-base font-bold">{tplForm.id ? 'Şablonu Düzenle' : 'Yeni Şablon'}</h2>
            <button type="button" onClick={() => setTplForm(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="slug"
              value={tplForm.slug}
              onChange={(e) => setTplForm({ ...tplForm, slug: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              placeholder="Kategori (örn: etsy, wall-art)"
              value={tplForm.category}
              onChange={(e) => setTplForm({ ...tplForm, category: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              type="number"
              placeholder="Sıralama"
              value={tplForm.sort_order}
              onChange={(e) => setTplForm({ ...tplForm, sort_order: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Başlık (TR)"
              value={tplForm.title_tr}
              onChange={(e) => setTplForm({ ...tplForm, title_tr: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              placeholder="Başlık (EN)"
              value={tplForm.title_en}
              onChange={(e) => setTplForm({ ...tplForm, title_en: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              placeholder="Başlık (ID)"
              value={tplForm.title_id}
              onChange={(e) => setTplForm({ ...tplForm, title_id: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <textarea
              rows={2}
              placeholder="Açıklama (TR)"
              value={tplForm.desc_tr}
              onChange={(e) => setTplForm({ ...tplForm, desc_tr: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <textarea
              rows={2}
              placeholder="Açıklama (EN)"
              value={tplForm.desc_en}
              onChange={(e) => setTplForm({ ...tplForm, desc_en: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <textarea
              rows={2}
              placeholder="Açıklama (ID)"
              value={tplForm.desc_id}
              onChange={(e) => setTplForm({ ...tplForm, desc_id: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Depolama dosya yolu (örn: templates/planner.zip)"
              value={tplForm.storage_file_path}
              onChange={(e) => setTplForm({ ...tplForm, storage_file_path: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              placeholder="Önizleme görsel URL (opsiyonel HTTPS)"
              value={tplForm.preview_image_path}
              onChange={(e) => setTplForm({ ...tplForm, preview_image_path: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-semibold">Erişim Yetkileri:</span>
            {ROLE_OPTIONS.map((role) => (
              <label key={role} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={tplForm.required_role.includes(role)}
                  onChange={() => toggleRole(role)}
                />
                {role}
              </label>
            ))}
            <label className="ml-auto flex items-center gap-1.5 font-semibold">
              <input
                type="checkbox"
                checked={tplForm.is_published}
                onChange={(e) => setTplForm({ ...tplForm, is_published: e.target.checked })}
              />
              Yayında
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
          >
            {busy ? 'Kaydediliyor...' : 'Şablonu Kaydet'}
          </button>
        </form>
      )}

      {tab === 'links' && linkForm && (
        <form
          onSubmit={handleSaveLink}
          className="space-y-4 rounded-2xl border border-[#F1641E]/40 bg-white p-6 dark:border-[#F1641E]/30 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="text-base font-bold">
              {linkForm.id ? 'Partner Bağlantısını Düzenle' : 'Yeni Partner Bağlantısı'}
            </h2>
            <button type="button" onClick={() => setLinkForm(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="slug"
              value={linkForm.slug}
              onChange={(e) => setLinkForm({ ...linkForm, slug: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              required
              placeholder="Başlık (örn: Printify)"
              value={linkForm.title}
              onChange={(e) => setLinkForm({ ...linkForm, title: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              placeholder="Kategori"
              value={linkForm.category}
              onChange={(e) => setLinkForm({ ...linkForm, category: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              type="url"
              placeholder="https://partner.example.com"
              value={linkForm.target_url}
              onChange={(e) => setLinkForm({ ...linkForm, target_url: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs sm:col-span-2 dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              type="number"
              placeholder="Sıralama"
              value={linkForm.sort_order}
              onChange={(e) => setLinkForm({ ...linkForm, sort_order: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <textarea
              rows={2}
              placeholder="Açıklama (TR)"
              value={linkForm.desc_tr}
              onChange={(e) => setLinkForm({ ...linkForm, desc_tr: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <textarea
              rows={2}
              placeholder="Açıklama (EN)"
              value={linkForm.desc_en}
              onChange={(e) => setLinkForm({ ...linkForm, desc_en: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <textarea
              rows={2}
              placeholder="Açıklama (ID)"
              value={linkForm.desc_id}
              onChange={(e) => setLinkForm({ ...linkForm, desc_id: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={linkForm.is_active}
              onChange={(e) => setLinkForm({ ...linkForm, is_active: e.target.checked })}
            />
            Aktif
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
          >
            {busy ? 'Kaydediliyor...' : 'Bağlantıyı Kaydet'}
          </button>
        </form>
      )}

      {/* List */}
      {tab === 'templates' ? (
        <div className="space-y-2.5">
          {templates.map((t) => (
            <div
              key={t.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {t.category}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      t.is_published
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {t.is_published ? 'Yayında' : 'Taslak'}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {pickI18n(t.title_i18n, 'tr', t.slug)}
                </p>
                <p className="font-mono text-[11px] text-slate-500">{t.storage_file_path}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setTplForm({
                      id: t.id,
                      slug: t.slug,
                      title_tr: t.title_i18n?.tr || '',
                      title_en: t.title_i18n?.en || '',
                      title_id: t.title_i18n?.id || '',
                      desc_tr: t.description_i18n?.tr || '',
                      desc_en: t.description_i18n?.en || '',
                      desc_id: t.description_i18n?.id || '',
                      preview_image_path: t.preview_image_path || '',
                      storage_file_path: t.storage_file_path,
                      category: t.category,
                      sort_order: String(t.sort_order ?? 0),
                      is_published: t.is_published,
                      required_role: t.required_role || ['level_1', 'level_2', 'admin'],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:border-[#F1641E] dark:border-slate-700"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Düzenle
                </button>
                {confirmDeleteId === t.id ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteTemplate(t.id)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Sil
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-[11px] text-slate-500"
                    >
                      İptal
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(t.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {templates.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700">
              Henüz şablon eklenmemiş.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {links.map((l) => (
            <div
              key={l.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {l.category}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      l.is_active
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {l.is_active ? 'Aktif' : 'Pasif'}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {l.title}
                </p>
                <a
                  href={l.target_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {l.target_url}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLinkForm({
                      id: l.id,
                      slug: l.slug,
                      title: l.title,
                      desc_tr: l.description_i18n?.tr || '',
                      desc_en: l.description_i18n?.en || '',
                      desc_id: l.description_i18n?.id || '',
                      target_url: l.target_url,
                      category: l.category,
                      sort_order: String(l.sort_order ?? 0),
                      is_active: l.is_active,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:border-[#F1641E] dark:border-slate-700"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Düzenle
                </button>
                {confirmDeleteId === l.id ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteLink(l.id)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Sil
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-[11px] text-slate-500"
                    >
                      İptal
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(l.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {links.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700">
              Henüz partner bağlantısı eklenmemiş.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
