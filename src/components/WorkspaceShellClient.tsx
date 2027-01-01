'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Handshake,
  Layers,
  LayoutDashboard,
  Menu,
  MessageSquare,
  ShieldCheck,
  Store,
  Trophy,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { SignOutButton } from '@/components/SignOutButton';
import { ThemeToggle } from '@/components/ThemeToggle';
import { normalizeLocale, t3 } from '@/lib/i18n/locale';
import type {
  WorkspaceNavKey,
  WorkspaceNavUrls,
} from '@/components/WorkspaceHeaderBar';
import type { AppLocale, Profile } from '@/lib/types';

interface WorkspaceNavItem {
  key: WorkspaceNavKey;
  label: string;
  href: string;
  icon: LucideIcon;
}

interface WorkspaceNavGroup {
  id: string;
  title: string;
  items: WorkspaceNavItem[];
}

export interface WorkspaceShellClientProps {
  active?: WorkspaceNavKey;
  profile: Profile | null;
  locale?: AppLocale;
  urls: WorkspaceNavUrls & { admin?: string };
  switcherMode?: 'app' | 'marketing';
  banner?: React.ReactNode;
  headerLeft?: React.ReactNode;
  defaultCollapsed?: boolean;
  fullBleed?: boolean;
  darkSurface?: boolean;
  children: React.ReactNode;
}

function getWorkspaceNavGroups(
  locale: AppLocale,
  urls: WorkspaceNavUrls & { admin?: string },
  isAdmin: boolean
): WorkspaceNavGroup[] {
  const groups: WorkspaceNavGroup[] = [
    {
      id: 'workspace',
      title: t3(locale, 'Workspace', 'Çalışma Alanı', 'Ruang Kerja'),
      items: [
        {
          key: 'dashboard',
          label: t3(locale, 'Dashboard', 'Panel', 'Dasbor'),
          href: urls.dashboard,
          icon: LayoutDashboard,
        },
        {
          key: 'etsy',
          label: t3(locale, 'Etsy Suite', 'Etsy Sistemi', 'Sistem Etsy'),
          href: urls.etsy,
          icon: Store,
        },
        {
          key: 'assistant',
          label: t3(locale, '365-Day Assistant', '365 Gün Asistanı', 'Asisten 365 Hari'),
          href: urls.assistant,
          icon: CalendarCheck2,
        },
        {
          key: 'tools',
          label: t3(locale, 'Tools Hub', 'Araçlar', 'Alat'),
          href: urls.tools,
          icon: Wrench,
        },
      ],
    },
    {
      id: 'learning',
      title: t3(locale, 'Academy & Assets', 'Eğitim & Kaynaklar', 'Akademi & Aset'),
      items: [
        {
          key: 'academy',
          label: t3(locale, 'Academy', 'Akademi', 'Akademi'),
          href: urls.academy,
          icon: GraduationCap,
        },
        {
          key: 'templates',
          label: t3(locale, 'Templates', 'Şablonlar', 'Template'),
          href: urls.templates,
          icon: Layers,
        },
      ],
    },
    {
      id: 'community',
      title: t3(locale, 'Community & Growth', 'Topluluk & Ortaklık', 'Komunitas & Mitra'),
      items: [
        {
          key: 'leaderboard',
          label: t3(locale, 'Leaderboard', 'Sıralama', 'Peringkat'),
          href: urls.leaderboard,
          icon: Trophy,
        },
        {
          key: 'community',
          label: t3(locale, 'Community', 'Topluluk', 'Komunitas'),
          href: urls.community,
          icon: MessageSquare,
        },
        {
          key: 'partners',
          label: t3(locale, 'Partners', 'Ortaklar', 'Mitra'),
          href: urls.partners,
          icon: Handshake,
        },
      ],
    },
  ];

  if (isAdmin && urls.admin) {
    groups.push({
      id: 'management',
      title: t3(locale, 'Management', 'Yönetim', 'Manajemen'),
      items: [
        {
          key: 'admin',
          label: t3(locale, 'Admin Console', 'Yönetim Paneli', 'Panel Admin'),
          href: urls.admin,
          icon: ShieldCheck,
        },
      ],
    });
  }

  return groups;
}

