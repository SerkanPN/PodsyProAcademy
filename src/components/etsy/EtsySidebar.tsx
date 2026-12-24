'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  GraduationCap,
  Handshake,
  Heart,
  Image as ImageIcon,
  Key,
  LayoutDashboard,
  Lightbulb,
  List,
  MessageSquare,
  Package,
  Palette,
  PieChart,
  Puzzle,
  Radar,
  Rocket,
  ShoppingBag,
  Store,
  Target,
  TrendingUp,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { ETSY_COPY, type EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';
import { UNIFIED_COPY } from '@/components/etsy/unified-copy';

interface EtsySidebarProps {
  activeView: EtsyViewKey;
  onSelectView: (view: EtsyViewKey) => void;
  locale: EtsyCopyLocale;
  homeUrl: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function EtsySidebar({
  activeView,
  onSelectView,
  locale,
  homeUrl,
  mobileOpen,
  onCloseMobile,
}: EtsySidebarProps) {
  const c = ETSY_COPY[locale].sidebar;
  const uc = UNIFIED_COPY[locale];

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(true);
  const [analyticsOpen, setAnalyticsOpen] = useState(true);
  const [creationOpen, setCreationOpen] = useState(true);
  const [academyOpen, setAcademyOpen] = useState(true);

  const handleNav = (view: EtsyViewKey) => {
    onSelectView(view);
    onCloseMobile();
  };

  const renderLink = (view: EtsyViewKey, icon: React.ReactNode, label: string) => {
    const isActive = activeView === view;
    return (
      <button
        key={view}
        type="button"
        onClick={() => handleNav(view)}
        title={isCollapsed ? label : undefined}
        className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
          isActive
            ? 'bg-[#FFF1EB] font-semibold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
            : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#212121] dark:text-neutral-400 dark:hover:bg-white/[0.06] dark:hover:text-white'
        } ${isCollapsed ? 'justify-center px-2' : ''}`}
      >
        <span className="shrink-0">{icon}</span>
        {!isCollapsed && <span className="truncate">{label}</span>}
        {isCollapsed && (
          <span className="pointer-events-none absolute left-full z-50 ml-2 hidden rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-[#212121] shadow-md group-hover:block dark:border-white/10 dark:bg-[#1A1A1E] dark:text-white">
            {label}
          </span>
        )}
      </button>
    );
  };

  const sidebarBody = (collapsed: boolean) => (
    <>
      <div
        className={`flex h-16 md:h-20 shrink-0 items-center border-b border-neutral-200 px-4 dark:border-white/10 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {!collapsed && (
          <span className="text-xs font-semibold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
            {c.categories}
          </span>
        )}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={collapsed ? c.expand : c.collapse}
          className="hidden rounded-lg border border-neutral-200 bg-[#F5F5F5] p-1.5 text-neutral-600 transition hover:bg-neutral-200/70 hover:text-[#212121] md:inline-flex dark:border-white/10 dark:bg-white/[0.05] dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 md:hidden dark:text-neutral-300 dark:hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-4 overflow-x-hidden overflow-y-auto py-4">
        <div className="px-2">
          {renderLink('dashboard', <LayoutDashboard className="h-4 w-4" />, c.dashboard)}
        </div>

        {collapsed ? (
          <div className="space-y-1.5 border-t border-neutral-200 px-2 pt-3 dark:border-white/10">
            {renderLink('profile', <User className="h-4 w-4" />, c.items.profile)}
            {renderLink('my-favs', <Heart className="h-4 w-4" />, c.items.myFavs)}
            {renderLink('my-shop', <ShoppingBag className="h-4 w-4" />, c.items.myShop)}
            {renderLink('fulfillment', <Package className="h-4 w-4" />, c.items.fulfillment)}
            {renderLink('chrome-extension', <Puzzle className="h-4 w-4" />, c.items.chromeExtension)}
            <div className="my-2 border-t border-neutral-200 dark:border-white/10" />
            {renderLink('keyword-analysis', <Key className="h-4 w-4" />, c.items.keywordAnalysis)}
            {renderLink('trend-analysis', <TrendingUp className="h-4 w-4" />, c.items.trendAnalysis)}
            {renderLink('listing-analysis', <List className="h-4 w-4" />, c.items.listingAnalysis)}
            {renderLink('shop-analysis', <Store className="h-4 w-4" />, c.items.shopAnalysis)}
            {renderLink('competitor-analysis', <Target className="h-4 w-4" />, c.items.competitorAnalysis)}
            {renderLink('market-analysis', <PieChart className="h-4 w-4" />, c.items.marketAnalysis)}
            {renderLink('winner-radar', <Radar className="h-4 w-4" />, c.items.winnerRadar)}
            <div className="my-2 border-t border-neutral-200 dark:border-white/10" />
            {renderLink('tools-studio', <Palette className="h-4 w-4" />, uc.sidebarItems.toolsStudio)}
            {renderLink('ai-mockup', <ImageIcon className="h-4 w-4" />, uc.sidebarItems.mockupStudio)}
            {renderLink('ai-listing', <Rocket className="h-4 w-4" />, uc.sidebarItems.listingPublish)}
            {renderLink('ai-idea', <Lightbulb className="h-4 w-4" />, c.items.ideaStudio)}
            {renderLink('ai-clone', <Copy className="h-4 w-4" />, c.items.cloneStudio)}
            {renderLink('ai-report', <FileText className="h-4 w-4" />, c.items.reportStudio)}
            <div className="my-2 border-t border-neutral-200 dark:border-white/10" />
            {renderLink('academy-courses', <GraduationCap className="h-4 w-4" />, uc.sidebarItems.courses)}
            {renderLink('academy-assistant', <CalendarCheck2 className="h-4 w-4" />, uc.sidebarItems.assistant365)}
            {renderLink('academy-templates', <FileText className="h-4 w-4" />, uc.sidebarItems.templates)}
            {renderLink('academy-leaderboard', <Trophy className="h-4 w-4" />, uc.sidebarItems.leaderboard)}
            {renderLink('academy-community', <MessageSquare className="h-4 w-4" />, uc.sidebarItems.community)}
            {renderLink('academy-partners', <Handshake className="h-4 w-4" />, uc.sidebarItems.partners)}
          </div>
        ) : (
          <div className="space-y-4">
            {/* 1. Profile & Shop */}
            <div>
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex w-full items-center justify-between px-4 py-1.5 text-sm font-semibold text-[#212121] transition-colors hover:text-[#F1641E] dark:text-neutral-200"
              >
                <span>{c.groups.profile}</span>
                {profileOpen ? (
                  <ChevronDown className="h-4 w-4 text-neutral-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-neutral-400" />
                )}
              </button>
              {profileOpen && (
                <div className="mt-1 mr-2 ml-4 space-y-1 border-l border-neutral-200 px-2 dark:border-white/10">
                  {renderLink('profile', <User className="h-4 w-4" />, c.items.profile)}
                  {renderLink('my-favs', <Heart className="h-4 w-4" />, c.items.myFavs)}
                  {renderLink('my-shop', <ShoppingBag className="h-4 w-4" />, c.items.myShop)}
                  {renderLink('fulfillment', <Package className="h-4 w-4" />, c.items.fulfillment)}
                  {renderLink('chrome-extension', <Puzzle className="h-4 w-4" />, c.items.chromeExtension)}
                </div>
              )}
            </div>

            {/* 2. Niche & Market Analysis */}
            <div>
              <button
                type="button"
                onClick={() => setAnalyticsOpen(!analyticsOpen)}
                className="flex w-full items-center justify-between px-4 py-1.5 text-sm font-semibold text-[#212121] transition-colors hover:text-[#F1641E] dark:text-neutral-200"
              >
                <span>{uc.sidebarGroups.analytics}</span>
                {analyticsOpen ? (
                  <ChevronDown className="h-4 w-4 text-neutral-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-neutral-400" />
                )}
              </button>
              {analyticsOpen && (
                <div className="mt-1 mr-2 ml-4 space-y-1 border-l border-neutral-200 px-2 dark:border-white/10">
                  {renderLink('keyword-analysis', <Key className="h-4 w-4" />, c.items.keywordAnalysis)}
                  {renderLink('trend-analysis', <TrendingUp className="h-4 w-4" />, c.items.trendAnalysis)}
                  {renderLink('listing-analysis', <List className="h-4 w-4" />, c.items.listingAnalysis)}
                  {renderLink('shop-analysis', <Store className="h-4 w-4" />, c.items.shopAnalysis)}
                  {renderLink('competitor-analysis', <Target className="h-4 w-4" />, c.items.competitorAnalysis)}
                  {renderLink('market-analysis', <PieChart className="h-4 w-4" />, c.items.marketAnalysis)}
                  {renderLink('winner-radar', <Radar className="h-4 w-4" />, c.items.winnerRadar)}
                </div>
              )}
            </div>

            {/* 3. Creation, Mock-up & Auto-Publish */}
            <div>
              <button
                type="button"
                onClick={() => setCreationOpen(!creationOpen)}
                className="flex w-full items-center justify-between px-4 py-1.5 text-sm font-semibold text-[#212121] transition-colors hover:text-[#F1641E] dark:text-neutral-200"
              >
                <span>{uc.sidebarGroups.creation}</span>
                {creationOpen ? (
                  <ChevronDown className="h-4 w-4 text-neutral-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-neutral-400" />
                )}
              </button>
              {creationOpen && (
                <div className="mt-1 mr-2 ml-4 space-y-1 border-l border-neutral-200 px-2 dark:border-white/10">
                  {renderLink('tools-studio', <Palette className="h-4 w-4" />, uc.sidebarItems.toolsStudio)}
                  {renderLink('ai-mockup', <ImageIcon className="h-4 w-4" />, uc.sidebarItems.mockupStudio)}
                  {renderLink('ai-listing', <Rocket className="h-4 w-4" />, uc.sidebarItems.listingPublish)}
                  {renderLink('ai-idea', <Lightbulb className="h-4 w-4" />, c.items.ideaStudio)}
                  {renderLink('ai-clone', <Copy className="h-4 w-4" />, c.items.cloneStudio)}
                  {renderLink('ai-report', <FileText className="h-4 w-4" />, c.items.reportStudio)}
                </div>
              )}
            </div>

            {/* 4. Academy, Assistant & Community */}
            <div>
              <button
                type="button"
                onClick={() => setAcademyOpen(!academyOpen)}
                className="flex w-full items-center justify-between px-4 py-1.5 text-sm font-semibold text-[#212121] transition-colors hover:text-[#F1641E] dark:text-neutral-200"
              >
                <span>{uc.sidebarGroups.academy}</span>
                {academyOpen ? (
                  <ChevronDown className="h-4 w-4 text-neutral-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-neutral-400" />
                )}
              </button>
              {academyOpen && (
                <div className="mt-1 mr-2 ml-4 space-y-1 border-l border-neutral-200 px-2 dark:border-white/10">
                  {renderLink('academy-courses', <GraduationCap className="h-4 w-4" />, uc.sidebarItems.courses)}
                  {renderLink('academy-assistant', <CalendarCheck2 className="h-4 w-4" />, uc.sidebarItems.assistant365)}
                  {renderLink('academy-templates', <FileText className="h-4 w-4" />, uc.sidebarItems.templates)}
                  {renderLink('academy-leaderboard', <Trophy className="h-4 w-4" />, uc.sidebarItems.leaderboard)}
                  {renderLink('academy-community', <MessageSquare className="h-4 w-4" />, uc.sidebarItems.community)}
                  {renderLink('academy-partners', <Handshake className="h-4 w-4" />, uc.sidebarItems.partners)}
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Clean Exit Back to Marketing Home */}
      <div className="shrink-0 border-t border-neutral-200 p-3 dark:border-white/10">
        <a
          href={homeUrl}
          title={collapsed ? uc.sidebarItems.backHome : undefined}
          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-100 hover:text-[#212121] dark:text-neutral-400 dark:hover:bg-white/[0.06] dark:hover:text-white ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">{uc.sidebarItems.backHome}</span>}
        </a>
      </div>
    </>
  );

  return (
    <>
      <aside
        className={`relative hidden shrink-0 flex-col border-r border-neutral-200 bg-white transition-all duration-300 ease-in-out md:flex dark:border-white/10 dark:bg-[#111114] ${
          isCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {sidebarBody(isCollapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-neutral-200 bg-white dark:border-white/10 dark:bg-[#111114]">
            {sidebarBody(false)}
          </aside>
        </div>
      )}
    </>
  );
}
