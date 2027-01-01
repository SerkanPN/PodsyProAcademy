'use client';

import { useState } from 'react';
import { Mail, Megaphone, Send } from 'lucide-react';
import {
  saveAnnouncementBannerAction,
  sendBulkEmailAction,
  type BulkEmailAudience,
} from '@/app/admin/actions';
import type { AnnouncementBanner } from '@/lib/types';

interface AudienceCounts {
  active_students: number;
  pending_payment: number;
  all_users: number;
  referrers: number;
}

export function AdminCommsClient({
  initialBanner,
  audienceCounts,
}: {
  initialBanner: AnnouncementBanner;
  audienceCounts: AudienceCounts;
}) {
  // Announcement banner state
  const [banner, setBanner] = useState<AnnouncementBanner>(initialBanner);
  const [bannerBusy, setBannerBusy] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Bulk email state
  const [audience, setAudience] = useState<BulkEmailAudience>('active_students');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [confirmSend, setConfirmSend] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleSaveBanner(e: React.FormEvent) {
    e.preventDefault();
    setBannerBusy(true);
    setBannerMsg(null);
    const res = await saveAnnouncementBannerAction(banner);
    setBannerBusy(false);
    if (!res.ok) {
      setBannerMsg({ type: 'err', text: res.error || 'Duyuru kaydedilemedi.' });
    } else {
      setBannerMsg({ type: 'ok', text: 'Site duyuru bandı kaydedildi.' });
    }
  }

  async function handleSendBulkEmail() {
    setEmailBusy(true);
    setEmailMsg(null);
    const res = await sendBulkEmailAction({
      audience,
      subject,
      body,
      ctaLabel: ctaLabel.trim() || undefined,
      ctaUrl: ctaUrl.trim() || undefined,
    });
    setEmailBusy(false);
    setConfirmSend(false);
    if (!res.ok) {
      setEmailMsg({
        type: 'err',
        text: res.error || `Gönderim başarısız (Gönderilen: ${res.sent ?? 0}, Hata: ${res.failed ?? 0}).`,
      });
    } else {
      setEmailMsg({
        type: 'ok',
        text: `Toplu e-posta tamamlandı: ${res.sent ?? 0}/${res.total ?? 0} gönderildi${
          res.failed ? ` (${res.failed} hata)` : ''
        }.`,
      });
      setSubject('');
      setBody('');
      setCtaLabel('');
      setCtaUrl('');
    }
  }

  const audienceOptions: { key: BulkEmailAudience; label: string; count: number }[] = [
    { key: 'active_students', label: 'Aktif Öğrenciler', count: audienceCounts.active_students },
    { key: 'pending_payment', label: 'Ödeme Bekleyenler', count: audienceCounts.pending_payment },
    { key: 'referrers', label: 'Referans Sahipleri (Affiliate)', count: audienceCounts.referrers },
    { key: 'all_users', label: 'Tüm Kayıtlı Kullanıcılar', count: audienceCounts.all_users },
  ];

  const selectedCount = audienceOptions.find((a) => a.key === audience)?.count ?? 0;

  return (
    <div className="space-y-6">
      {/* Announcement Banner Editor */}
      <form
        onSubmit={handleSaveBanner}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[#F1641E]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Global Duyuru Bandı
            </h2>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={banner.enabled}
              onChange={(e) => setBanner({ ...banner, enabled: e.target.checked })}
            />
            Sitede Göster (Aktif)
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Renk Teması</label>
            <select
              value={banner.tone}
              onChange={(e) =>
                setBanner({ ...banner, tone: e.target.value as AnnouncementBanner['tone'] })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="orange">Turuncu (Podsy Ana Renk)</option>
              <option value="info">Mavi (Bilgilendirme)</option>
              <option value="emerald">Yeşil (Başarı / Kampanya)</option>
              <option value="dark">Koyu (Minimal)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Bağlantı URL (opsiyonel — /pricing veya https://...)
            </label>
            <input
              value={banner.link_url}
              onChange={(e) => setBanner({ ...banner, link_url: e.target.value })}
              placeholder="/pricing"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Duyuru Metni (TR)</label>
            <input
              value={banner.text_tr}
              onChange={(e) => setBanner({ ...banner, text_tr: e.target.value })}
              placeholder="Yeni modül eklendi! İlk 100 kurucu kontenjan indirimi sürüyor."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Duyuru Metni (EN)</label>
            <input
              value={banner.text_en}
              onChange={(e) => setBanner({ ...banner, text_en: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Duyuru Metni (ID)</label>
            <input
              value={banner.text_id}
              onChange={(e) => setBanner({ ...banner, text_id: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        {bannerMsg && (
          <p
            className={`text-xs font-medium ${
              bannerMsg.type === 'ok'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {bannerMsg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={bannerBusy}
          className="rounded-lg bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
        >
          {bannerBusy ? 'Kaydediliyor...' : 'Duyuru Bandını Kaydet'}
        </button>
      </form>

      {/* Bulk Email Sender */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <Mail className="h-4 w-4 text-[#F1641E]" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Toplu E-posta Gönder (Resend)
          </h2>
        </div>

        <p className="text-xs text-slate-500">
          E-postalar alıcıların birbirini görmemesi için tek tek gönderilir. Gönderim için Vercel
          üzerinde <code className="font-mono">RESEND_API_KEY</code> tanımlı olmalıdır.
        </p>

        <div>
          <label className="mb-1 block text-xs font-semibold">Hedef Kitle</label>
          <select
            value={audience}
            onChange={(e) => {
              setAudience(e.target.value as BulkEmailAudience);
              setConfirmSend(false);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            {audienceOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label} ({opt.count} kişi)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Konu *</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Yeni dersler ve önemli güncelleme"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Mesaj İçeriği *</label>
          <textarea
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Merhaba, Podsy Pro akademisinde yeni..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Buton Metni (opsiyonel)</label>
            <input
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="Akademiye Git"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Buton URL (opsiyonel — HTTPS)
            </label>
            <input
              type="url"
              value={ctaUrl}
              onChange={(e) => setCtaUrl(e.target.value)}
              placeholder="https://academy.podsy.pro"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        {emailMsg && (
          <p
            className={`rounded-lg border px-3 py-2 text-xs font-medium ${
              emailMsg.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
            }`}
          >
            {emailMsg.text}
          </p>
        )}

        {confirmSend ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <span className="font-semibold">
              {selectedCount} kişiye e-posta gönderilecek. Onaylıyor musunuz?
            </span>
            <button
              type="button"
              disabled={emailBusy}
              onClick={handleSendBulkEmail}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1641E] px-4 py-1.5 font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {emailBusy ? 'Gönderiliyor...' : 'Evet, Gönder'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmSend(false)}
              className="font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              Vazgeç
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={selectedCount === 0 || subject.trim().length < 2 || body.trim().length < 5}
            onClick={() => setConfirmSend(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#F1641E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            {selectedCount} Kişiye Gönder
          </button>
        )}
      </div>
    </div>
  );
}
