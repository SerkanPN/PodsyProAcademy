'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  Globe,
  Loader2,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteBlogPostAction,
  runAiSeoBlogAgentAction,
  saveBlogPostAction,
} from '@/app/admin/actions';
import type { BlogPost } from '@/lib/types';

interface AdminBlogClientProps {
  initialPosts: BlogPost[];
  tableReady: boolean;
  publicSiteUrl: string;
}

const CATEGORY_OPTIONS = [
  { value: 'guide', label: 'Rehber (Guide)' },
  { value: 'seo', label: 'Etsy SEO' },
  { value: 'niches', label: 'Niş & Trend' },
  { value: 'workflow', label: 'İş Akışı & Otomasyon' },
  { value: 'case-study', label: 'Vaka Analizi' },
  { value: 'compliance', label: 'Telif & Uyumluluk' },
  { value: 'news', label: 'Güncelleme & Haber' },
];

type LangTab = 'tr' | 'en' | 'id';

function toSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function emptyDraft() {
  const today = new Date().toISOString().slice(0, 16);
  return {
    id: undefined as string | undefined,
    slug: '',
    category: 'guide',
    cover_image_url: '',
    author_name: 'Podsy Pro Editorial Team',
    reading_minutes: 5,
    tagsText: 'etsy, dijital urun, seo',
    is_published: true,
    published_at: today,
    title_tr: '',
    title_en: '',
    title_id: '',
    excerpt_tr: '',
    excerpt_en: '',
    excerpt_id: '',
    content_tr: '',
    content_en: '',
    content_id: '',
    meta_title_tr: '',
    meta_title_en: '',
    meta_title_id: '',
    meta_description_tr: '',
    meta_description_en: '',
    meta_description_id: '',
  };
}

