'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  Edit3,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  Rocket,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { UserDesignItem, UserDesignStatus } from '@/lib/etsy/designs';

interface EtsyMyDesignsPanelProps {
  locale: EtsyCopyLocale;
  refreshTrigger?: number;
  activeDesignId?: string | null;
  onLoadDesign: (design: UserDesignItem, target: 'studio' | 'mockup' | 'listing') => void;
}

const COPY: Record<
  EtsyCopyLocale,
  {
    heading: string;
    subtitle: string;
    searchPlaceholder: string;
    all: string;
    draft: string;
    published: string;
    archived: string;
    flagged: string;
    refresh: string;
    empty: string;
    notReady: string;
    loadMockup: string;
    loadListing: string;
    loadStudio: string;
    editBtn: string;
    deleteBtn: string;
    confirmDelete: string;
    cancel: string;
    save: string;
    saving: string;
    savedOk: string;
    modalTitle: string;
    titleLabel: string;
    nicheLabel: string;
    tagsLabel: string;
    descriptionLabel: string;
    priceLabel: string;
    quantityLabel: string;
    typeLabel: string;
    typeDigital: string;
    typePhysical: string;
    artworkPreview: string;
    mockupPreview: string;
    noImage: string;
    activeBadge: string;
    revision: string;
    etsyOpen: string;
    adminNoteLabel: string;
    loadErr: string;
    saveErr: string;
  }
> = {
  tr: {
    heading: 'Kayıtlı Tasarımlarım',
    subtitle:
      'Ürettiğiniz tüm tasarımlar, mock-up görselleri, başlıklar, etiketler ve açıklamalar hesabınızda saklanır; aylar sonra bile bulup güncelleyebilirsiniz.',
    searchPlaceholder: 'Başlık, niş veya açıklamada ara...',
    all: 'Tümü',
    draft: 'Taslak',
    published: 'Yayınlandı',
    archived: 'Arşiv',
    flagged: 'İncelemede',
    refresh: 'Yenile',
    empty: 'Henüz kayıtlı tasarımınız yok. Stüdyodan görsel yakaladığınızda, mock-up kaydettiğinizde veya ilan oluşturduğunuzda otomatik olarak buraya kaydedilir.',
    notReady: 'Tasarım arşivi veritabanı tablosu henüz aktif değil. Yönetici kurulumu tamamlandığında tüm tasarımlarınız otomatik olarak burada listelenir.',
    loadMockup: 'Mock-up',
    loadListing: 'İlanı Aç',
    loadStudio: 'Stüdyo',
    editBtn: 'Düzenle',
    deleteBtn: 'Sil',
    confirmDelete: 'Emin misin?',
    cancel: 'Vazgeç',
    save: 'Değişiklikleri Kaydet',
    saving: 'Kaydediliyor...',
    savedOk: 'Tasarım güncellendi.',
    modalTitle: 'Tasarım Bilgilerini Güncelle',
    titleLabel: 'Başlık',
    nicheLabel: 'Niş / Konu',
    tagsLabel: 'Etiketler (virgülle)',
    descriptionLabel: 'Açıklama',
    priceLabel: 'Fiyat (USD)',
    quantityLabel: 'Stok',
    typeLabel: 'Ürün Tipi',
    typeDigital: 'Dijital İndirme',
    typePhysical: 'Fiziksel / POD',
    artworkPreview: 'Ana Tasarım',
    mockupPreview: 'Mock-up Görseli',
    noImage: 'Görsel yok',
    activeBadge: 'Aktif',
    revision: 'Rev',
    etsyOpen: "Etsy'de Aç",
    adminNoteLabel: 'Moderatör Notu',
    loadErr: 'Kayıtlı tasarımlar yüklenemedi.',
    saveErr: 'Güncelleme kaydedilemedi.',
  },
  en: {
    heading: 'My Saved Designs',
    subtitle:
      'All your artwork, mockups, titles, tags, and descriptions are saved to your account so you can find and update them months later.',
    searchPlaceholder: 'Search title, niche, or description...',
    all: 'All',
    draft: 'Draft',
    published: 'Published',
    archived: 'Archived',
    flagged: 'In Review',
    refresh: 'Refresh',
    empty: 'No saved designs yet. Whenever you capture artwork, save a mockup, or publish a listing, it is automatically stored here.',
    notReady: 'The design archive table is not initialized yet. Once enabled, all saved designs will appear here.',
    loadMockup: 'Mockup',
    loadListing: 'Listing',
    loadStudio: 'Studio',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    confirmDelete: 'Confirm?',
    cancel: 'Cancel',
    save: 'Save Changes',
    saving: 'Saving...',
    savedOk: 'Design updated.',
    modalTitle: 'Update Saved Design',
    titleLabel: 'Title',
    nicheLabel: 'Niche',
    tagsLabel: 'Tags (comma-separated)',
    descriptionLabel: 'Description',
    priceLabel: 'Price (USD)',
    quantityLabel: 'Quantity',
    typeLabel: 'Listing Type',
    typeDigital: 'Digital Download',
    typePhysical: 'Physical / POD',
    artworkPreview: 'Artwork',
    mockupPreview: 'Mockup',
    noImage: 'No image',
    activeBadge: 'Loaded',
    revision: 'Rev',
    etsyOpen: 'Open on Etsy',
    adminNoteLabel: 'Review Note',
    loadErr: 'Could not load saved designs.',
    saveErr: 'Could not save changes.',
  },
  id: {
    heading: 'Desain Tersimpan Saya',
    subtitle:
      'Semua karya, mockup, judul, tag, dan deskripsi tersimpan di akun Anda sehingga mudah dicari dan diperbarui kapan saja.',
    searchPlaceholder: 'Cari judul, niche, atau deskripsi...',
    all: 'Semua',
    draft: 'Draf',
    published: 'Terbit',
    archived: 'Arsip',
    flagged: 'Ditinjau',
    refresh: 'Segarkan',
    empty: 'Belum ada desain tersimpan. Saat Anda menyimpan karya, mockup, atau menerbitkan listing, otomatis tersimpan di sini.',
    notReady: 'Tabel arsip desain belum diaktifkan.',
    loadMockup: 'Mockup',
    loadListing: 'Listing',
    loadStudio: 'Studio',
    editBtn: 'Edit',
    deleteBtn: 'Hapus',
    confirmDelete: 'Yakin?',
    cancel: 'Batal',
    save: 'Simpan Perubahan',
    saving: 'Menyimpan...',
    savedOk: 'Desain diperbarui.',
    modalTitle: 'Perbarui Desain Tersimpan',
    titleLabel: 'Judul',
    nicheLabel: 'Niche',
    tagsLabel: 'Tag (pisahkan koma)',
    descriptionLabel: 'Deskripsi',
    priceLabel: 'Harga (USD)',
    quantityLabel: 'Stok',
    typeLabel: 'Tipe Produk',
    typeDigital: 'Unduhan Digital',
    typePhysical: 'Fisik / POD',
    artworkPreview: 'Karya Asli',
    mockupPreview: 'Mockup',
    noImage: 'Tidak ada gambar',
    activeBadge: 'Aktif',
    revision: 'Rev',
    etsyOpen: 'Buka di Etsy',
    adminNoteLabel: 'Catatan Tinjauan',
    loadErr: 'Gagal memuat desain.',
    saveErr: 'Gagal menyimpan perubahan.',
  },
};

function safeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function formatDate(iso: string, locale: EtsyCopyLocale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const map: Record<EtsyCopyLocale, string> = { tr: 'tr-TR', en: 'en-US', id: 'id-ID' };
  return d.toLocaleDateString(map[locale], { day: '2-digit', month: 'short', year: 'numeric' });
}

const STATUS_STYLE: Record<UserDesignStatus, string> = {
  draft: 'bg-neutral-100 text-neutral-700 dark:bg-white/10 dark:text-neutral-200',
  published: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  archived: 'bg-slate-100 text-slate-600 dark:bg-slate-700/40 dark:text-slate-300',
  flagged: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
};

export function EtsyMyDesignsPanel({
  locale,
  refreshTrigger = 0,
  activeDesignId,
  onLoadDesign,
}: EtsyMyDesignsPanelProps) {
  const c = COPY[locale];
  const [designs, setDesigns] = useState<UserDesignItem[]>([]);
  const [ready, setReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQ, setSearchQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Quick edit modal state
  const [editing, setEditing] = useState<UserDesignItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNiche, setEditNiche] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPrice, setEditPrice] = useState('9.9');
  const [editQty, setEditQty] = useState('99');
  const [editType, setEditType] = useState<'download' | 'physical'>('download');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editStatusMsg, setEditStatusMsg] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const loadDesigns = useCallback(
    async (q: string, st: string) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        if (st && st !== 'all') params.set('status', st);
        const res = await fetch(`/api/etsy/designs?${params.toString()}`, {
          cache: 'no-store',
        });
        const json = (await res.json()) as {
          ready?: boolean;
          designs?: UserDesignItem[];
          error?: string;
        };
        if (!res.ok) {
          setErrorMsg(json.error || c.loadErr);
          return;
        }
        setReady(json.ready !== false);
        setDesigns(json.designs || []);
      } catch {
        setErrorMsg(c.loadErr);
      } finally {
        setLoading(false);
      }
    },
    [c.loadErr]
  );

  useEffect(() => {
    void loadDesigns(searchQ, statusFilter);
  }, [refreshTrigger, statusFilter, loadDesigns]);

  function openEditModal(item: UserDesignItem) {
    setEditing(item);
    setEditTitle(item.title || '');
    setEditNiche(item.niche || '');
    setEditTags(Array.isArray(item.tags) ? item.tags.join(', ') : '');
    setEditDesc(item.description || '');
    setEditPrice(String(item.price_usd ?? 0));
    setEditQty(String(item.quantity ?? 99));
    setEditType(item.listing_type === 'physical' ? 'physical' : 'download');
    setEditStatusMsg(null);
    setEditError(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setEditError(null);
    setEditStatusMsg(null);
    try {
      const tags = editTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20);
      const res = await fetch(`/api/etsy/designs/${encodeURIComponent(editing.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle.trim(),
          niche: editNiche.trim() || null,
          tags,
          description: editDesc,
          price_usd: Math.max(0, Number(editPrice) || 0),
          quantity: Math.max(0, Math.round(Number(editQty) || 0)),
          listing_type: editType,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; design?: UserDesignItem; error?: string };
      if (!res.ok || !json.design) {
        setEditError(json.error || c.saveErr);
        return;
      }
      setDesigns((prev) => prev.map((d) => (d.id === json.design!.id ? json.design! : d)));
      setEditing(json.design);
      setEditStatusMsg(c.savedOk);
    } catch {
      setEditError(c.saveErr);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/etsy/designs/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDesigns((prev) => prev.filter((d) => d.id !== id));
        setConfirmDeleteId(null);
      }
    } catch {
      setErrorMsg(c.saveErr);
    }
  }

  const statusLabel = (st: UserDesignStatus) => {
    if (st === 'published') return c.published;
    if (st === 'archived') return c.archived;
    if (st === 'flagged') return c.flagged;
    return c.draft;
  };

  return (
    <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#212121] dark:text-white">
            <FolderOpen className="h-4.5 w-4.5 text-[#F1641E]" />
            <span>{c.heading}</span>
            <span className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-bold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
              {designs.length}
            </span>
          </h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{c.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => void loadDesigns(searchQ, statusFilter)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-60 dark:border-white/10 dark:text-neutral-200"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{c.refresh}</span>
        </button>
      </div>

      {!ready && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{c.notReady}</span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'draft', 'published', 'archived', 'flagged'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-[#F1641E] dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-300'
              }`}
            >
              {st === 'all' ? c.all : statusLabel(st)}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadDesigns(searchQ, statusFilter);
          }}
          className="relative flex items-center gap-2"
        >
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-neutral-400" />
          <input
            type="search"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder={c.searchPlaceholder}
            className="w-56 rounded-full border border-neutral-200 bg-neutral-50 py-1.5 pr-3 pl-8 text-xs text-[#212121] focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:bg-[#1A1A1E]"
          />
        </form>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-48 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100 dark:border-white/10 dark:bg-white/[0.04]"
            />
          ))}
        </div>
      ) : designs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-xs text-neutral-500 dark:border-white/15 dark:text-neutral-400">
          {c.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {designs.map((item) => {
            const thumb = item.mockup_image_url || item.design_image_url;
            const isActive = activeDesignId === item.id;
            const etsyHref = safeExternalUrl(item.etsy_listing_url);
            return (
              <div
                key={item.id}
                className={`flex flex-col overflow-hidden rounded-xl border bg-white transition dark:bg-[#111113] ${
                  isActive
                    ? 'border-[#F1641E] ring-1 ring-[#F1641E]/40'
                    : 'border-neutral-200 hover:border-neutral-300 dark:border-white/10 dark:hover:border-white/20'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100 dark:bg-white/[0.04]">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-neutral-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold shadow-sm ${
                        STATUS_STYLE[item.status]
                      }`}
                    >
                      {statusLabel(item.status)}
                    </span>
                    {isActive && (
                      <span className="rounded-md bg-[#F1641E] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                        {c.activeBadge}
                      </span>
                    )}
                  </div>
                  <span className="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                    {c.revision} {item.revision_count}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2 p-3.5">
                  <div className="min-w-0">
                    <h3 className="truncate text-xs font-bold text-[#212121] dark:text-white">
                      {item.title || 'Adsız Tasarım'}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span className="font-mono font-semibold text-neutral-700 dark:text-neutral-200">
                        ${Number(item.price_usd || 0).toFixed(2)}
                      </span>
                      <span>·</span>
                      <span>{Array.isArray(item.tags) ? item.tags.length : 0} tag</span>
                      <span>·</span>
                      <span>{formatDate(item.updated_at, locale)}</span>
                    </div>
                    {item.tool_slug && (
                      <p className="mt-1 truncate font-mono text-[10px] text-[#F1641E]">
                        {item.tool_slug}
                      </p>
                    )}
                  </div>

                  {item.description && (
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                      {item.description}
                    </p>
                  )}

                  {item.admin_note && item.status === 'flagged' && (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                      <strong>{c.adminNoteLabel}:</strong> {item.admin_note}
                    </div>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
                    <button
                      type="button"
                      onClick={() => onLoadDesign(item, 'listing')}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#F1641E] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#D95314]"
                    >
                      <Rocket className="h-3 w-3" />
                      <span>{c.loadListing}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadDesign(item, 'mockup')}
                      className="inline-flex items-center justify-center rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                    >
                      {c.loadMockup}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title={c.editBtn}
                      className="inline-flex items-center justify-center rounded-lg border border-neutral-200 p-1.5 text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {etsyHref && (
                      <a
                        href={etsyHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={c.etsyOpen}
                        className="inline-flex items-center justify-center rounded-lg border border-neutral-200 p-1.5 text-emerald-600 hover:border-emerald-500 dark:border-white/10"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          className="rounded-lg bg-rose-600 px-2 py-1 text-[10px] font-bold text-white"
                        >
                          {c.confirmDelete}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-neutral-200 px-2 py-1 text-[10px] font-semibold text-neutral-600 dark:border-white/10 dark:text-neutral-300"
                        >
                          {c.cancel}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        title={c.deleteBtn}
                        className="inline-flex items-center justify-center rounded-lg border border-neutral-200 p-1.5 text-neutral-500 hover:border-rose-400 hover:text-rose-600 dark:border-white/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Update Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setEditing(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#151518]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5 dark:border-white/10">
              <div>
                <h3 className="font-display text-sm font-bold text-[#212121] dark:text-white">
                  {c.modalTitle}
                </h3>
                <p className="font-mono text-[11px] text-neutral-500">
                  {c.revision} {editing.revision_count} · {formatDate(editing.updated_at, locale)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500 hover:text-neutral-900 dark:border-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-neutral-200 p-2.5 dark:border-white/10">
                  <p className="mb-1.5 text-[10px] font-bold uppercase text-neutral-500">
                    {c.artworkPreview}
                  </p>
                  {editing.design_image_url ? (
                    <img
                      src={editing.design_image_url}
                      alt={editing.title}
                      className="h-40 w-full rounded-lg bg-neutral-50 object-contain dark:bg-black/30"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center rounded-lg bg-neutral-100 text-neutral-400 dark:bg-white/[0.04]">
                      {c.noImage}
                    </div>
                  )}
                </div>
                <div className="rounded-xl border border-neutral-200 p-2.5 dark:border-white/10">
                  <p className="mb-1.5 text-[10px] font-bold uppercase text-neutral-500">
                    {c.mockupPreview}
                  </p>
                  {editing.mockup_image_url ? (
                    <img
                      src={editing.mockup_image_url}
                      alt={editing.title}
                      className="h-40 w-full rounded-lg bg-neutral-50 object-contain dark:bg-black/30"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center rounded-lg bg-neutral-100 text-neutral-400 dark:bg-white/[0.04]">
                      {c.noImage}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                    {c.titleLabel}
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                    {c.nicheLabel}
                  </label>
                  <input
                    type="text"
                    value={editNiche}
                    onChange={(e) => setEditNiche(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                  {c.tagsLabel}
                </label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                  {c.descriptionLabel}
                </label>
                <textarea
                  rows={6}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs leading-relaxed dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                    {c.priceLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                    {c.quantityLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editQty}
                    onChange={(e) => setEditQty(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                    {c.typeLabel}
                  </label>
                  <select
                    value={editType}
                    onChange={(e) =>
                      setEditType(e.target.value === 'physical' ? 'physical' : 'download')
                    }
                    className="mt-1 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  >
                    <option value="download">{c.typeDigital}</option>
                    <option value="physical">{c.typePhysical}</option>
                  </select>
                </div>
              </div>

              {editError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                  {editError}
                </div>
              )}
              {editStatusMsg && (
                <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                  <Check className="h-3.5 w-3.5" />
                  <span>{editStatusMsg}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-white/10">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onLoadDesign(editing, 'studio');
                      setEditing(null);
                    }}
                    className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                  >
                    {c.loadStudio}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLoadDesign(editing, 'mockup');
                      setEditing(null);
                    }}
                    className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                  >
                    {c.loadMockup}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLoadDesign(editing, 'listing');
                      setEditing(null);
                    }}
                    className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                  >
                    {c.loadListing}
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-4 py-1.5 text-xs font-semibold text-neutral-600 dark:border-white/10 dark:text-neutral-300"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>{c.cancel}</span>
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="rounded-full bg-[#F1641E] px-5 py-1.5 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-60"
                  >
                    {savingEdit ? c.saving : c.save}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
