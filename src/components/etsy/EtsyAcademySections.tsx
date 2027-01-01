'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  FileDown,
  FileText,
  Handshake,
  Lock,
  MessageSquare,
  Trophy,
} from 'lucide-react';
import { Assistant365Client } from '@/components/Assistant365Client';
import { LeaderboardClient } from '@/components/LeaderboardClient';
import { CommunityClient } from '@/components/CommunityClient';
import { PartnersDashboardClient } from '@/components/PartnersDashboardClient';
import { LessonPlayerClient } from '@/components/LessonPlayerClient';
import {
  AcademyCatalogBrowser,
  type PublicLesson,
} from '@/components/academy/AcademyCatalogBrowser';
import type { UnifiedWorkspaceData } from '@/lib/workspace/hub.server';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';
import { UNIFIED_COPY } from '@/components/etsy/unified-copy';
import { pickI18n, type UserRole } from '@/lib/types';

function hasRoleAccess(userRole: UserRole, allowed: UserRole[]): boolean {
  if (userRole === 'admin') return true;
  return allowed.includes(userRole);
}

interface EtsyAcademySectionsProps {
  activeView: EtsyViewKey;
  locale: EtsyCopyLocale;
  unifiedData: UnifiedWorkspaceData;
  onNavigateView: (view: EtsyViewKey) => void;
}

