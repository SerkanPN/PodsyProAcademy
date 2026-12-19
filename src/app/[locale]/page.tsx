import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import {
  BookOpen,
  Wrench,
  Users,
  FileDown,
  Handshake,
  CheckCircle2,
  ArrowRight,
  Layers,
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
    },
    {
      icon: Wrench,
      title: tFeat('toolsTitle'),
      desc: tFeat('toolsDesc'),
    },
    {
      icon: Users,
      title: tFeat('communityTitle'),
      desc: tFeat('communityDesc'),
    },
    {
      icon: FileDown,
      title: tFeat('templatesTitle'),
      desc: tFeat('templatesDesc'),
    },
    {
      icon: Handshake,
      title: tFeat('partnersTitle'),
      desc: tFeat('partnersDesc'),
    },
    {
      icon: Layers,
      title: 'Step-by-Step Roadmap',
      desc: 'Structured curriculum from store setup and product creation to long-term scaling.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Create Your Account',
      desc: 'Sign up once to access your personal member dashboard.',
    },
    {
      num: '02',
      title: 'Choose Your Plan',
      desc: 'Pick the access package that fits your goal and submit payment confirmation.',
    },
    {
      num: '03',
      title: 'Start Inside Your Dashboard',
      desc: 'Access lessons, tools, templates, community, and partner links from one place.',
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
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            Sign In to Dashboard
          </Link>
        </div>
      </section>

      {/* What's Inside (Informational Only — No External Subdomain Links) */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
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
              <div
                key={card.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-12">
          <div className="grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.num}>
                <span className="text-xs font-extrabold tracking-widest text-indigo-600 dark:text-indigo-400">
                  STEP {step.num}
                </span>
                <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-8 dark:border-slate-800 sm:flex-row">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              One account, instant access to your member dashboard after activation.
            </div>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              {tHero('ctaPrimary')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
