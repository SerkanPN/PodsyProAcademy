'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  BarChart3,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FileText,
  GraduationCap,
  Inbox,
  Layers,
  LayoutDashboard,
  Menu,
  Settings,
  Share2,
  Tag,
  Trophy,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SignOutButton } from '@/components/SignOutButton';
import { t3 } from '@/lib/i18n/locale';
import type { AppLocale, Profile } from '@/lib/types';

interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface AdminNavGroup {
  id: string;
  title: string;
  items: AdminNavItem[];
}

export interface AdminWorkspaceLinks {
  home: string;
  dashboard: string;
  academy: string;
  etsy: string;
}

interface AdminShellClientProps {
  profile: Profile;
  locale: AppLocale;
  workspaceLinks: AdminWorkspaceLinks;
  children: React.ReactNode;
}

function getNavGroups(locale: AppLocale): AdminNavGroup[] {
  return [
    {
      id: 'general',
      title: t3(locale, 'Overview', 'Genel', 'Ringkasan'),
      items: [
        {
          href: '/',
          label: t3(locale, 'Overview', 'Genel Bakış', 'Ringkasan'),
          icon: LayoutDashboard,
        },
      ],
    },
    {
      id: 'students-sales',
      title: t3(locale, 'Students & Revenue', 'Öğrenciler & Satış', 'Siswa & Pendapatan'),
      items: [
        {
          href: '/leads',
          label: t3(locale, 'Funnel Leads', 'Funnel Başvuruları', 'Lead Funnel'),
          icon: Inbox,
        },
        {
          href: '/payments',
          label: t3(locale, 'Payments', 'Ödemeler', 'Pembayaran'),
          icon: CreditCard,
        },
        {
          href: '/users',
          label: t3(locale, 'Students', 'Öğrenciler', 'Siswa'),
          icon: Users,
        },
        {
          href: '/progress',
          label: t3(
            locale,
            'Progress & Certificates',
            'İlerleme & Sertifika',
            'Progres & Sertifikat'
          ),
          icon: Award,
        },
        {
          href: '/leaderboard',
          label: t3(locale, 'Top 10 Leaderboard', 'Top 10 Sıralama', 'Top 10 Peringkat'),
          icon: Trophy,
        },
      ],
    },
    {
      id: 'academy-content',
      title: t3(locale, 'Academy & Content', 'Eğitim & İçerik', 'Akademi & Konten'),
      items: [
        {
          href: '/academy',
          label: t3(locale, 'Academy', 'Akademi', 'Akademi'),
          icon: GraduationCap,
        },
        {
          href: '/content',
          label: t3(locale, 'Templates & Partners', 'Şablon & Partner', 'Template & Mitra'),
          icon: Layers,
        },
        {
          href: '/tools',
          label: t3(locale, 'Tools', 'Araçlar', 'Alat'),
          icon: Wrench,
        },
        {
          href: '/analyses',
          label: t3(locale, 'Analysis Pool', 'Analiz Havuzu', 'Pool Analisis'),
          icon: BarChart3,
        },
        {
          href: '/blog',
          label: 'Blog',
          icon: FileText,
        },
      ],
    },
    {
      id: 'commercial-system',
      title: t3(locale, 'Commercial & System', 'Ticari & Sistem', 'Komersial & Sistem'),
      items: [
        {
          href: '/plans',
          label: t3(locale, 'Plans & Pricing', 'Paket & Fiyat', 'Paket & Harga'),
          icon: Tag,
        },
        {
          href: '/affiliate',
          label: t3(locale, 'Affiliate', 'Affiliate', 'Afiliasi'),
          icon: Share2,
        },
        {
          href: '/settings',
          label: t3(locale, 'Settings', 'Ayarlar', 'Pengaturan'),
          icon: Settings,
        },
      ],
    },
  ];
}