export function EtsyAcademySections({
  activeView,
  locale,
  unifiedData,
  onNavigateView,
}: EtsyAcademySectionsProps) {
  const c = UNIFIED_COPY[locale].academy;
  const profile = unifiedData.account.profile;

  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<PublicLesson | null>(null);

  if (activeView === 'academy-assistant') {
    return (
      <div className="space-y-4">
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
          <CalendarCheck2 className="h-6 w-6 text-[#F1641E]" />
          <span>{c.assistantTitle}</span>
        </h1>
        <Assistant365Client
          userId={profile.id}
          userName={profile.full_name || profile.email}
          locale={locale}
          initialProgress={unifiedData.account.assistantData.initialProgress}
        />
      </div>
    );
  }

  if (activeView === 'academy-courses') {
    const completedSet = new Set(unifiedData.coursesData.completedLessonIds);
    const orderedLessons = [...unifiedData.coursesData.lessons].sort(
      (a, b) => a.sort_order - b.sort_order || a.lesson_number - b.lesson_number
    );

    if (selectedLesson) {
      const currentCourse = unifiedData.coursesData.courses.find(
        (course) => course.id === selectedLesson.course_id
      );
      const currentIndex = orderedLessons.findIndex((l) => l.id === selectedLesson.id);
      const prevLesson = currentIndex > 0 ? orderedLessons[currentIndex - 1] : null;
      const nextLesson =
        currentIndex >= 0 && currentIndex < orderedLessons.length - 1
          ? orderedLessons[currentIndex + 1]
          : null;

      const canWatchLesson = (les: PublicLesson | null) => {
        if (!les) return false;
        if (les.is_free_preview) return true;
        const course = unifiedData.coursesData.courses.find((item) => item.id === les.course_id);
        return course ? hasRoleAccess(profile.role, course.required_role as UserRole[]) : false;
      };

      const canPrev = canWatchLesson(prevLesson);
      const canNext = canWatchLesson(nextLesson);

      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedPhaseId(selectedLesson.course_id);
                setSelectedLesson(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#212121] transition hover:border-[#FF751F] hover:text-[#FF751F] dark:border-white/10 dark:bg-[#151518] dark:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {locale === 'tr'
                  ? 'Faz Derslerine Dön'
                  : locale === 'id'
                    ? 'Kembali ke Daftar Pelajaran'
                    : 'Back to Phase Lessons'}
              </span>
            </button>

            <div className="flex items-center gap-2">
              {prevLesson && canPrev && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPhaseId(prevLesson.course_id);
                    setSelectedLesson(prevLesson);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-[#212121] transition hover:border-[#FF751F] dark:border-white/10 dark:bg-[#151518] dark:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>
                    {locale === 'tr' ? 'Önceki' : locale === 'id' ? 'Sebelumnya' : 'Previous'} (
                    {String(prevLesson.lesson_number).padStart(2, '0')})
                  </span>
                </button>
              )}
              {nextLesson && canNext && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPhaseId(nextLesson.course_id);
                    setSelectedLesson(nextLesson);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF751F] px-3.5 py-2 text-xs font-bold text-[#141414] transition hover:bg-[#ff8538]"
                >
                  <span>
                    {locale === 'tr' ? 'Sonraki Ders' : locale === 'id' ? 'Berikutnya' : 'Next Lesson'} (
                    {String(nextLesson.lesson_number).padStart(2, '0')})
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold text-[#FF751F] uppercase tabular-nums">
              <span>
                {locale === 'tr' ? 'Ders' : locale === 'id' ? 'Pelajaran' : 'Lesson'}{' '}
                {String(selectedLesson.lesson_number).padStart(2, '0')}
              </span>
              {currentCourse && (
                <>
                  <span className="text-neutral-300 dark:text-white/20" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-sans font-semibold normal-case text-neutral-500 dark:text-neutral-400">
                    {pickI18n(currentCourse.title_i18n, locale, currentCourse.slug)}
                  </span>
                </>
              )}
            </div>
            <h2 className="mt-1.5 font-display text-xl font-extrabold text-[#212121] sm:text-2xl dark:text-white">
              {pickI18n(selectedLesson.title_i18n, locale, selectedLesson.slug)}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {pickI18n(selectedLesson.summary_i18n, locale)}
            </p>

            <div className="mt-5">
              <LessonPlayerClient
                key={selectedLesson.id}
                lessonId={selectedLesson.id}
                userId={profile.id}
                hasVideo={Boolean(unifiedData.coursesData.lessonHasVideoIds[selectedLesson.id])}
                initialCompleted={completedSet.has(selectedLesson.id)}
              />
            </div>

            {selectedLesson.resource_pdf_path && (
              <div className="mt-5 border-t border-neutral-200 pt-4 dark:border-white/10">
                <a
                  href={`/api/storage/signed-url?bucket=lesson-resources&path=${encodeURIComponent(
                    selectedLesson.resource_pdf_path
                  )}`}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#F1641E] hover:underline"
                >
                  <FileDown className="h-4 w-4" />
                  <span>{c.downloadPdf}</span>
                </a>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <AcademyCatalogBrowser
        courses={unifiedData.coursesData.courses}
        lessons={orderedLessons}
        completedLessonIds={unifiedData.coursesData.completedLessonIds}
        lessonHasVideoIds={unifiedData.coursesData.lessonHasVideoIds}
        userRole={profile.role}
        locale={locale}
        upgradeHref={unifiedData.toolsData.tools[0]?.upgradeHref || '/pricing'}
        selectedPhaseId={selectedPhaseId}
        onSelectPhaseId={setSelectedPhaseId}
        onSelectLesson={(lesson, course) => {
          setSelectedPhaseId(course.id);
          setSelectedLesson(lesson);
        }}
        headingTitle={c.coursesTitle}
        headingSubtitle={c.coursesSubtitle}
      />
    );
  }

  if (activeView === 'academy-templates') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
            <FileText className="h-6 w-6 text-[#F1641E]" />
            <span>{c.templatesTitle}</span>
          </h1>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {c.templatesSubtitle}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {unifiedData.templates.map((tpl) => {
            const allowed = hasRoleAccess(profile.role, tpl.required_role as UserRole[]);
            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]"
              >
                <div>
                  <span className="font-mono text-[10px] font-bold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
                    {tpl.category}
                  </span>
                  <h2 className="mt-2 font-display text-base font-bold text-[#212121] dark:text-white">
                    {pickI18n(tpl.title_i18n, locale, tpl.slug)}
                  </h2>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {pickI18n(tpl.description_i18n, locale)}
                  </p>
                </div>

                <div className="mt-5">
                  {allowed ? (
                    <a
                      href={`/api/storage/signed-url?bucket=templates-files&path=${encodeURIComponent(
                        tpl.storage_file_path
                      )}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F1641E] py-2 text-xs font-bold text-white transition hover:bg-[#D95314]"
                    >
                      <FileDown className="h-4 w-4" />
                      <span>{c.downloadBtn}</span>
                    </a>
                  ) : (
                    <a
                      href="/pricing"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-neutral-200 py-2 text-xs font-semibold text-neutral-600 dark:border-white/10 dark:text-neutral-300"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>{c.unlockBtn}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeView === 'academy-leaderboard') {
    return (
      <div className="space-y-4">
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
          <Trophy className="h-6 w-6 text-[#F1641E]" />
          <span>{c.leaderboardTitle}</span>
        </h1>
        <LeaderboardClient
          initialEntries={unifiedData.leaderboard.entries}
          initialSummary={unifiedData.leaderboard.summary}
          locale={locale}
          geoPricing={unifiedData.geoPricing}
        />
      </div>
    );
  }

  if (activeView === 'academy-community') {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
            <MessageSquare className="h-6 w-6 text-[#F1641E]" />
            <span>{c.communityTitle}</span>
          </h1>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {c.communitySubtitle}
          </p>
        </div>
        <CommunityClient
          initialPosts={unifiedData.communityPosts}
          currentUserId={profile.id}
          isAdmin={profile.role === 'admin'}
        />
      </div>
    );
  }

  if (activeView === 'academy-partners') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
            <Handshake className="h-6 w-6 text-[#F1641E]" />
            <span>{c.partnersTitle}</span>
          </h1>
          <button
            type="button"
            onClick={() => onNavigateView('profile')}
            className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#212121] hover:border-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-white"
          >
            {c.profileAccountTitle}
          </button>
        </div>
        <PartnersDashboardClient
          locale={locale}
          refUrl={unifiedData.partnersData.refUrl}
          referralCode={unifiedData.partnersData.referralCode}
          payoutConfigured={unifiedData.partnersData.payoutConfigured}
          payoutMethodLabel={unifiedData.partnersData.payoutMethodLabel}
          accountPayoutUrl={unifiedData.partnersData.accountPayoutUrl}
          commissionRatePercent={unifiedData.partnersData.commissionRatePercent}
          invited={unifiedData.partnersData.invited}
          totalsByCurrency={unifiedData.partnersData.totalsByCurrency}
          links={unifiedData.partnersData.links}
        />
      </div>
    );
  }

  return null;
}