export function AdminBlogClient({
  initialPosts,
  tableReady,
  publicSiteUrl,
}: AdminBlogClientProps) {
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(emptyDraft());
  const [langTab, setLangTab] = useState<LangTab>('tr');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [aiFocusTopic, setAiFocusTopic] = useState('');
  const [aiCategory, setAiCategory] = useState('auto');
  const [aiPublishNow, setAiPublishNow] = useState(true);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiReport, setAiReport] = useState<{
    slug: string;
    keywords: string[];
    sources: Array<{ url: string; title?: string }>;
  } | null>(null);

  function openNew() {
    setDraft(emptyDraft());
    setLangTab('tr');
    setFeedback(null);
    setEditing(true);
  }

  function openEdit(post: BlogPost) {
    setDraft({
      id: post.id,
      slug: post.slug,
      category: post.category || 'guide',
      cover_image_url: post.cover_image_url || '',
      author_name: post.author_name || 'Podsy Pro Editorial Team',
      reading_minutes: post.reading_minutes || 5,
      tagsText: (post.tags || []).join(', '),
      is_published: post.status === 'published',
      published_at: post.published_at ? post.published_at.slice(0, 16) : new Date().toISOString().slice(0, 16),
      title_tr: post.title_i18n?.tr || '',
      title_en: post.title_i18n?.en || '',
      title_id: post.title_i18n?.id || '',
      excerpt_tr: post.excerpt_i18n?.tr || '',
      excerpt_en: post.excerpt_i18n?.en || '',
      excerpt_id: post.excerpt_i18n?.id || '',
      content_tr: post.content_i18n?.tr || '',
      content_en: post.content_i18n?.en || '',
      content_id: post.content_i18n?.id || '',
      meta_title_tr: post.meta_title_i18n?.tr || '',
      meta_title_en: post.meta_title_i18n?.en || '',
      meta_title_id: post.meta_title_i18n?.id || '',
      meta_description_tr: post.meta_desc_i18n?.tr || '',
      meta_description_en: post.meta_desc_i18n?.en || '',
      meta_description_id: post.meta_desc_i18n?.id || '',
    });
    setLangTab('tr');
    setFeedback(null);
    setEditing(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    const tags = draft.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await saveBlogPostAction({
      id: draft.id,
      slug: draft.slug || toSlug(draft.title_en || draft.title_tr),
      category: draft.category,
      cover_image_url: draft.cover_image_url,
      author_name: draft.author_name,
      reading_minutes: Number(draft.reading_minutes) || 5,
      tags,
      is_published: draft.is_published,
      published_at: draft.published_at,
      title_tr: draft.title_tr,
      title_en: draft.title_en,
      title_id: draft.title_id,
      excerpt_tr: draft.excerpt_tr,
      excerpt_en: draft.excerpt_en,
      excerpt_id: draft.excerpt_id,
      content_tr: draft.content_tr,
      content_en: draft.content_en,
      content_id: draft.content_id,
      meta_title_tr: draft.meta_title_tr,
      meta_title_en: draft.meta_title_en,
      meta_title_id: draft.meta_title_id,
      meta_description_tr: draft.meta_description_tr,
      meta_description_en: draft.meta_description_en,
      meta_description_id: draft.meta_description_id,
    });

    setBusy(false);

    if (!res.ok || !res.id || !res.slug) {
      setFeedback({ type: 'err', text: res.error || 'Yazı kaydedilemedi.' });
      return;
    }

    const updatedPost: BlogPost = {
      id: res.id,
      slug: res.slug,
      status: draft.is_published ? 'published' : 'draft',
      category: draft.category,
      cover_image_url: draft.cover_image_url.trim() || null,
      author_name: draft.author_name.trim() || 'Podsy Pro Editorial Team',
      reading_minutes: Number(draft.reading_minutes) || 5,
      tags,
      published_at: draft.is_published ? new Date(draft.published_at || Date.now()).toISOString() : null,
      title_i18n: {
        tr: draft.title_tr || draft.title_en || draft.title_id,
        en: draft.title_en || draft.title_tr || draft.title_id,
        id: draft.title_id || draft.title_en || draft.title_tr,
      },
      excerpt_i18n: {
        tr: draft.excerpt_tr,
        en: draft.excerpt_en,
        id: draft.excerpt_id,
      },
      content_i18n: {
        tr: draft.content_tr,
        en: draft.content_en,
        id: draft.content_id,
      },
      meta_title_i18n: {
        tr: draft.meta_title_tr,
        en: draft.meta_title_en,
        id: draft.meta_title_id,
      },
      meta_desc_i18n: {
        tr: draft.meta_description_tr,
        en: draft.meta_description_en,
        id: draft.meta_description_id,
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setPosts((prev) => {
      const idx = prev.findIndex((p) => p.id === res.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...prev[idx], ...updatedPost };
        return copy;
      }
      return [updatedPost, ...prev];
    });

    setEditing(false);
    setFeedback({
      type: 'ok',
      text: draft.id
        ? 'Blog yazısı ve SEO ayarları güncellendi.'
        : 'Yeni blog yazısı yayınlandı ve site haritası güncellendi.',
    });
  }

  async function handleDelete(postId: string) {
    setBusy(true);
    setFeedback(null);
    const res = await deleteBlogPostAction(postId);
    setBusy(false);
    setConfirmDeleteId(null);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Yazı silinemedi.' });
      return;
    }
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setFeedback({ type: 'ok', text: 'Blog yazısı silindi.' });
  }

  async function handleRunAiAgent() {
    setAiBusy(true);
    setFeedback(null);
    setAiReport(null);

    try {
      const res = await runAiSeoBlogAgentAction({
        focusTopic: aiFocusTopic.trim() || undefined,
        category: aiCategory,
        publishImmediately: aiPublishNow,
      });

      if (!res.ok || !res.post) {
        setFeedback({
          type: 'err',
          text: res.error || 'AI SEO ajanı içerik üretemedi.',
        });
        return;
      }

      setPosts((prev) => [res.post!, ...prev]);
      setAiFocusTopic('');
      setAiReport({
        slug: res.post.slug,
        keywords: res.keywords || [],
        sources: res.sources || [],
      });
      setFeedback({
        type: 'ok',
        text: aiPublishNow
          ? `AI SEO ajanı Google verilerini analiz ederek "/tr/blog/${res.post.slug}" makalesini 3 dilde yayınladı.`
          : `AI SEO ajanı "/tr/blog/${res.post.slug}" makalesini taslak olarak oluşturdu.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'AI ajan çalıştırılırken beklenmeyen hata oluştu.',
      });
    } finally {
      setAiBusy(false);
    }
  }

  const basePublic = publicSiteUrl.replace(/\/$/, '');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            SEO Blog Yönetimi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Günlük SEO içeriklerinizi TR / EN / ID dillerinde ekleyin, taslak olarak saklayın veya doğrudan yayınlayın. Yayınlanan her yazı otomatik olarak sitemap.xml dosyasına eklenir.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#D95314]"
        >
          <FilePlus2 className="h-4 w-4" />
          Yeni Blog Yazısı
        </button>
      </div>

      {!tableReady && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">blog_posts tablosu henüz veritabanında oluşturulmamış.</p>
            <p className="mt-0.5">
              Yeni içerik eklemek için Supabase SQL Editor ekranında{' '}
              <code className="font-mono font-semibold">0013_blog_and_affiliate_terms.sql</code>{' '}
              dosyasını çalıştırın.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Kapat">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* AI SEO Ajanı Paneli */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-5 text-white shadow-sm dark:border-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#F1641E]">
              <Sparkles className="h-3.5 w-3.5" />
              Otonom AI SEO Ajanı · Google Search Grounding
            </div>
            <h2 className="mt-1 text-base font-extrabold text-white">
              Google Verilerini Analiz Edip 3 Dilde Makale Üret
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Ajan güncel Google arama trendlerini ve anahtar kelimeleri tarar, mevcut yazılarla çakışmayan yeni bir konu seçer ve TR / EN / ID dillerinde SEO meta etiketleriyle birlikte makaleyi hazırlar. Ayrıca <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px]">/api/cron/daily-seo-blog</code> her gün 07:00 UTC&apos;de otomatik çalışır.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
            <a
              href="/llms.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono hover:border-[#F1641E]"
            >
              <Globe className="h-3 w-3 text-[#F1641E]" />
              /llms.txt
            </a>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono hover:border-[#F1641E]"
            >
              /sitemap.xml
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono hover:border-[#F1641E]"
            >
              /robots.txt
            </a>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <input
              type="text"
              value={aiFocusTopic}
              onChange={(e) => setAiFocusTopic(e.target.value)}
              disabled={aiBusy}
              placeholder="Odak konu veya keyword (boş bırakılırsa Google'dan otomatik seçer)"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-[#F1641E]"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              value={aiCategory}
              onChange={(e) => setAiCategory(e.target.value)}
              disabled={aiBusy}
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-[#F1641E]"
            >
              <option value="auto">Kategori: Otomatik Seç</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-200">
              <input
                type="checkbox"
                checked={aiPublishNow}
                onChange={(e) => setAiPublishNow(e.target.checked)}
                disabled={aiBusy}
                className="h-4 w-4 rounded accent-[#F1641E]"
              />
              Hemen Yayınla
            </label>
          </div>
          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={handleRunAiAgent}
              disabled={aiBusy || !tableReady}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#D95314] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {aiBusy ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analiz Ediliyor...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  AI ile Üret
                </>
              )}
            </button>
          </div>
        </div>

        {aiReport && (
          <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs">
            {aiReport.keywords.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-slate-300">Hedef Anahtar Kelimeler:</span>
                {aiReport.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px] text-amber-200"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
            {aiReport.sources.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                <span className="font-semibold text-slate-400">Google Arama Kaynakları:</span>
                {aiReport.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sky-300 underline-offset-2 hover:underline"
                  >
                    {src.title || src.url.replace(/^https?:\/\//, '').slice(0, 42)}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Yazı Listesi */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {posts.length === 0 ? (
          <div className="px-6 py-12 text-center text-xs text-slate-500">
            Henüz kayıtlı blog yazısı yok. Sağ üstteki &ldquo;Yeni Blog Yazısı&rdquo; butonuyla ilk SEO içeriğinizi ekleyebilirsiniz.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                <tr>
                  <th className="px-5 py-3 font-medium">Başlık &amp; Slug</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium">Yayın Tarihi</th>
                  <th className="px-4 py-3 font-medium">Durum</th>
                  <th className="px-5 py-3 text-right font-medium">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {post.title_i18n?.tr || post.title_i18n?.en || post.slug}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        /tr/blog/{post.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {post.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {post.published_at
                        ? new Date(post.published_at).toLocaleDateString('tr-TR')
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      {post.status === 'published' ? (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          Yayında
                        </span>
                      ) : (
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          Taslak
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {post.status === 'published' && (
                          <a
                            href={`${basePublic}/tr/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-300"
                          >
                            Gör
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(post)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200"
                        >
                          <Pencil className="h-3 w-3" />
                          Düzenle
                        </button>
                        {confirmDeleteId === post.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDelete(post.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                            >
                              Sil
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300"
                            >
                              İptal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(post.id)}
                            className="inline-flex items-center rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:hover:bg-rose-500/10"
                            aria-label="Sil"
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

      {/* Düzenleme / Yeni Yazı Formu Modalı */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {draft.id ? 'Blog Yazısını Düzenle' : 'Yeni SEO Blog Yazısı'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: toSlug(e.target.value) })}
                    placeholder="etsy-seo-rehberi-2026"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Kategori
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Yayın Tarihi
                  </label>
                  <input
                    type="datetime-local"
                    value={draft.published_at}
                    onChange={(e) => setDraft({ ...draft, published_at: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Kapak Görseli (HTTPS URL)
                  </label>
                  <input
                    type="url"
                    value={draft.cover_image_url}
                    onChange={(e) => setDraft({ ...draft, cover_image_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Yazar
                  </label>
                  <input
                    type="text"
                    value={draft.author_name}
                    onChange={(e) => setDraft({ ...draft, author_name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Okuma Süresi (dk)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={draft.reading_minutes}
                    onChange={(e) =>
                      setDraft({ ...draft, reading_minutes: Number(e.target.value) || 5 })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Etiketler (virgülle ayırın)
                  </label>
                  <input
                    type="text"
                    value={draft.tagsText}
                    onChange={(e) => setDraft({ ...draft, tagsText: e.target.value })}
                    placeholder="etsy, seo, wall art, dijital urun"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={draft.is_published}
                      onChange={(e) => setDraft({ ...draft, is_published: e.target.checked })}
                      className="h-4 w-4 rounded accent-[#F1641E]"
                    />
                    Yayında (herkese açık ve sitemap.xml içinde göster)
                  </label>
                </div>
              </div>

              {/* Dil Sekmeleri */}
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                  {(
                    [
                      { id: 'tr', label: 'Türkçe (TR)' },
                      { id: 'en', label: 'English (EN)' },
                      { id: 'id', label: 'Bahasa (ID)' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLangTab(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        langTab === tab.id
                          ? 'bg-[#F1641E] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                  <span className="ml-auto text-[11px] text-slate-500">
                    Başlık, ## Alt Başlık, - Liste ve **kalın** Markdown desteklenir.
                  </span>
                </div>

                {(['tr', 'en', 'id'] as const).map((lang) => {
                  if (langTab !== lang) return null;
                  const titleKey = `title_${lang}` as 'title_tr' | 'title_en' | 'title_id';
                  const excerptKey = `excerpt_${lang}` as 'excerpt_tr' | 'excerpt_en' | 'excerpt_id';
                  const contentKey = `content_${lang}` as 'content_tr' | 'content_en' | 'content_id';
                  const metaTitleKey = `meta_title_${lang}` as
                    | 'meta_title_tr'
                    | 'meta_title_en'
                    | 'meta_title_id';
                  const metaDescKey = `meta_description_${lang}` as
                    | 'meta_description_tr'
                    | 'meta_description_en'
                    | 'meta_description_id';

                  return (
                    <div key={lang} className="space-y-4">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Başlık ({lang.toUpperCase()})
                        </label>
                        <input
                          type="text"
                          value={draft[titleKey]}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft((prev) => ({
                              ...prev,
                              [titleKey]: val,
                              slug: !prev.id && !prev.slug && lang === 'tr' ? toSlug(val) : prev.slug,
                            }));
                          }}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Kısa Özet ({lang.toUpperCase()})
                        </label>
                        <textarea
                          rows={2}
                          value={draft[excerptKey]}
                          onChange={(e) => setDraft({ ...draft, [excerptKey]: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          İçerik ({lang.toUpperCase()}) — Markdown
                        </label>
                        <textarea
                          rows={10}
                          value={draft[contentKey]}
                          onChange={(e) => setDraft({ ...draft, [contentKey]: e.target.value })}
                          placeholder={'## Giriş\n\nGünlük SEO içeriğinizi buraya yazın...\n\n- Madde 1\n- Madde 2'}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs leading-relaxed outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            SEO Meta Başlık ({lang.toUpperCase()})
                          </label>
                          <input
                            type="text"
                            maxLength={80}
                            value={draft[metaTitleKey]}
                            onChange={(e) =>
                              setDraft({ ...draft, [metaTitleKey]: e.target.value })
                            }
                            placeholder="50-60 karakter önerilir"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            SEO Meta Açıklama ({lang.toUpperCase()})
                          </label>
                          <input
                            type="text"
                            maxLength={170}
                            value={draft[metaDescKey]}
                            onChange={(e) =>
                              setDraft({ ...draft, [metaDescKey]: e.target.value })
                            }
                            placeholder="120-160 karakter önerilir"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#F1641E] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                >
                  {busy ? 'Kaydediliyor...' : 'Yazıyı Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
