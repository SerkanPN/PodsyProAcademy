import { getMessages, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Layers,
  MessageSquare,
  Package,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import {
  CountdownTimer,
  FaqAccordion,
  TestimonialsCarousel,
  type CountdownLabels,
  type FaqItem,
  type TestimonialItem,
} from '@/components/LandingInteractive';

interface MetricItem {
  value: string;
  label: string;
}

interface BenefitItem {
  tag: string;
  title: string;
  desc: string;
  highlight: string;
}

interface MockupMessages {
  workspaceTitle: string;
  edition: string;
  nav1: string;
  nav2: string;
  nav3: string;
  nav4: string;
  todayLabel: string;
  dayCount: string;
  progressPct: string;
  task1: string;
  task2: string;
  task3: string;
  modelLabel: string;
  entryLabel: string;
  entryPrice: string;
  upgradeLabel: string;
  upgradePrice: string;
  stat1Label: string;
  stat1Val: string;
  stat2Label: string;
  stat2Val: string;
  stat3Label: string;
  stat3Val: string;
  badgeReady: string;
  nicheLabel: string;
  nicheDelta: string;
}

interface LandingMessages {
  heroEyebrow: string;
  heroTitleLead: string;
  heroTitleAccent: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroMeta: string;
  mockup: MockupMessages;
  metrics: MetricItem[];
  benefitsKicker: string;
  benefitsTitle: string;
  benefitsSubtitle: string;
  benefits: BenefitItem[];
  modelKicker: string;
  modelTitle: string;
  modelSubtitle: string;
  oldTitle: string;
  oldPoints: string[];
  newTitle: string;
  newPoints: string[];
  testimonialsKicker: string;
  testimonialsTitle: string;
  testimonialsSubtitle: string;
  testimonials: TestimonialItem[];
  offerKicker: string;
  offerTitle: string;
  offerBadge: string;
  offerSubtitle: string;
  offerOriginalPrice: string;
  offerPrice: string;
  offerBilling: string;
  offerSeatsLabel: string;
  offerSeatsNote: string;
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

const DEMAND_BARS = [34, 46, 42, 58, 63, 72, 68, 84, 79, 92, 88, 98];
const STREAK_DOTS = Array.from({ length: 28 }, (_, i) => i < 19 || i === 21 || i === 22);

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const messages = await getMessages();
  const c = messages.landing as unknown as LandingMessages;

  return (
    <div className="bg-[#F5F5F5] text-[#212121]">
      {/* 1. Centered Flagship SaaS Hero with Staggered Fade/Slide Entrance */}
      <section className="relative overflow-hidden border-b border-black/[0.06] bg-white">
        <div
          aria-hidden="true"
          className="saas-grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_50%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-[460px] w-[860px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(241,100,30,0.14)_0%,rgba(241,100,30,0.03)_45%,transparent_70%)] blur-2xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pb-24 lg:pt-24">
          {/* Centered Copy Block */}
          <div className="mx-auto max-w-4xl text-center">
            <div className="animate-hero-fade-up inline-flex items-center gap-2 rounded-full border border-[#F1641E]/25 bg-[#FFF1EB] px-4 py-1.5 text-xs font-semibold text-[#C94B0F] shadow-[0_2px_12px_rgba(241,100,30,0.12)]">
              <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
              <span>{c.heroEyebrow}</span>
            </div>

            <h1 className="animate-hero-fade-up delay-100 mt-7 font-display text-[clamp(2.5rem,5.4vw,4.35rem)] font-extrabold leading-[1.03] tracking-[-0.038em] text-balance text-[#212121]">
              {c.heroTitleLead}{' '}
              <span className="bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] bg-clip-text text-transparent">
                {c.heroTitleAccent}
              </span>
            </h1>

            <p className="animate-hero-fade-up delay-200 mx-auto mt-6 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg">
              {c.heroSubtitle}
            </p>

            <div className="animate-hero-fade-up delay-300 mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/pricing"
                className="group inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-7 py-4 text-sm font-semibold text-white shadow-[0_12px_30px_-8px_rgba(241,100,30,0.55)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#D95314] hover:shadow-[0_16px_34px_-8px_rgba(241,100,30,0.65)] whitespace-nowrap shrink-0"
              >
                {c.heroPrimaryCta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-xl border border-neutral-300 bg-white px-7 py-4 text-sm font-semibold text-[#212121] shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-[#212121] whitespace-nowrap shrink-0"
              >
                {c.heroSecondaryCta}
              </Link>
            </div>

            <p className="animate-hero-fade delay-400 mt-6 inline-flex items-center justify-center gap-2 text-xs font-medium text-neutral-500">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#F1641E]" />
              <span>{c.heroMeta}</span>
            </p>
          </div>

          {/* Wide Elevated SaaS Product Stage */}
          <div className="animate-hero-scale-up delay-500 relative mx-auto mt-14 max-w-5xl">
            <div className="rounded-[26px] border border-neutral-800/80 bg-[#212121] p-2 shadow-[0_40px_100px_-28px_rgba(33,33,33,0.42)] sm:p-2.5">
              <div className="overflow-hidden rounded-[18px] border border-white/10 bg-[#F5F5F5]">
                {/* App Chrome Bar */}
                <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-neutral-200" />
                      <span className="h-2.5 w-2.5 rounded-full bg-neutral-200" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#F1641E]/80" />
                    </div>
                    <div className="h-4 w-px bg-neutral-200" />
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F1641E] text-white">
                        <Layers className="h-3.5 w-3.5" />
                      </span>
                      <span className="font-display text-xs font-bold text-[#212121]">
                        {c.mockup.workspaceTitle}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="hidden rounded-md bg-[#FFF1EB] px-2.5 py-1 text-[10px] font-semibold text-[#C94B0F] sm:inline-block">
                      {c.mockup.badgeReady}
                    </span>
                    <span className="rounded-md bg-[#212121] px-2.5 py-1 font-mono text-[10px] font-medium text-white">
                      {c.mockup.edition}
                    </span>
                  </div>
                </div>

                {/* Inner Two-Column SaaS Workspace */}
                <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-12">
                  {/* Left Mini Sidebar */}
                  <div className="hidden lg:col-span-3 lg:flex lg:flex-col lg:justify-between lg:rounded-xl lg:border lg:border-neutral-200/80 lg:bg-white lg:p-3.5">
                    <div className="space-y-1">
                      {[
                        { label: c.mockup.nav1, icon: CalendarCheck2, active: true },
                        { label: c.mockup.nav2, icon: BarChart3, active: false },
                        { label: c.mockup.nav3, icon: Package, active: false },
                        { label: c.mockup.nav4, icon: Zap, active: false },
                      ].map((item) => {
                        const NavIcon = item.icon;
                        return (
                          <div
                            key={item.label}
                            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                              item.active
                                ? 'bg-[#FFF1EB] text-[#C94B0F]'
                                : 'text-neutral-500'
                            }`}
                          >
                            <NavIcon className="h-3.5 w-3.5" />
                            <span>{item.label}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-6 rounded-xl bg-[#212121] p-3.5 text-white">
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                        {c.mockup.nicheLabel}
                      </p>
                      <p className="mt-1 font-display text-sm font-bold text-[#FF9B6B]">
                        {c.mockup.nicheDelta}
                      </p>
                      <div className="mt-3 flex h-10 items-end gap-1" aria-hidden="true">
                        {DEMAND_BARS.slice(0, 8).map((val, i) => (
                          <span
                            key={i}
                            className={`flex-1 rounded-sm ${
                              i >= 6 ? 'bg-[#F1641E]' : 'bg-white/20'
                            }`}
                            style={{ height: `${val}%` }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Main Routine + Hybrid Card */}
                  <div className="grid gap-4 lg:col-span-9 sm:grid-cols-12">
                    <div className="rounded-xl border border-neutral-200/80 bg-white p-5 shadow-sm sm:col-span-7">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                            {c.mockup.todayLabel}
                          </p>
                          <p className="mt-1 font-display text-lg font-extrabold text-[#212121] tabular-nums">
                            {c.mockup.dayCount}
                          </p>
                        </div>
                        <span className="rounded-lg bg-[#FFF1EB] px-2.5 py-1 font-mono text-xs font-bold text-[#F1641E] tabular-nums">
                          {c.mockup.progressPct}
                        </span>
                      </div>

                      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                        <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C]" />
                      </div>

                      <ul className="mt-5 space-y-2.5">
                        {[c.mockup.task1, c.mockup.task2, c.mockup.task3].map(
                          (task, idx) => (
                            <li
                              key={task}
                              className="flex items-center gap-3 rounded-xl border border-neutral-100 bg-[#F5F5F5] px-3.5 py-2.5 text-xs font-medium text-[#212121]"
                            >
                              <CheckCircle2
                                className={`h-4 w-4 shrink-0 ${
                                  idx < 2 ? 'text-[#F1641E]' : 'text-neutral-400'
                                }`}
                              />
                              <span
                                className={
                                  idx < 2 ? 'text-[#212121]' : 'text-neutral-600'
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
                      <div className="rounded-xl bg-[#212121] p-5 text-white shadow-sm">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          {c.mockup.modelLabel}
                        </p>
                        <div className="mt-4 space-y-3">
                          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.05] px-3.5 py-3">
                            <span className="text-xs text-neutral-300">
                              {c.mockup.entryLabel}
                            </span>
                            <span className="font-display text-xl font-extrabold tabular-nums">
                              {c.mockup.entryPrice}
                            </span>
                          </div>
                          <div className="flex justify-center">
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F1641E] text-white">
                              <TrendingUp className="h-3.5 w-3.5" />
                            </span>
                          </div>
                          <div className="flex items-center justify-between rounded-lg border border-[#F1641E]/40 bg-[#F1641E]/20 px-3.5 py-3">
                            <span className="text-xs font-medium text-[#FFD0B8]">
                              {c.mockup.upgradeLabel}
                            </span>
                            <span className="font-display text-xl font-extrabold tabular-nums text-white">
                              {c.mockup.upgradePrice}
                            </span>
                          </div>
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
                            className="rounded-xl border border-neutral-200/80 bg-white px-2.5 py-3 text-center"
                          >
                            <p className="text-[10px] font-medium text-neutral-500">
                              {s.label}
                            </p>
                            <p className="mt-0.5 font-display text-[11px] font-bold text-[#212121]">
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
      <section className="bg-[#212121] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-white/10 sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
          {c.metrics.map((metric) => (
            <div key={metric.label} className="px-5 py-7 sm:px-6 lg:py-8 text-center lg:text-left">
              <p className="font-display text-3xl font-extrabold tracking-tight text-white tabular-nums">
                {metric.value}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-400">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Rich Visual SaaS Bento Grid (Advantages ONLY) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
            {c.benefitsKicker}
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.025em] text-balance text-[#212121] sm:text-4xl">
            {c.benefitsTitle}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
            {c.benefitsSubtitle}
          </p>
        </div>

        <div className="mt-14 grid gap-5 lg:grid-cols-12">
          {/* Bento 1 — Dark Automation Suite */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#212121] bg-[#212121] p-7 text-white shadow-[0_24px_60px_-22px_rgba(33,33,33,0.45)] sm:p-8 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F1641E] text-white">
                  <Zap className="h-5 w-5" />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  {c.benefits[0].tag}
                </span>
              </div>
              <h3 className="mt-6 font-display text-2xl font-bold tracking-tight">
                {c.benefits[0].title}
              </h3>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-300">
                {c.benefits[0].desc}
              </p>

              {/* Embedded Mini UI */}
              <div className="mt-6 grid gap-2 sm:grid-cols-3">
                {['Brand & Policies', 'Gallery Mockups', 'EN SEO Copy'].map((label) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-xs font-medium text-neutral-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#F1641E]" />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 flex items-center gap-2 border-t border-white/10 pt-4 text-xs font-semibold text-[#FF9B6B]">
              <Check className="h-3.5 w-3.5" />
              <span>{c.benefits[0].highlight}</span>
            </div>
          </div>

          {/* Bento 2 — Hybrid Model Step Graphic */}
          <div className="flex flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E]">
                  <Package className="h-5 w-5" />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  {c.benefits[1].tag}
                </span>
              </div>
              <h3 className="mt-6 font-display text-xl font-bold tracking-tight sm:text-2xl">
                {c.benefits[1].title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                {c.benefits[1].desc}
              </p>

              {/* Embedded Mini Step Graphic */}
              <div className="mt-6 flex items-end gap-2" aria-hidden="true">
                {['$1', '$25', '$49', '$75', '$100'].map((price, idx) => (
                  <div key={price} className="flex flex-1 flex-col items-center gap-1.5">
                    <span
                      className={`w-full rounded-t-lg ${
                        idx === 4
                          ? 'bg-[#F1641E]'
                          : idx >= 2
                            ? 'bg-[#212121]'
                            : 'bg-neutral-200'
                      }`}
                      style={{ height: `${22 + idx * 14}px` }}
                    />
                    <span className="font-mono text-[10px] font-semibold text-neutral-500">
                      {price}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 flex items-center gap-2 border-t border-neutral-100 pt-4 text-xs font-semibold text-[#C94B0F]">
              <Check className="h-3.5 w-3.5" />
              <span>{c.benefits[1].highlight}</span>
            </div>
          </div>

          {/* Bento 3 — 365-Day Streak Dot Grid */}
          <div className="flex flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E]">
                  <CalendarCheck2 className="h-5 w-5" />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  {c.benefits[2].tag}
                </span>
              </div>
              <h3 className="mt-6 font-display text-xl font-bold tracking-tight sm:text-2xl">
                {c.benefits[2].title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                {c.benefits[2].desc}
              </p>

              {/* Embedded Mini Streak Matrix */}
              <div className="mt-6 rounded-xl border border-neutral-100 bg-[#F5F5F5] p-3.5">
                <div className="grid grid-cols-14 gap-1.5" aria-hidden="true">
                  {STREAK_DOTS.map((active, i) => (
                    <span
                      key={i}
                      className={`aspect-square rounded-sm ${
                        active ? 'bg-[#F1641E]' : 'bg-neutral-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-7 flex items-center gap-2 border-t border-neutral-100 pt-4 text-xs font-semibold text-[#C94B0F]">
              <Check className="h-3.5 w-3.5" />
              <span>{c.benefits[2].highlight}</span>
            </div>
          </div>

          {/* Bento 4 — 100 Proven Niches Bar Chart */}
          <div className="flex flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E]">
                  <BarChart3 className="h-5 w-5" />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  {c.benefits[3].tag}
                </span>
              </div>
              <h3 className="mt-6 font-display text-2xl font-bold tracking-tight">
                {c.benefits[3].title}
              </h3>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-600">
                {c.benefits[3].desc}
              </p>

              {/* Embedded Mini Demand Chart */}
              <div className="mt-6 rounded-xl border border-neutral-100 bg-[#F5F5F5] p-4">
                <div className="flex h-16 items-end gap-2" aria-hidden="true">
                  {DEMAND_BARS.map((height, i) => (
                    <span
                      key={i}
                      className={`flex-1 rounded-t-md ${
                        i >= 9 ? 'bg-[#F1641E]' : 'bg-[#212121]/80'
                      }`}
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-7 flex items-center gap-2 border-t border-neutral-100 pt-4 text-xs font-semibold text-[#C94B0F]">
              <Check className="h-3.5 w-3.5" />
              <span>{c.benefits[3].highlight}</span>
            </div>
          </div>

          {/* Bento 5 — Live Mentorship */}
          <div className="flex flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E]">
                  <MessageSquare className="h-5 w-5" />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  {c.benefits[4].tag}
                </span>
              </div>
              <h3 className="mt-6 font-display text-xl font-bold tracking-tight sm:text-2xl">
                {c.benefits[4].title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                {c.benefits[4].desc}
              </p>
            </div>
            <div className="mt-7 flex items-center gap-2 border-t border-neutral-100 pt-4 text-xs font-semibold text-[#C94B0F]">
              <Check className="h-3.5 w-3.5" />
              <span>{c.benefits[4].highlight}</span>
            </div>
          </div>

          {/* Bento 6 — Lifetime Ownership & Certificate */}
          <div className="flex flex-col justify-between rounded-2xl border border-black/[0.07] bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E]">
                  <Award className="h-5 w-5" />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  {c.benefits[5].tag}
                </span>
              </div>
              <h3 className="mt-6 font-display text-xl font-bold tracking-tight sm:text-2xl">
                {c.benefits[5].title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                {c.benefits[5].desc}
              </p>
            </div>
            <div className="mt-7 flex items-center gap-2 border-t border-neutral-100 pt-4 text-xs font-semibold text-[#C94B0F]">
              <Check className="h-3.5 w-3.5" />
              <span>{c.benefits[5].highlight}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Traditional vs Podsy Pro Hybrid Comparison */}
      <section className="border-y border-black/[0.06] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
              {c.modelKicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.025em] text-balance text-[#212121] sm:text-4xl">
              {c.modelTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
              {c.modelSubtitle}
            </p>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-neutral-200 bg-[#F5F5F5] p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-200 text-neutral-600">
                  <X className="h-4 w-4" />
                </span>
                <h3 className="font-display text-lg font-bold text-neutral-700">
                  {c.oldTitle}
                </h3>
              </div>
              <ul className="mt-6 space-y-4">
                {c.oldPoints.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-3 text-sm leading-relaxed text-neutral-600"
                  >
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#212121] bg-[#212121] p-8 text-white shadow-[0_24px_60px_-24px_rgba(33,33,33,0.45)]">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F1641E] text-white">
                  <Check className="h-4 w-4" />
                </span>
                <h3 className="font-display text-lg font-bold text-white">
                  {c.newTitle}
                </h3>
              </div>
              <ul className="mt-6 space-y-4">
                {c.newPoints.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-3 text-sm leading-relaxed text-neutral-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Customer Success Testimonials Carousel */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
            {c.testimonialsKicker}
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.025em] text-balance text-[#212121] sm:text-4xl">
            {c.testimonialsTitle}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
            {c.testimonialsSubtitle}
          </p>
        </div>

        <TestimonialsCarousel items={c.testimonials} />
      </section>

      {/* 6. Single Featured Starter Offer with Live Countdown Timer */}
      <section className="border-y border-black/[0.06] bg-white">
        <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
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
              {/* Left: Offer Summary + Checklist */}
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg bg-[#F1641E] px-3 py-1 text-xs font-bold text-white">
                    {c.offerBadge}
                  </span>
                  <span className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-xs font-medium text-neutral-200">
                    {c.offerSeatsLabel}
                  </span>
                </div>

                <h2 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                  {c.offerTitle}
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base">
                  {c.offerSubtitle}
                </p>

                <ul className="mt-8 grid gap-3 border-t border-white/10 pt-7 sm:grid-cols-2">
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

              {/* Right: Discount Price + Live Countdown + CTA */}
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
                  />
                </div>

                <Link
                  href="/pricing"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-6 py-4 text-sm font-bold text-white shadow-[0_12px_28px_-6px_rgba(241,100,30,0.6)] transition-all hover:-translate-y-0.5 hover:bg-[#D95314]"
                >
                  {c.offerCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <p className="mt-3 text-center text-[11px] leading-relaxed text-neutral-400">
                  {c.offerSeatsNote}
                </p>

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
        </div>
      </section>

      {/* 7. FAQ Accordion */}
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
            {c.faqKicker}
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl">
            {c.faqTitle}
          </h2>
        </div>

        <FaqAccordion faqs={c.faqs} />
      </section>

      {/* 8. Final Conversion Band */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8 lg:pb-24">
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
                className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_10px_28px_-6px_rgba(241,100,30,0.55)] transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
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
      </section>
    </div>
  );
}
