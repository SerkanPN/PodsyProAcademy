import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { updateSiteSettingsAction } from '@/app/admin/actions';
import { AdminCommsClient } from '@/components/AdminCommsClient';
import { AdminLandingPresetClient } from '@/components/AdminLandingPresetClient';
import { getSubdomainUrl } from '@/lib/config/domains';
import { normalizeLandingPreset } from '@/lib/settings/landing';
import type { AnnouncementBanner } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();
  const [{ data: settings }, { data: profiles }] = await Promise.all([
    admin.from('site_settings').select('key, value'),
    admin.from('profiles').select('id, role, account_status, referred_by'),
  ]);

  const getVal = (key: string) =>
    (settings?.find((s) => s.key === key)?.value as Record<string, string>) || {};

  const video = getVal('video_base_url');
  const inst = getVal('manual_payment_instructions');
  const channels = getVal('payment_channels');
  const structured = getVal('payment_channels_structured');
  const rawBanner = (settings?.find((s) => s.key === 'announcement_banner')?.value ||
    {}) as Partial<AnnouncementBanner>;
  const rawLandingPreset = (settings?.find((s) => s.key === 'landing_page_preset')?.value ||
    {}) as { preset?: unknown };
  const initialLandingPreset = normalizeLandingPreset(rawLandingPreset.preset);

  const initialBanner: AnnouncementBanner = {
    enabled: Boolean(rawBanner.enabled),
    text_tr: typeof rawBanner.text_tr === 'string' ? rawBanner.text_tr : '',
    text_en: typeof rawBanner.text_en === 'string' ? rawBanner.text_en : '',
    text_id: typeof rawBanner.text_id === 'string' ? rawBanner.text_id : '',
    link_url: typeof rawBanner.link_url === 'string' ? rawBanner.link_url : '',
    tone:
      rawBanner.tone === 'info' ||
      rawBanner.tone === 'emerald' ||
      rawBanner.tone === 'dark' ||
      rawBanner.tone === 'orange'
        ? rawBanner.tone
        : 'orange',
  };

  const allProfiles = profiles || [];
  const referrerIds = new Set(allProfiles.map((p) => p.referred_by).filter(Boolean) as string[]);
  const audienceCounts = {
    active_students: allProfiles.filter(
      (p) => p.role !== 'free' && p.account_status !== 'suspended'
    ).length,
    pending_payment: allProfiles.filter(
      (p) => p.role === 'free' || p.account_status === 'pending_payment'
    ).length,
    referrers: allProfiles.filter((p) => referrerIds.has(p.id)).length,
    all_users: allProfiles.length,
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Global Platform ve Ödeme Ayarları
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Her yeni ödeme kanıtı gönderildiğinde{' '}
          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
            support@podsy.pro
          </span>{' '}
          ve{' '}
          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
            serkan@podsy.pro
          </span>{' '}
          adreslerine otomatik bildirim gönderilir (Vercel ortam değişkenlerinde{' '}
          <code className="font-mono">RESEND_API_KEY</code> tanımlı olmalıdır).
        </p>
      </div>

      <AdminLandingPresetClient
        initialPreset={initialLandingPreset}
        rootBaseUrl={getSubdomainUrl('root', '')}
      />

      <form
        action={updateSiteSettingsAction}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Yapılandırılmış USDT / GoPay / ShopeePay Kanalları */}
        <div className="space-y-4 rounded-xl border border-amber-200/60 bg-amber-50/40 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            USDT (Kripto) Ödeme Adresi
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Ağ (Network)
              </label>
              <input
                name="usdt_network"
                defaultValue={structured.usdt_network || 'TRC20 / BEP20'}
                placeholder="TRC20 / BEP20"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                USDT Cüzdan Adresi
              </label>
              <input
                name="usdt_address"
                defaultValue={structured.usdt_address || ''}
                placeholder="T... veya 0x..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              USDT Notu (adresin altında görünür)
            </label>
            <input
              name="usdt_note"
              defaultValue={structured.usdt_note || ''}
              placeholder="Tam USDT tutarını gönderin ve TXID kodunuzu yapıştırın."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">GoPay</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                GoPay Numarası
              </label>
              <input
                name="gopay_number"
                defaultValue={structured.gopay_number || ''}
                placeholder="+62 8..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Hesap Sahibi Adı
              </label>
              <input
                name="gopay_name"
                defaultValue={structured.gopay_name || ''}
                placeholder="Hesap sahibinin adı"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">ShopeePay</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ShopeePay Numarası
              </label>
              <input
                name="shopeepay_number"
                defaultValue={structured.shopeepay_number || ''}
                placeholder="+62 8..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Hesap Sahibi Adı
              </label>
              <input
                name="shopeepay_name"
                defaultValue={structured.shopeepay_name || ''}
                placeholder="Hesap sahibinin adı"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Banka Transferi / Payoneer / Diğer Bilgiler
          </label>
          <textarea
            name="channels_text"
            rows={4}
            defaultValue={structured.bank_text || channels.instructions_text || ''}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Video Sunucu Ana URL (kendi hostinginiz)
          </label>
          <input
            name="video_base_url"
            defaultValue={video.url || ''}
            placeholder="https://videos.podsy.pro"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Ödeme Talimatları (TR)
          </label>
          <textarea
            name="inst_tr"
            rows={2}
            defaultValue={inst.tr || ''}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Ödeme Talimatları (EN)
          </label>
          <textarea
            name="inst_en"
            rows={2}
            defaultValue={inst.en || ''}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Ödeme Talimatları (ID)
          </label>
          <textarea
            name="inst_id"
            rows={2}
            defaultValue={inst.id || ''}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <button
          type="submit"
          className="rounded-lg bg-[#F1641E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#D95314]"
        >
          Ayarları Kaydet
        </button>
      </form>

      <AdminCommsClient initialBanner={initialBanner} audienceCounts={audienceCounts} />
    </div>
  );
}