export function WorkspaceShellClient({
  active,
  profile,
  locale,
  urls,
  switcherMode = 'app',
  banner,
  headerLeft,
  defaultCollapsed = false,
  fullBleed = false,
  darkSurface = false,
  children,
}: WorkspaceShellClientProps) {
  const activeLocale = locale ?? normalizeLocale(profile?.preferred_locale);
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = profile?.role === 'admin';
  const groups = getWorkspaceNavGroups(activeLocale, urls, isAdmin);

  const adminBadgeLabel = t3(activeLocale, 'ADMIN', 'YÖNETİCİ', 'ADMIN');
  const signOutLabel = t3(activeLocale, 'Sign Out', 'Çıkış Yap', 'Keluar');
  const signInLabel = t3(activeLocale, 'Sign In', 'Giriş Yap', 'Masuk');
  const backHomeLabel = t3(activeLocale, 'Back to podsy.pro', 'Ana Sayfa (podsy.pro)', 'Kembali ke podsy.pro');
  const expandLabel = t3(activeLocale, 'Expand sidebar', 'Menüyü genişlet', 'Perluas sidebar');
  const collapseLabel = t3(activeLocale, 'Collapse sidebar', 'Menüyü daralt', 'Ciutkan sidebar');

  let activeLabel = '';
  for (const group of groups) {
    const match = group.items.find((item) => item.key === active);
    if (match) {
      activeLabel = match.label;
      break;
    }
  }

  const renderSidebarBody = (isCompact: boolean) => (
    <div
      className={`flex h-full flex-col ${
        darkSurface
          ? 'bg-[#111114] text-zinc-200'
          : 'bg-white text-slate-900 dark:bg-[#111114] dark:text-slate-100'
      }`}
    >
      {/* Brand + Collapse Header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b px-4 ${
          darkSurface
            ? 'border-zinc-800/90'
            : 'border-neutral-200/80 dark:border-white/10'
        } ${isCompact ? 'justify-center px-2' : 'justify-between'}`}
      >
        {!isCompact && (
          <a
            href={urls.home}
            aria-label="Podsy Pro"
            className="inline-flex min-w-0 items-center whitespace-nowrap transition-opacity hover:opacity-90"
          >
            <BrandLogo mode={darkSurface ? 'dark' : 'auto'} size="sm" />
          </a>
        )}

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          title={isCompact ? expandLabel : collapseLabel}
          aria-label={isCompact ? expandLabel : collapseLabel}
          className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition lg:inline-flex ${
            darkSurface
              ? 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white'
              : 'border-neutral-200 bg-neutral-50 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white'
          }`}
        >
          {isCompact ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition lg:hidden ${
            darkSurface
              ? 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
              : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white'
          }`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Categorized Vertical Navigation */}
      <nav
        aria-label="Workspace navigation"
        className={`flex-1 overflow-y-auto py-4 ${isCompact ? 'space-y-3 px-2' : 'space-y-5 px-3'}`}
      >
        {groups.map((group, groupIndex) => (
          <div key={group.id}>
            {!isCompact ? (
              <p
                className={`mb-1.5 px-3 text-[11px] font-semibold tracking-wide ${
                  darkSurface
                    ? 'text-zinc-500'
                    : 'text-neutral-400 dark:text-neutral-500'
                }`}
              >
                {group.title}
              </p>
            ) : (
              groupIndex > 0 && (
                <div
                  className={`mx-auto mb-3 h-px w-8 ${
                    darkSurface ? 'bg-zinc-800' : 'bg-neutral-200 dark:bg-white/10'
                  }`}
                />
              )
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = active === item.key;
                return (
                  <li key={item.key}>
                    <a
                      href={item.href}
                      title={isCompact ? item.label : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={`group flex items-center rounded-lg py-2 text-[13px] font-medium transition-colors ${
                        isCompact ? 'justify-center px-2' : 'gap-2.5 px-3'
                      } ${
                        isActive
                          ? darkSurface
                            ? 'bg-[#F1641E]/15 font-semibold text-[#FF9B6B]'
                            : 'bg-[#FFF1EB] font-semibold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                          : darkSurface
                            ? 'text-zinc-400 hover:bg-zinc-800/80 hover:text-white'
                            : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#212121] dark:text-neutral-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          isActive
                            ? 'text-[#F1641E]'
                            : darkSurface
                              ? 'text-zinc-500 group-hover:text-zinc-200'
                              : 'text-neutral-400 group-hover:text-neutral-700 dark:text-neutral-500 dark:group-hover:text-neutral-200'
                        }`}
                        aria-hidden="true"
                      />
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Home Link */}
      <div
        className={`shrink-0 border-t p-3 ${
          darkSurface
            ? 'border-zinc-800/90'
            : 'border-neutral-200/80 dark:border-white/10'
        }`}
      >
        <a
          href={urls.home}
          title={isCompact ? backHomeLabel : undefined}
          className={`flex items-center rounded-lg py-2 text-xs font-medium transition ${
            isCompact ? 'justify-center px-2' : 'gap-2.5 px-3'
          } ${
            darkSurface
              ? 'text-zinc-400 hover:bg-zinc-800/80 hover:text-white'
              : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#212121] dark:text-neutral-400 dark:hover:bg-white/[0.06] dark:hover:text-white'
          }`}
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!isCompact && <span className="truncate">{backHomeLabel}</span>}
        </a>
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen lg:flex ${
        darkSurface
          ? 'bg-[#0D0D0F] text-zinc-100'
          : 'bg-slate-50 text-slate-900 dark:bg-[#0E0E10] dark:text-slate-100'
      }`}
    >
      {/* Desktop Persistent Left Sidebar */}
      <aside
        className={`hidden print:hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0 lg:border-r lg:transition-all lg:duration-200 ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-[252px]'
        } ${
          darkSurface
            ? 'lg:border-zinc-800/90'
            : 'lg:border-neutral-200/80 dark:lg:border-white/10'
        }`}
      >
        {renderSidebarBody(collapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 print:hidden lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <aside
            className={`fixed inset-y-0 left-0 z-50 w-[268px] max-w-[85vw] border-r shadow-2xl ${
              darkSurface
                ? 'border-zinc-800'
                : 'border-neutral-200 dark:border-white/10'
            }`}
          >
            {renderSidebarBody(false)}
          </aside>
        </div>
      )}

      {/* Right Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {banner}

        {/* Minimal Contextual Top Bar — Zero Horizontal Navigation Links */}
        <header
          className={`sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl print:hidden sm:px-6 ${
            darkSurface
              ? 'border-zinc-800/90 bg-[#111114]/90'
              : 'border-neutral-200/80 bg-white/90 dark:border-white/10 dark:bg-[#0E0E10]/90'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition lg:hidden ${
                darkSurface
                  ? 'border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:bg-white/[0.05] dark:text-neutral-200 dark:hover:bg-white/10'
              }`}
            >
              <Menu className="h-4 w-4" />
            </button>

            <a
              href={urls.home}
              aria-label="Podsy Pro"
              className="inline-flex shrink-0 items-center whitespace-nowrap lg:hidden"
            >
              <BrandLogo mode={darkSurface ? 'dark' : 'auto'} size="sm" />
            </a>

            {headerLeft ? (
              <div className="flex min-w-0 items-center gap-2.5">{headerLeft}</div>
            ) : (
              activeLabel && (
                <span
                  className={`hidden truncate text-sm font-semibold lg:inline-block ${
                    darkSurface
                      ? 'text-zinc-100'
                      : 'text-neutral-800 dark:text-neutral-100'
                  }`}
                >
                  {activeLabel}
                </span>
              )
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <LanguageSwitcher currentLocale={activeLocale} mode={switcherMode} />
            <ThemeToggle />
            {profile ? (
              <>
                <a
                  href={urls.dashboard}
                  className={`hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition sm:flex ${
                    darkSurface
                      ? 'border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700'
                      : 'border-neutral-200 bg-[#F5F5F5] text-[#212121] hover:border-neutral-300 dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-200'
                  }`}
                >
                  <span className="max-w-[130px] truncate">
                    {profile.full_name || profile.email}
                  </span>
                  <span className="rounded bg-indigo-600 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                    {active === 'admin' && profile.role === 'admin'
                      ? adminBadgeLabel
                      : profile.role}
                  </span>
                </a>
                <SignOutButton label={signOutLabel} />
              </>
            ) : (
              <Link
                href={urls.login}
                className="shrink-0 whitespace-nowrap rounded-lg bg-[#F1641E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#D95314]"
              >
                {signInLabel}
              </Link>
            )}
          </div>
        </header>

        {/* Page Content */}
        {fullBleed ? (
          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        ) : (
          <div className="min-w-0 flex-1">{children}</div>
        )}
      </div>
    </div>
  );
}
