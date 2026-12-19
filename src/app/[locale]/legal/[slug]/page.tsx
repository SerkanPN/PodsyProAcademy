import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';

const LEGAL_PAGES: Record<string, { title: string; body: string }> = {
  privacy: {
    title: 'Privacy Policy',
    body: 'Podsy Pro Digital Art Academy collects only the account details required to authenticate your single sign-on session, process plan access requests, and track your learning progress. Payment receipts uploaded during manual verification are stored in private encrypted storage and accessible strictly by authorized administrators.',
  },
  terms: {
    title: 'Terms of Service',
    body: 'Access to academy videos, automation tools, community forums, and template libraries is granted per active user role and subscription status. Account sharing, scraping, or unauthorized redistribution of protected course media and templates is prohibited.',
  },
  refund: {
    title: 'Refund Policy',
    body: 'Digital training and software tool access are delivered immediately upon payment verification. If you encounter a duplicate charge or technical access issue, please contact support so we can resolve it promptly.',
  },
  affiliate: {
    title: 'Affiliate Disclosure',
    body: 'Some links inside partners.podsy.pro and academy resources may be affiliate or partner referral links. We may earn a commission at no additional cost to you when you sign up through those links.',
  },
  contact: {
    title: 'Contact & Support',
    body: 'For account activation, billing verification, or technical support, reach us at serkan@podsy.pro.',
  },
};

export default async function LegalPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const page = LEGAL_PAGES[slug];
  if (!page) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{page.title}</h1>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        {page.body}
      </div>
    </div>
  );
}
