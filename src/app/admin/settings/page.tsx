import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { updateSiteSettingsAction } from '@/app/admin/actions';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();
  const { data: settings } = await admin
    .from('site_settings')
    .select('key, value');

  const getVal = (key: string) =>
    (settings?.find((s) => s.key === key)?.value as Record<string, string>) || {};

  const video = getVal('video_base_url');
  const inst = getVal('manual_payment_instructions');
  const channels = getVal('payment_channels');

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
        Global Platform Settings
      </h1>

      <form
        action={updateSiteSettingsAction}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Video Hosting Base URL (your hosting)
          </label>
          <input
            name="video_base_url"
            defaultValue={video.url || ''}
            placeholder="https://videos.yourhosting.com"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Payment Channels / Bank / Payoneer / 2Checkout Details (shown on Pricing)
          </label>
          <textarea
            name="channels_text"
            rows={4}
            defaultValue={channels.instructions_text || ''}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Payment Instructions (EN)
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
            Payment Instructions (TR)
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
            Payment Instructions (ID)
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
          className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Save Settings
        </button>
      </form>
    </div>
  );
}
