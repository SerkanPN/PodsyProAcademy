import type { Metadata } from 'next';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  MousePointerClick,
  Percent,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wand2,
  Zap,
} from 'lucide-react';
import { getFoundingSeatStats } from '@/lib/seats';
import { buildPublicMetadata } from '@/lib/seo';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import {
  formatMoneyFromUsd,
  replaceTemplateTokens,
  YEARLY_GOAL_USD,
} from '@/lib/geo';
import {
  CountdownTimer,
  FaqAccordion,
  GrowthCurveGraphic,
  LiveSeatCounter,
  MarginGaugeGraphic,
  ProfitMarginCalculator,
  ScrollReveal,
  TestimonialsCarousel,
  type CalculatorLabels,
  type CountdownLabels,
  type FaqItem,
  type TestimonialItem,
} from '@/components/LandingInteractive';
import { CertificateShowcase } from '@/components/CertificateShowcase';

export const dynamic = 'force-dynamic';

const LANDING_META: Record<string, { title: string; description: string }> = {
  en: {
    title: 'Podsy Pro – Automated Etsy Store System & 365-Day App',
    description:
      'Start from zero with the 365-Day Guided App, 10 product generator apps, 100 winning niches, and Listing Wizard. Strictly 100 founding seats.',
  },
  tr: {
    title: 'Podsy Pro – 365 Günlük Uygulama ve Dijital Mağaza Sistemi',
    description:
      'Sıfır bilgiyle 365 günlük rehber uygulama, 10 ürün üretici uygulama, 100 kazanan niş ve Listing Wizard ile başlayın. İlk 100 kurucu kontenjan.',
  },
  id: {
    title: 'Podsy Pro – Aplikasi 365 Hari & Sistem Toko Digital',
    description:
      'Mulai dari nol dengan Aplikasi 365 Hari, 10 aplikasi pembuat produk, 100 niche terbukti, dan Listing Wizard. Khusus 100 kursi pendiri.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = LANDING_META[locale] || LANDING_META.en;
  return buildPublicMetadata({
    locale,
    subPath: '',
    title: copy.title,
    description: copy.description,
    type: 'website',
  });
}

interface MetricItem {
  value: string;
  label: string;
}

interface MockupMessages {
  workspaceTitle: string;
  edition: string;
  nav1: string;
  nav2: string;
  nav3: string;
  nav4: string;
  goalLabel: string;
  goalValue: string;
  goalSub: string;
  todayLabel: string;
  dayCount: string;
  progressPct: string;
  task1: string;
  task2: string;
  task3: string;
  marginLabel: string;
  marginValue: string;
  marginSub: string;
  stat1Label: string;
  stat1Val: string;
  stat2Label: string;
  stat2Val: string;
  stat3Label: string;
  stat3Val: string;
  badgeReady: string;
}

interface PillarsMessages {
  p1Tag: string;
  p1Title: string;
  p1Desc: string;
  p1Live: string;
  p2Tag: string;
  p2Title: string;
  p2Desc: string;
  p3Tag: string;
  p3Title: string;
  p3Desc: string;
  p4Tag: string;
  p4Title: string;
  p4Desc: string;
  p5Tag: string;
  p5Title: string;
  p5Desc: string;
  p6Tag: string;
  p6Title: string;
  p6Desc: string;
  p7Tag: string;
  p7Title: string;
  p7Desc: string;
  p8Tag: string;
  p8Title: string;
  p8Desc: string;
  p9Tag: string;
  p9Title: string;
  p9Desc: string;
  p10Tag: string;
  p10Title: string;
  p10Desc: string;
}

interface LandingMessages {
  heroSeatBanner: string;
  heroSeatLeft: string;
  heroSeatFilled: string;
  heroTitleLead: string;
  heroTitleAccent: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroMeta: string;
  mockup: MockupMessages;
  metrics: MetricItem[];
  pillarsKicker: string;
  pillarsTitle: string;
  pillarsSubtitle: string;
  pillars: PillarsMessages;
  testimonialsKicker: string;
  testimonialsTitle: string;
  testimonialsSubtitle: string;
  testimonialsNote: string;
  testimonials: TestimonialItem[];
  calculator: CalculatorLabels;
  offerKicker: string;
  offerTitle: string;
  offerBadge: string;
  offerSubtitle: string;
  offerOriginalPrice: string;
  offerPrice: string;
  offerBilling: string;
  offerSeatsRemaining: string;
  offerSeatsOf: string;
  offerSeatsTotalLabel: string;
  offerSeatsFull: string;
  offerCountdownLabel: string;
  countdown: CountdownLabels;
  offerPoints: string[];
  offerCta: string;
  offerSecondaryCta: string;
  offerTrust: string;
  faqKicker: string;
  faqTitle: string;
  faqs: FaqItem[];
  finalKicker: string;
  finalTitle: string;
  finalSubtitle: string;
  finalPrimaryCta: string;
  finalSecondaryCta: string;
}

const DEMAND_BARS = [32, 46, 40, 56, 62, 70, 66, 82, 78, 92, 87, 100];
const STREAK_DOTS = Array.from(
  { length: 28 },
  (_, i) => i < 19 || i === 21 || i === 22
);
const TEN_APPS = Array.from({ length: 10 }, (_, i) =>
  String(i + 1).padStart(2, '0')
);

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [messages, seatStats, geoPricing] = await Promise.all([
    getMessages(),
    getFoundingSeatStats(),
    getVisitorGeoPricing(locale),
  ]);

  const goalFormatted = formatMoneyFromUsd(
    YEARLY_GOAL_USD,
    geoPricing.currency,
    geoPricing.rate,
    locale
  );
  const priceFormatted = formatMoneyFromUsd(
    65,
    geoPricing.currency,
    geoPricing.rate,
    locale
  );
  const normalPriceFormatted = formatMoneyFromUsd(
    199,
    geoPricing.currency,
    geoPricing.rate,
    locale
  );

  const tokens = {
    goal: goalFormatted,
    price: priceFormatted,
    normalPrice: normalPriceFormatted,
    currency: geoPricing.currency,
  };

  function hydrate<T>(value: T): T {
    if (typeof value === 'string') {
      return replaceTemplateTokens(value, tokens) as unknown as T;
    }
    if (Array.isArray(value)) {
      return value.map((item) => hydrate(item)) as unknown as T;
    }
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        out[k] = hydrate(v);
      }
      return out as T;
    }
    return value;
  }

  const rawLanding = hydrate(messages.landing as unknown as LandingMessages);
  const perMonthSuffix = locale === 'tr' ? '/ ay' : locale === 'id' ? '/ bln' : '/ mo';
  const c: LandingMessages = {
    ...rawLanding,
    testimonials: rawLanding.testimonials.map((item) => ({
      ...item,
      revenueBadge:
        typeof item.revenueUsd === 'number'
          ? `${formatMoneyFromUsd(item.revenueUsd, geoPricing.currency, geoPricing.rate, locale)} ${perMonthSuffix}`
          : item.revenueBadge,
    })),
  };
  const p = c.pillars;

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      {/* 1. High-Impact SaaS Hero with Prominent Live 100-Seat Banner */}
      <section className="relative overflow-hidden border-b border-black/[0.06] bg-white dark:border-white/10 dark:bg-[#111114]">
        <div
          aria-hidden="true"
          className="saas-grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_50%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[920px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(241,100,30,0.16)_0%,rgba(241,100,30,0.04)_45%,transparent_72%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(241,100,30,0.22)_0%,rgba(241,100,30,0.05)_45%,transparent_72%)]"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-24 lg:pt-16">
          {/* Unmissable Real DB-Backed 100-Seat Founder Counter */}
          <div className="animate-hero-fade-up mb-8">
            <LiveSeatCounter
              initialStats={seatStats}
              bannerText={c.heroSeatBanner}
              leftLabel={c.heroSeatLeft}
              filledLabel={c.heroSeatFilled}
              variant="hero"
            />
          </div>

          {/* Centered Copy Block */}
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="animate-hero-fade-up delay-100 font-display text-[clamp(2.5rem,5.4vw,4.35rem)] font-extrabold leading-[1.03] tracking-[-0.038em] text-balance text-[#212121] dark:text-white">
              {c.heroTitleLead}{' '}
              <span className="bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] bg-clip-text text-transparent">
                {c.heroTitleAccent}
              </span>
            </h1>

            <p className="animate-hero-fade-up delay-200 mx-auto mt-6 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-300">
              {c.heroSubtitle}
            </p>

            <div className="animate-hero-fade-up delay-300 mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/pricing"
                className="btn-shimmer group inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-7 py-4 text-sm font-bold text-white shadow-[0_12px_30px_-8px_rgba(241,100,30,0.55)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#D95314] hover:shadow-[0_16px_34px_-8px_rgba(241,100,30,0.65)] whitespace-nowrap shrink-0"
              >
                {c.heroPrimaryCta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-xl border border-neutral-300 bg-white px-7 py-4 text-sm font-semibold text-[#212121] shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-[#212121] dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:border-white/35 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                {c.heroSecondaryCta}
              </Link>
            </div>

            <p className="animate-hero-fade delay-400 mt-6 inline-flex items-center justify-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#F1641E]" />
              <span>{c.heroMeta}</span>
            </p>
          </div>

          {/* Elevated Animated SaaS Product Stage (NO Hybrid Value Ladder!) */}
          <div className="animate-hero-scale-up delay-500 relative mx-auto mt-14 max-w-5xl">
            <div className="rounded-[26px] border border-neutral-800/80 bg-[#212121] p-2 shadow-[0_40px_100px_-28px_rgba(33,33,33,0.42)] sm:p-2.5 dark:border-white/15 dark:bg-[#19191D] dark:shadow-[0_40px_100px_-28px_rgba(0,0,0,0.85)]">
              <div className="overflow-hidden rounded-[18px] border border-white/10 bg-[#F5F5F5] dark:bg-[#111114]">
                {/* App Chrome Bar */}
                <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-5 dark:border-white/10 dark:bg-[#17171B]">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-neutral-200 dark:bg-white/20" />
                      <span className="h-2.5 w-2.5 rounded-full bg-neutral-200 dark:bg-white/20" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#F1641E]" />
                    </div>
                    <div className="h-4 w-px bg-neutral-200 dark:bg-white/10" />
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F1641E] text-white">
                        <Layers className="h-3.5 w-3.5" />
                      </span>
                      <span className="font-display text-xs font-bold text-[#212121] dark:text-white">
                        {c.mockup.workspaceTitle}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="hidden rounded-md bg-[#FFF1EB] px-2.5 py-1 text-[10px] font-semibold text-[#C94B0F] sm:inline-block dark:bg-[#F1641E]/15 dark:text-[#FFA273]">
                      {c.mockup.badgeReady}
                    </span>
                    <span className="rounded-md bg-[#212121] px-2.5 py-1 font-mono text-[10px] font-medium text-white dark:bg-white/10">
                      {c.mockup.edition}
                    </span>
                  </div>
                </div>

                {/* Workspace Grid */}
                <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-12">
                  {/* Left Mini Sidebar */}
                  <div className="hidden lg:col-span-3 lg:flex lg:flex-col lg:justify-between lg:rounded-xl lg:border lg:border-neutral-200/80 lg:bg-white lg:p-3.5 dark:lg:border-white/10 dark:lg:bg-[#17171B]">
                    <div className="space-y-1">
                      {[
                        { label: c.mockup.nav1, icon: CalendarCheck2, active: true },
                        { label: c.mockup.nav2, icon: Grid2x2, active: false },
                        { label: c.mockup.nav3, icon: BarChart3, active: false },
                        { label: c.mockup.nav4, icon: Wand2, active: false },
                      ].map((item) => {
                        const NavIcon = item.icon;
                        return (
                          <div
                            key={item.label}
                            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                              item.active
                                ? 'bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FFA273]'
                                : 'text-neutral-500 dark:text-neutral-400'
                            }`}
                          >
                            <NavIcon className="h-3.5 w-3.5" />
                            <span>{item.label}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-6 rounded-xl bg-[#212121] p-3.5 text-white dark:bg-[#0E0E10]">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                        {c.mockup.marginLabel}
                      </p>
                      <p className="mt-1 font-display text-2xl font-extrabold text-[#F1641E] tabular-nums">
                        {c.mockup.marginValue}
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-300">
                        {c.mockup.marginSub}
                      </p>
                    </div>
                  </div>

                  {/* Main Cards: 365-Day App + Animated 100 Juta Goal Curve */}
                  <div className="grid gap-4 lg:col-span-9 sm:grid-cols-12">
                    <div className="rounded-xl border border-neutral-200/80 bg-white p-5 shadow-sm sm:col-span-7 dark:border-white/10 dark:bg-[#17171B] dark:shadow-none">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                            {c.mockup.todayLabel}
                          </p>
                          <p className="mt-1 font-display text-lg font-extrabold text-[#212121] tabular-nums dark:text-white">
                            {c.mockup.dayCount}
                          </p>
                        </div>
                        <span className="rounded-lg bg-[#FFF1EB] px-2.5 py-1 font-mono text-xs font-bold text-[#F1641E] tabular-nums dark:bg-[#F1641E]/15">
                          {c.mockup.progressPct}
                        </span>
                      </div>

                      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10">
                        <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C]" />
                      </div>

                      <ul className="mt-5 space-y-2.5">
                        {[c.mockup.task1, c.mockup.task2, c.mockup.task3].map(
                          (task, idx) => (
                            <li
                              key={task}
                              className="flex items-center gap-3 rounded-xl border border-neutral-100 bg-[#F5F5F5] px-3.5 py-2.5 text-xs font-medium text-[#212121] dark:border-white/5 dark:bg-[#0E0E10] dark:text-neutral-200"
                            >
                              <CheckCircle2
                                className={`h-4 w-4 shrink-0 ${
                                  idx < 2 ? 'text-[#F1641E]' : 'text-neutral-400 dark:text-neutral-500'
                                }`}
                              />
                              <span
                                className={
                                  idx < 2 ? 'text-[#212121] dark:text-white' : 'text-neutral-600 dark:text-neutral-400'
                                }
                              >
                                {task}
                              </span>
                            </li>
                          )
                        )}
                      </ul>
                    </div>

                    <div className="flex flex-col justify-between gap-4 sm:col-span-5">
                      <div className="rounded-xl bg-[#212121] p-5 text-white shadow-sm dark:border dark:border-white/10 dark:bg-[#17171B]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                            {c.mockup.goalLabel}
                          </p>
                          <Target className="h-4 w-4 text-[#F1641E]" />
                        </div>
                        <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white tabular-nums">
                          {c.mockup.goalValue}
                        </p>
                        <p className="mt-0.5 text-[11px] text-neutral-400">
                          {c.mockup.goalSub}
                        </p>
                        <div className="mt-2">
                          <GrowthCurveGraphic dark />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: c.mockup.stat1Label, val: c.mockup.stat1Val },
                          { label: c.mockup.stat2Label, val: c.mockup.stat2Val },
                          { label: c.mockup.stat3Label, val: c.mockup.stat3Val },
                        ].map((s) => (
                          <div
                            key={s.label}
                            className="rounded-xl border border-neutral-200/80 bg-white px-2.5 py-3 text-center dark:border-white/10 dark:bg-[#17171B]"
                          >
                            <p className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                              {s.label}
                            </p>
                            <p className="mt-0.5 font-display text-[11px] font-bold text-[#212121] dark:text-white">
                              {s.val}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Dark Charcoal Metrics Strip */}
      <section className="border-y border-white/5 bg-[#212121] text-white dark:bg-[#141418]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-white/10 sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
          {c.metrics.map((metric) => (
            <div
              key={metric.label}
              className="px-5 py-7 text-center sm:px-6 lg:py-8 lg:text-left"
            >
              <p className="font-display text-2xl font-extrabold tracking-tight text-white tabular-nums sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-400">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. All 10 Core Marketing Pillars — Animated Visual Bento Grid */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
              <Sparkles className="h-3.5 w-3.5" />
              {c.pillarsKicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.025em] text-balance text-[#212121] sm:text-4xl dark:text-white">
              {c.pillarsTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
              {c.pillarsSubtitle}
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-14 grid gap-5 lg:grid-cols-12">
          {/* Pillar 01: Strictly 100 Founding Seats (LIVE DB COUNTER) */}
          <ScrollReveal className="lg:col-span-6" delayMs={40}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-[#212121] bg-[#212121] p-7 text-white shadow-[0_24px_60px_-22px_rgba(33,33,33,0.45)] sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F1641E] text-white">
                    <Users className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#FF9B6B]">
                    {p.p1Tag}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-2xl font-bold tracking-tight">
                  {p.p1Title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-300">
                  {p.p1Desc}
                </p>
              </div>
              <div className="mt-7">
                <LiveSeatCounter
                  initialStats={seatStats}
                  bannerText={c.heroSeatBanner}
                  leftLabel={c.heroSeatLeft}
                  filledLabel={c.heroSeatFilled}
                  variant="dark"
                />
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 02: 100 Juta 1-Year Target (ANIMATED CURVE) */}
          <ScrollReveal className="lg:col-span-6" delayMs={90}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8 dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
                    <Target className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                    {p.p2Tag}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-2xl font-bold tracking-tight dark:text-white">
                  {p.p2Title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {p.p2Desc}
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-neutral-100 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-[#0E0E10]">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    {c.mockup.goalLabel}
                  </span>
                  <span className="font-display text-xl font-extrabold text-[#F1641E] tabular-nums">
                    {goalFormatted}
                  </span>
                </div>
                <div className="mt-1">
                  <GrowthCurveGraphic />
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 03: 365-Day Guided Workflow App (STREAK DOT MATRIX) */}
          <ScrollReveal className="lg:col-span-5" delayMs={120}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8 dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
                    <CalendarCheck2 className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                    {p.p3Tag}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-xl font-bold tracking-tight sm:text-2xl dark:text-white">
                  {p.p3Title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {p.p3Desc}
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-neutral-100 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-[#0E0E10]">
                <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  <span>Day 1</span>
                  <span className="text-[#F1641E]">365-Day Streak</span>
                </div>
                <div className="grid grid-cols-14 gap-1.5" aria-hidden="true">
                  {STREAK_DOTS.map((active, i) => (
                    <span
                      key={i}
                      className={`aspect-square rounded-sm transition-colors ${
                        active ? 'bg-[#F1641E]' : 'bg-neutral-200 dark:bg-white/10'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 04: 10 Product Generator Apps (10-APP MOSAIC) */}
          <ScrollReveal className="lg:col-span-7" delayMs={150}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8 dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
                    <Grid2x2 className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                    {p.p4Tag}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-2xl font-bold tracking-tight dark:text-white">
                  {p.p4Title}
                </h3>
                <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {p.p4Desc}
                </p>
              </div>
              <div className="mt-6 grid grid-cols-5 gap-2.5 sm:gap-3" aria-hidden="true">
                {TEN_APPS.map((num, idx) => (
                  <div
                    key={num}
                    className={`flex flex-col items-center justify-center rounded-xl border py-3.5 transition-transform duration-200 hover:-translate-y-0.5 ${
                      idx === 0 || idx === 9
                        ? 'border-[#F1641E]/40 bg-[#FFF1EB] text-[#C94B0F] dark:border-[#F1641E]/50 dark:bg-[#F1641E]/15 dark:text-[#FFA273]'
                        : 'border-neutral-200/80 bg-[#F5F5F5] text-[#212121] dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-200'
                    }`}
                  >
                    <Zap className="h-4 w-4 text-[#F1641E]" />
                    <span className="mt-1 font-mono text-[10px] font-bold">
                      APP {num}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 05: 80%+ Profit Margin (RADIAL GAUGE) */}
          <ScrollReveal className="lg:col-span-4" delayMs={160}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
                    <Percent className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                    {p.p5Tag}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold tracking-tight dark:text-white">
                  {p.p5Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {p.p5Desc}
                </p>
              </div>
              <div className="mt-6 flex justify-center rounded-xl border border-neutral-100 bg-[#F5F5F5] py-4 dark:border-white/10 dark:bg-[#0E0E10]">
                <MarginGaugeGraphic />
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 06: Zero Experience Required */}
          <ScrollReveal className="lg:col-span-4" delayMs={190}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
                    <Compass className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                    {p.p6Tag}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold tracking-tight dark:text-white">
                  {p.p6Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {p.p6Desc}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between rounded-xl border border-neutral-100 bg-[#F5F5F5] px-4 py-5 font-display text-xs font-bold dark:border-white/10 dark:bg-[#0E0E10]">
                <span className="rounded-lg bg-white px-3 py-1.5 text-neutral-500 shadow-sm dark:bg-white/10 dark:text-neutral-200">
                  0 Skill
                </span>
                <ArrowRight className="h-4 w-4 text-[#F1641E]" />
                <span className="rounded-lg bg-[#212121] px-3 py-1.5 text-white dark:bg-[#F1641E]">
                  Store Live
                </span>
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 07: One-Click Store Setup (DARK ACCENT) */}
          <ScrollReveal className="lg:col-span-4" delayMs={220}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-[#212121] bg-[#212121] p-7 text-white shadow-[0_20px_48px_-20px_rgba(33,33,33,0.4)] dark:border-white/15 dark:bg-[#19191D]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1641E] text-white">
                    <MousePointerClick className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#FF9B6B]">
                    {p.p7Tag}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold tracking-tight">
                  {p.p7Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-300">
                  {p.p7Desc}
                </p>
              </div>
              <div className="mt-6 space-y-2">
                {['Store Identity', 'Policies & Bio', 'Launch Ready'].map((item) => (
                  <div
                    key={item}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-medium text-neutral-200"
                  >
                    <span>{item}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#F1641E]" />
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 08: 100 Data-Backed Winning Niches (ANIMATED BARS) */}
          <ScrollReveal className="lg:col-span-6" delayMs={240}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8 dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
                    <BarChart3 className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                    {p.p8Tag}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-2xl font-bold tracking-tight dark:text-white">
                  {p.p8Title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {p.p8Desc}
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-neutral-100 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-[#0E0E10]">
                <div className="flex h-20 items-end gap-2" aria-hidden="true">
                  {DEMAND_BARS.map((height, i) => (
                    <span
                      key={i}
                      className={`animate-bar-grow flex-1 rounded-t-md ${
                        i >= 9 ? 'bg-[#F1641E]' : 'bg-[#212121]/85 dark:bg-white/25'
                      }`}
                      style={{
                        height: `${height}%`,
                        animationDelay: `${i * 55}ms`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 09: Participation Certificate */}
          <ScrollReveal className="lg:col-span-3" delayMs={270}>
            <a
              href="#certificate"
              className="group flex h-full flex-col justify-between rounded-2xl border border-[#F1641E]/30 bg-gradient-to-br from-white to-[#FFF6F1] p-7 shadow-[0_2px_16px_rgba(241,100,30,0.08)] transition hover:border-[#F1641E] dark:border-[#F1641E]/40 dark:from-[#1A1614] dark:to-[#151518] dark:shadow-none"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1641E] text-white shadow-sm">
                    <Award className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F1641E]">
                    {p.p9Tag}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-bold tracking-tight dark:text-white">
                  {p.p9Title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {p.p9Desc}
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-dashed border-[#F1641E]/50 bg-[#FFF1EB]/80 p-4 text-center transition group-hover:bg-[#FFF1EB] dark:bg-[#F1641E]/15">
                <Award className="animate-float-subtle mx-auto h-7 w-7 text-[#F1641E]" />
                <p className="mt-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C94B0F] dark:text-[#FFA273]">
                  Certificate of Participation ↓
                </p>
              </div>
            </a>
          </ScrollReveal>

          {/* Pillar 10: Mockups + Listing Wizard */}
          <ScrollReveal className="lg:col-span-3" delayMs={300}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
                    <Wand2 className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                    {p.p10Tag}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-bold tracking-tight dark:text-white">
                  {p.p10Title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {p.p10Desc}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-neutral-100 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-[#0E0E10]">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#212121] shadow-sm dark:bg-white/10 dark:text-white">
                  <ImageIcon className="h-4 w-4 text-[#F1641E]" />
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-neutral-400" />
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#212121] text-white shadow-sm dark:bg-[#F1641E]">
                  <Wand2 className="h-4 w-4 text-[#F1641E] dark:text-white" />
                </span>
              </div>
            </div>
          </ScrollReveal>
          {/* Interactive 80%+ Profit Margin Calculator */}
          <ScrollReveal className="lg:col-span-12" delayMs={180}>
            <ProfitMarginCalculator
              labels={c.calculator}
              currency={geoPricing.currency}
              rate={geoPricing.rate}
              locale={locale}
              goalUsd={YEARLY_GOAL_USD}
            />
          </ScrollReveal>
        </div>
      </section>

      {/* 3.5 Flagship Certificate of Participation Spotlight */}
      <CertificateShowcase locale={locale} />

      {/* 4. Customer Success Testimonials Carousel */}
      <section className="border-y border-black/[0.06] bg-white dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <ScrollReveal>
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
                {c.testimonialsKicker}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.025em] text-balance text-[#212121] sm:text-4xl dark:text-white">
                {c.testimonialsTitle}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
                {c.testimonialsSubtitle}
              </p>
            </div>
          </ScrollReveal>

          <TestimonialsCarousel items={c.testimonials} note={c.testimonialsNote} />
        </div>
      </section>

      {/* 5. Single Featured Starter Offer with Live DB Seat Counter + Countdown */}
      <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <ScrollReveal>
          <div className="mb-10 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
              {c.offerKicker}
            </p>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-[#212121] bg-[#212121] p-7 text-white shadow-[0_36px_90px_-28px_rgba(33,33,33,0.5)] sm:p-10 lg:p-12">
            <div
              aria-hidden="true"
              className="saas-dot-grid-dark pointer-events-none absolute inset-0 opacity-70"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F1641E]/25 blur-3xl"
            />

            <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg bg-[#F1641E] px-3 py-1 text-xs font-bold text-white">
                    {c.offerBadge}
                  </span>
                </div>

                <h2 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                  {c.offerTitle}
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base">
                  {c.offerSubtitle}
                </p>

                <div className="mt-6">
                  <LiveSeatCounter
                    initialStats={seatStats}
                    bannerText={c.heroSeatBanner}
                    leftLabel={c.heroSeatLeft}
                    filledLabel={c.heroSeatFilled}
                    variant="dark"
                  />
                </div>

                <ul className="mt-7 grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-2">
                  {c.offerPoints.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-200 sm:text-[13px]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/30 p-6 backdrop-blur-sm sm:p-7 lg:col-span-5">
                <div className="text-center sm:text-left">
                  <p className="font-mono text-sm font-medium text-neutral-400 line-through">
                    {c.offerOriginalPrice}
                  </p>
                  <p className="mt-1 font-display text-4xl font-extrabold tracking-tight text-white tabular-nums sm:text-[42px]">
                    {c.offerPrice}
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#FF9B6B]">
                    {c.offerBilling}
                  </p>
                </div>

                <div className="mt-6">
                  <CountdownTimer
                    label={c.offerCountdownLabel}
                    labels={c.countdown}
                    deadlineIso={seatStats.deadlineIso}
                  />
                </div>

                <Link
                  href="/pricing"
                  className="btn-shimmer mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-6 py-4 text-sm font-bold text-white shadow-[0_12px_28px_-6px_rgba(241,100,30,0.6)] transition-all hover:-translate-y-0.5 hover:bg-[#D95314]"
                >
                  {seatStats.remaining > 0 ? c.offerCta : c.offerSeatsFull}
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-[11px]">
                  <span className="text-neutral-400">{c.offerTrust}</span>
                  <Link
                    href="/login"
                    className="font-semibold text-white underline decoration-[#F1641E] underline-offset-4 hover:text-[#FF9B6B] whitespace-nowrap"
                  >
                    {c.offerSecondaryCta}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 6. FAQ Accordion */}
      <section className="border-t border-black/[0.06] bg-white dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <ScrollReveal>
            <div className="mb-10 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
                {c.faqKicker}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl dark:text-white">
                {c.faqTitle}
              </h2>
            </div>
          </ScrollReveal>

          <FaqAccordion faqs={c.faqs} />
        </div>
      </section>

      {/* 7. Final Conversion Band */}
      <section className="px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <ScrollReveal>
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#212121] px-6 py-16 text-white shadow-[0_30px_80px_-24px_rgba(33,33,33,0.45)] sm:px-12 lg:py-20">
            <div
              aria-hidden="true"
              className="saas-dot-grid-dark pointer-events-none absolute inset-0"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F1641E]/25 blur-3xl"
            />

            <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#FF8A4C]">
                  {c.finalKicker}
                </p>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-balance text-white sm:text-4xl">
                  {c.finalTitle}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-neutral-300 sm:text-base">
                  {c.finalSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3.5 shrink-0">
                <Link
                  href="/pricing"
                  className="btn-shimmer inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-7 py-3.5 text-sm font-bold text-white shadow-[0_10px_28px_-6px_rgba(241,100,30,0.55)] transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
                >
                  {c.finalPrimaryCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center rounded-xl border border-neutral-600 bg-neutral-800/60 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-white whitespace-nowrap shrink-0"
                >
                  {c.finalSecondaryCta}
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
