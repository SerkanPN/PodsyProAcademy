'use client';

import { ArrowRight, Layers } from 'lucide-react';
import { getSubdomainUrl } from '@/lib/config/domains';

interface FunnelShellProps {
  activePage: 'form' | 'join' | 'waitlist';
  ctaLabel: string;
  ctaHref: string;
  children: React.ReactNode;
}

export function FunnelShell({
  activePage,
  ctaLabel,
  ctaHref,
  children,
}: FunnelShellProps) {
  const formUrl = getSubdomainUrl('form');
  const joinUrl = getSubdomainUrl('join');
  const waitlistUrl = getSubdomainUrl('waitlist');
  const rootUrl = getSubdomainUrl('root', '/id');

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#212121] selection:bg-[#F1641E] selection:text-white">
      {/* Minimal Focused Funnel Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#18181B]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href={rootUrl}
            className="inline-flex items-center gap-2.5 text-white transition hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white shadow-sm">
              <Layers className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <div className="leading-tight">
              <span className="block font-display text-sm font-extrabold tracking-tight text-white">
                PodsyPro Academy
              </span>
              <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                Digital Art House
              </span>
            </div>
          </a>

          <nav
            aria-label="Funnel navigation"
            className="hidden items-center gap-1 text-xs font-semibold md:flex"
          >
            <a
              href={formUrl}
              className={`rounded-lg px-3 py-1.5 transition ${
                activePage === 'form'
                  ? 'bg-white/10 text-white'
                  : 'text-neutral-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              Panduan Gratis 2027
            </a>
            <a
              href={joinUrl}
              className={`rounded-lg px-3 py-1.5 transition ${
                activePage === 'join'
                  ? 'bg-white/10 text-white'
                  : 'text-neutral-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              Student Level
            </a>
            <a
              href={waitlistUrl}
              className={`rounded-lg px-3 py-1.5 transition ${
                activePage === 'waitlist'
                  ? 'bg-white/10 text-white'
                  : 'text-neutral-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              High-Class Waitlist
            </a>
          </nav>

          <a
            href={ctaHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#F1641E] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#D95314] sm:px-4"
          >
            <span className="max-w-[155px] truncate sm:max-w-none">{ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>
      </header>

      <main>{children}</main>

      {/* Clean Brand Footer */}
      <footer className="border-t border-white/10 bg-[#18181B] text-neutral-400">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white">
              <Layers className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-white">
                Digital Art House × PodsyPro Academy
              </p>
              <p className="text-xs text-neutral-400">
                Sistem e-commerce global realistis untuk Indonesia • podsy.pro
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium">
            <a href={formUrl} className="transition hover:text-white">
              form.podsy.pro
            </a>
            <a href={joinUrl} className="transition hover:text-white">
              join.podsy.pro
            </a>
            <a href={waitlistUrl} className="transition hover:text-white">
              waitlist.podsy.pro
            </a>
            <a href={rootUrl} className="text-[#FF8A4C] transition hover:text-white">
              podsy.pro →
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
