import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getSubdomainUrl } from '@/lib/config/domains';
import {
  BookOpen,
  Wrench,
  Users,
  FileDown,
  Handshake,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tHero = await getTranslations('hero');
  const tFeat = await getTranslations('features');

  const cards = [
    {
      icon: BookOpen,
      title: tFeat('academyTitle'),
      desc: tFeat('academyDesc'),
      href: getSubdomainUrl('academy'),
      host: 'academy.podsy.pro',
    },
    {
      icon: Wrench,
      title: tFeat('toolsTitle'),
      desc: tFeat('toolsDesc'),
      href: getSubdomainUrl('tools'),
      host: 'tools.podsy.pro',
    },
    {
      icon: Users,
      title: tFeat('communityTitle'),
      desc: tFeat('communityDesc'),
      href: getSubdomainUrl('community'),
      host: 'community.podsy.pro',
    },
    {
      icon: FileDown,
      title: tFeat('templatesTitle'),
      desc: tFeat('templatesDesc'),
      href: getSubdomainUrl('templates'),
      host: 'templates.podsy.pro',
    },
    {
      icon: Handshake,
      title: tFeat('partnersTitle'),
      desc: tFeat('partnersDesc'),
      href: getSubdomainUrl('partners'),
      host: 'partners.podsy.pro',
    },
    {
      icon: ShieldCheck,
      title: tFeat('adminTitle'),
      desc: tFeat('adminDesc'),
      href: getSubdomainUrl('admin'),
      host: 'admin.podsy.pro',
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-20 text-center sm:px-6 sm:pt-28">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300">
          <span className="h-2 w-2 rounded-full bg-indigo-600" />
          {tHero('badge')}
        </div>
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
          {tHero('title')}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
          {tHero('subtitle')}
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            {tHero('ctaPrimary')}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href={getSubdomainUrl('academy')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            {tHero('ctaSecondary')}
          </a>
        </div>
      </section>

      {/* Ecosystem Modules */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {tFeat('title')}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {tFeat('subtitle')}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <a
                key={card.host}
                href={card.href}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-600"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </span>
                  <code className="text-[11px] font-medium text-slate-400">
                    {card.host}
                  </code>
                </div>
                <h3 className="font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {card.desc}
                </p>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
