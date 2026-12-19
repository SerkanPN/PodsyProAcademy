import { getMessages, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ArrowRight, Check, Minus } from 'lucide-react';
import {
  CurriculumAccordion,
  FaqAccordion,
  type LessonItem,
  type FaqItem,
} from '@/components/LandingInteractive';

interface MetricItem {
  value: string;
  label: string;
}

interface PillarItem {
  num: string;
  title: string;
  desc: string;
}

interface TierItem {
  level: string;
  badge: string;
  price: string;
  compare: string;
  desc: string;
  points: string[];
  active: boolean;
}

interface RealityItem {
  title: string;
  desc: string;
}

interface LandingMessages {
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroNote: string;
  metrics: MetricItem[];
  shiftKicker: string;
  shiftTitle: string;
  shiftIntro: string;
  oldWayTitle: string;
  oldWayItems: string[];
  newWayTitle: string;
  newWayItems: string[];
  shiftFootnote: string;
  systemKicker: string;
  systemTitle: string;
  systemSubtitle: string;
  pillars: PillarItem[];
  showcaseLabelA: string;
  showcaseLabelB: string;
  tiersKicker: string;
  tiersTitle: string;
  tiersSubtitle: string;
  tiers: TierItem[];
  tiersCta: string;
  curriculumKicker: string;
  curriculumTitle: string;
  curriculumSubtitle: string;
  lessons: LessonItem[];
  realityKicker: string;
  realityTitle: string;
  realityItems: RealityItem[];
  faqKicker: string;
  faqTitle: string;
  faqs: FaqItem[];
  finalKicker: string;
  finalTitle: string;
  finalSubtitle: string;
  finalPrimaryCta: string;
  finalSecondaryCta: string;
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const messages = await getMessages();
  const c = messages.landing as LandingMessages;