function normalizeAdminPath(pathname: string | null): string {
  if (!pathname || pathname === '/admin' || pathname === '/admin/') return '/';
  if (pathname.startsWith('/admin/')) {
    return pathname.slice('/admin'.length);
  }
  return pathname;
}

export function AdminShellClient({
  profile,
  locale,
  workspaceLinks,
  children,
}: AdminShellClientProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const normalizedPath = normalizeAdminPath(pathname);
  const groups = getNavGroups(locale);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isItemActive = (href: string) => {
    if (href === '/') return normalizedPath === '/';
    return normalizedPath === href || normalizedPath.startsWith(`${href}/`);
  };

  let activeGroupTitle = t3(locale, 'Overview', 'Genel', 'Ringkasan');
  let activeItemLabel = t3(locale, 'Overview', 'Genel Bakış', 'Ringkasan');
  for (const group of groups) {
    for (const item of group.items) {
      if (isItemActive(item.href)) {
        activeGroupTitle = group.title;
        activeItemLabel = item.label;
        break;
      }
    }
  }

  const adminConsoleLabel = t3(locale, 'Admin Console', 'Yönetim Paneli', 'Panel Admin');
  const signOutLabel = t3(locale, 'Sign Out', 'Çıkış Yap', 'Keluar');
  const quickLinksTitle = t3(locale, 'Student Portal', 'Öğrenci Portalı', 'Portal Siswa');

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#0B0D14]">
      {/* Brand Zone */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800/90">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 transition-opacity hover:opacity-90"
        >
          <BrandLogo mode="auto" size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Categorized Navigation */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-5"
      >
        {groups.map((group) => (
          <div key={group.id}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-[#F1641E]/10 font-semibold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active
                            ? 'text-[#F1641E]'
                            : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Quick Jump to Student Workspace */}
      <div className="shrink-0 border-t border-slate-200 px-3 py-3.5 dark:border-slate-800/90">
        <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
          {quickLinksTitle}
        </p>
        <div className="space-y-0.5">
          <a
            href={workspaceLinks.dashboard}
            className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
          >
            <span>{t3(locale, 'Student Dashboard', 'Öğrenci Paneli', 'Dasbor Siswa')}</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
          </a>
          <a
            href={workspaceLinks.academy}
            className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
          >
            <span>{t3(locale, 'Live Academy View', 'Canlı Akademi', 'Lihat Akademi')}</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
          </a>
          <a
            href={workspaceLinks.home}
            className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
          >
            <span>podsy.pro</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#07090F] dark:text-slate-100 lg:flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[260px] lg:shrink-0 lg:border-r lg:border-slate-200 dark:lg:border-slate-800/90">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop & Panel */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[272px] max-w-[85vw] border-r border-slate-200 shadow-2xl dark:border-slate-800">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Contextual Admin Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/90 px-4 backdrop-blur-xl dark:border-slate-800/90 dark:bg-[#0B0D14]/90 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-xs sm:text-[13px]"
            >
              <span className="hidden font-medium text-slate-400 dark:text-slate-500 sm:inline whitespace-nowrap">
                {adminConsoleLabel}
              </span>
              <ChevronRight
                className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-600 sm:inline"
                aria-hidden="true"
              />
              <span className="hidden font-medium text-slate-500 dark:text-slate-400 md:inline whitespace-nowrap">
                {activeGroupTitle}
              </span>
              <ChevronRight
                className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-600 md:inline"
                aria-hidden="true"
              />
              <span className="truncate font-semibold text-slate-900 dark:text-white">
                {activeItemLabel}
              </span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <LanguageSwitcher currentLocale={locale} mode="app" />
            <ThemeToggle />
            <span className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 md:inline-flex whitespace-nowrap shrink-0">
              <span className="max-w-[140px] truncate">
                {profile.full_name || profile.email}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#F1641E]">
                {t3(locale, 'Admin', 'Yönetici', 'Admin')}
              </span>
            </span>
            <SignOutButton label={signOutLabel} />
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
