import { requireAuth } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { AppHeader } from '@/components/AppHeader';
import { getSubdomainUrl } from '@/lib/config/domains';
import { pickI18n, type AffiliateLink } from '@/lib/types';
import { ExternalLink } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function PartnersPage() {
  const { userId, profile } = await requireAuth(getSubdomainUrl('partners', '/'));
  const locale = profile.preferred_locale || 'en';
  const supabase = await createClient();

  const [{ data: links }, { data: referrals }] = await Promise.all([
    supabase
      .from('affiliate_links')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('referral_events')
      .select('*')
      .eq('referrer_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  const refUrl = getSubdomainUrl('root', `/register?ref=${profile.referral_code}`);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="partners" profile={profile} />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Partners & Referral Center
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Share your referral link and access curated ecosystem partners.
        </p>

        {/* Personal Referral Card */}
        <div className="mt-6 rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm dark:border-indigo-900 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase text-indigo-600 dark:text-indigo-400">
                Your Referral Link
              </p>
              <code className="mt-1 block break-all rounded-lg bg-slate-100 px-3 py-2 text-xs font-mono dark:bg-slate-950">
                {refUrl}
              </code>
            </div>
            <div className="rounded-xl bg-indigo-50 px-5 py-3 text-center dark:bg-indigo-950/60">
              <p className="text-2xl font-extrabold text-indigo-700 dark:text-indigo-300">
                {referrals?.length || 0}
              </p>
              <p className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                Converted Referrals
              </p>
            </div>
          </div>
        </div>

        {/* Partner Links */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {!links || links.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 sm:col-span-2 dark:border-slate-700">
              No partner links configured yet.
            </div>
          ) : (
            (links as AffiliateLink[]).map((item) => (
              <a
                key={item.id}
                href={item.target_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {item.category}
                  </span>
                  <h2 className="mt-2 font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {pickI18n(item.description_i18n, locale)}
                  </p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
              </a>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