  return (
    <div className="bg-[#F7F6F2] text-stone-900">
      {/* 1. Editorial Obsidian Hero */}
      <section className="bg-[#0D0D0F] text-stone-50">
        <div className="mx-auto grid max-w-6xl items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center px-4 py-16 sm:px-6 lg:col-span-7 lg:py-24 lg:pr-12">
            <p className="text-xs font-medium tracking-[0.14em] text-amber-400">
              {c.heroKicker}
            </p>
            <h1 className="mt-5 max-w-2xl font-display text-[clamp(2.25rem,4.2vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-balance text-stone-50">
              {c.heroTitle}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-stone-300">
              {c.heroSubtitle}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 bg-amber-500 px-6 py-3.5 text-sm font-semibold text-stone-950 transition-colors duration-150 hover:bg-amber-400 whitespace-nowrap shrink-0"
              >
                {c.heroPrimaryCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center border border-stone-700 px-6 py-3.5 text-sm font-semibold text-stone-100 transition-colors duration-150 hover:border-stone-400 hover:text-white whitespace-nowrap shrink-0"
              >
                {c.heroSecondaryCta}
              </Link>
            </div>

            <p className="mt-6 text-xs text-stone-400">
              {c.heroNote}
            </p>
          </div>

          <div className="relative min-h-[300px] bg-stone-900 lg:col-span-5 lg:min-h-full">
            <img
              src="/images/hero-studio.jpg"
              alt="Minimalist framed botanical and abstract digital art prints on a dark studio desk"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0F]/55 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0D0D0F]/65 lg:via-transparent lg:to-transparent"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* 2. Blueprint Quantitative Strip */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-y divide-stone-200 sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
          {c.metrics.map((metric) => (
            <div key={metric.label} className="px-5 py-7 sm:px-6">
              <p className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-stone-950 sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1.5 text-xs leading-snug text-stone-600">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. The Hybrid Shift (Problem vs Solution) */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-[0.14em] text-amber-700">
            {c.shiftKicker}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-balance text-stone-950 sm:text-4xl">
            {c.shiftTitle}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-stone-600">
            {c.shiftIntro}
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <div className="border border-stone-200 bg-stone-100/70 p-8">
            <h3 className="font-display text-lg font-bold text-stone-700">
              {c.oldWayTitle}
            </h3>
            <ul className="mt-6 space-y-4">
              {c.oldWayItems.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-stone-600">
                  <Minus className="mt-1 h-4 w-4 shrink-0 text-stone-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-stone-900 bg-white p-8">
            <h3 className="font-display text-lg font-bold text-stone-950">
              {c.newWayTitle}
            </h3>
            <ul className="mt-6 space-y-4">
              {c.newWayItems.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-stone-900">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-amber-700" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-6 max-w-3xl text-xs leading-relaxed text-stone-500">
          {c.shiftFootnote}
        </p>
      </section>

      {/* 4. Asymmetric System Breakdown + Editorial Showcase */}
      <section className="border-y border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-[0.14em] text-amber-700">
                {c.systemKicker}
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-balance text-stone-950 sm:text-4xl">
                {c.systemTitle}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-stone-600 sm:text-base">
                {c.systemSubtitle}
              </p>

              <figure className="mt-10">
                <div className="aspect-[4/3] overflow-hidden bg-stone-200">
                  <img
                    src="/images/hybrid-showcase.jpg"
                    alt="Three minimalist framed gallery wall prints above a travertine console in a modern living room"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="mt-3 text-xs leading-relaxed text-stone-500">
                  {c.showcaseLabelA}
                </figcaption>
              </figure>
            </div>

            <div className="lg:col-span-7 lg:pl-6">
              <div className="divide-y divide-stone-200 border-t border-stone-200">
                {c.pillars.map((pillar) => (
                  <div key={pillar.num} className="grid gap-3 py-7 sm:grid-cols-12 sm:gap-6">
                    <span className="font-mono text-xs font-medium tabular-nums text-amber-700 sm:col-span-2 sm:pt-1">
                      {pillar.num}.
                    </span>
                    <div className="sm:col-span-10">
                      <h3 className="font-display text-lg font-bold text-stone-950">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-stone-600">
                        {pillar.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <figure className="mt-8 grid gap-4 sm:grid-cols-12 sm:items-center">
                <div className="aspect-[4/3] overflow-hidden bg-stone-200 sm:col-span-7">
                  <img
                    src="/images/creator-desk.jpg"
                    alt="Color swatches, matte paper stock, oak and walnut frame corners, and brass ruler on stone desk"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="text-xs leading-relaxed text-stone-500 sm:col-span-5">
                  {c.showcaseLabelB}
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Three-Tier Ascension Roadmap */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-[0.14em] text-amber-700">
            {c.tiersKicker}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-balance text-stone-950 sm:text-4xl">
            {c.tiersTitle}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-stone-600">
            {c.tiersSubtitle}
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {c.tiers.map((tier) => (
            <div
              key={tier.level}
              className={`flex flex-col justify-between p-8 ${
                tier.active
                  ? 'border border-stone-950 bg-[#0D0D0F] text-stone-50'
                  : 'border border-stone-200 bg-white text-stone-900'
              }`}
            >
              <div>
                <p
                  className={`text-xs font-medium ${
                    tier.active ? 'text-amber-400' : 'text-stone-500'
                  }`}
                >
                  {tier.badge}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold tracking-tight">
                  {tier.level}
                </h3>
                <p
                  className={`mt-5 font-mono text-3xl font-semibold tabular-nums tracking-tight ${
                    tier.active ? 'text-stone-50' : 'text-stone-950'
                  }`}
                >
                  {tier.price}
                </p>
                <p
                  className={`mt-1 text-xs ${
                    tier.active ? 'text-stone-400' : 'text-stone-500'
                  }`}
                >
                  {tier.compare}
                </p>
                <p
                  className={`mt-4 text-sm leading-relaxed ${
                    tier.active ? 'text-stone-300' : 'text-stone-600'
                  }`}
                >
                  {tier.desc}
                </p>
                <ul
                  className={`mt-6 space-y-3 border-t pt-6 text-xs leading-relaxed ${
                    tier.active
                      ? 'border-stone-800 text-stone-200'
                      : 'border-stone-200 text-stone-700'
                  }`}
                >
                  {tier.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          tier.active ? 'text-amber-400' : 'text-amber-700'
                        }`}
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {tier.active && (
                <Link
                  href="/pricing"
                  className="mt-8 inline-flex items-center justify-center gap-2 bg-amber-500 px-5 py-3 text-xs font-semibold text-stone-950 transition-colors duration-150 hover:bg-amber-400"
                >
                  {c.tiersCta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 6. Complete 20-Lesson Level 1 Syllabus */}
      <section className="border-y border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] text-amber-700">
              {c.curriculumKicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-balance text-stone-950 sm:text-4xl">
              {c.curriculumTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-stone-600 sm:text-base">
              {c.curriculumSubtitle}
            </p>
          </div>

          <CurriculumAccordion lessons={c.lessons} />
        </div>
      </section>

      {/* 7. Transparency & Real Cost Expectations */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.14em] text-amber-700">
            {c.realityKicker}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-balance text-stone-950 sm:text-4xl">
            {c.realityTitle}
          </h2>
        </div>

        <div className="mt-12 grid gap-8 border-t border-stone-200 pt-10 md:grid-cols-2">
          {c.realityItems.map((item) => (
            <div key={item.title} className="space-y-2">
              <h3 className="font-display text-base font-bold text-stone-950">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-stone-600">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Frequently Asked Questions */}
      <section className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="mb-10">
            <p className="text-xs font-medium tracking-[0.14em] text-amber-700">
              {c.faqKicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-stone-950 sm:text-4xl">
              {c.faqTitle}
            </h2>
          </div>

          <FaqAccordion faqs={c.faqs} />
        </div>
      </section>

      {/* 9. Final Conversion Band */}
      <section className="bg-[#151518] text-stone-50">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 py-20 sm:px-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] text-amber-400">
              {c.finalKicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-balance text-stone-50 sm:text-4xl">
              {c.finalTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-stone-300 sm:text-base">
              {c.finalSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 bg-amber-500 px-7 py-3.5 text-sm font-semibold text-stone-950 transition-colors duration-150 hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              {c.finalPrimaryCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center border border-stone-600 px-6 py-3.5 text-sm font-semibold text-stone-100 transition-colors duration-150 hover:border-stone-300 whitespace-nowrap shrink-0"
            >
              {c.finalSecondaryCta}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
