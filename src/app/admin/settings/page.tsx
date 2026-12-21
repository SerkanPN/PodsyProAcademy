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
  const structured = getVal('payment_channels_structured');

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Global Platform & Payment Settings
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Every new payment proof submission automatically notifies{' '}
          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
            support@podsy.pro
          </span>{' '}
          and{' '}
          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
            serkan@podsy.pro
          </span>{' '}
          (requires <code className="font-mono">RESEND_API_KEY</code> in Vercel env vars).
        </p>
      </div>

      <form
        action={updateSiteSettingsAction}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Structured USDT / GoPay / ShopeePay Channels */}
        <div className="space-y-4 rounded-xl border border-amber-200/60 bg-amber-50/40 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            USDT (Crypto) Payment Address
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Network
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
                USDT Wallet Address
              </label>
              <input
                name="usdt_address"
                defaultValue={structured.usdt_address || ''}
                placeholder="T... or 0x..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              USDT Note (shown under address)
            </label>
            <input
              name="usdt_note"
              defaultValue={structured.usdt_note || ''}
              placeholder="Send exact USDT amount and paste your TXID."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">GoPay</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                GoPay Number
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
                Account Name
              </label>
              <input
                name="gopay_name"
                defaultValue={structured.gopay_name || ''}
                placeholder="Account holder name"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">ShopeePay</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ShopeePay Number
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
                Account Name
              </label>
              <input
                name="shopeepay_name"
                defaultValue={structured.shopeepay_name || ''}
                placeholder="Account holder name"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Bank Transfer / Payoneer / Other Details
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
