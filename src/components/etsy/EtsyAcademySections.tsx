'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  FileDown,
  FileText,
  GraduationCap,
  Handshake,
  Lock,
  MessageSquare,
  PlayCircle,
  Trophy,
} from 'lucide-react';
import { Assistant365Client } from '@/components/Assistant365Client';
import { LeaderboardClient } from '@/components/LeaderboardClient';
import { CommunityClient } from '@/components/CommunityClient';
import { PartnersDashboardClient } from '@/components/PartnersDashboardClient';
import { LessonPlayerClient } from '@/components/LessonPlayerClient';
import type { UnifiedWorkspaceData } from '@/lib/workspace/hub.server';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';
import { UNIFIED_COPY } from '@/components/etsy/unified-copy';
import { pickI18n, type Lesson, type UserRole } from '@/lib/types';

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

  const [selectedLesson, setSelectedLesson] = useState<Omit<Lesson, 'video_path'> | null>(null);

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

    if (selectedLesson) {
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedLesson(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#212121] hover:border-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{c.backCourses}</span>
            </button>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
            <span className="font-mono text-xs font-bold text-[#F1641E] uppercase">
              {locale === 'tr' ? 'Ders' : locale === 'id' ? 'Pelajaran' : 'Lesson'}{' '}
              {String(selectedLesson.lesson_number).padStart(2, '0')}
            </span>
            <h2 className="mt-1 font-display text-xl font-bold text-[#212121] dark:text-white">
              {pickI18n(selectedLesson.title_i18n, locale, selectedLesson.slug)}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {pickI18n(selectedLesson.summary_i18n, locale)}
            </p>

            <div className="mt-5">
              <LessonPlayerClient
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
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
            <GraduationCap className="h-6 w-6 text-[#F1641E]" />
            <span>{c.coursesTitle}</span>
          </h1>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{c.coursesSubtitle}</p>
        </div>

        {unifiedData.coursesData.courses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-xs text-neutral-500 dark:border-white/15 dark:bg-[#151518] dark:text-neutral-400">
            {locale === 'tr'
              ? 'Henüz yayınlanmış eğitim modülü bulunmuyor.'
              : locale === 'id'
                ? 'Belum ada modul kursus yang dipublikasikan.'
                : 'No published courses are available yet.'}
          </div>
        ) : (
          <div className="space-y-6">
            {unifiedData.coursesData.courses.map((course) => {
              const courseLessons = unifiedData.coursesData.lessons.filter(
                (l) => l.course_id === course.id
              );
              const unlocked = hasRoleAccess(profile.role, course.required_role as UserRole[]);
              const doneCount = courseLessons.filter((l) => completedSet.has(l.id)).length;
              const pct = courseLessons.length
                ? Math.round((doneCount / courseLessons.length) * 100)
                : 0;

              return (
                <section
                  key={course.id}
                  className="rounded-xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-4 sm:flex-row sm:items-center dark:border-white/10">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
                        {pickI18n(course.title_i18n, locale, course.slug)}
                      </h2>
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        {pickI18n(course.description_i18n, locale)}
                      </p>
                    </div>
                    <div className="min-w-[160px]">
                      <div className="mb-1 flex justify-between text-xs font-semibold tabular-nums">
                        <span>
                          {doneCount}/{courseLessons.length}
                        </span>
                        <span className="font-mono text-[#F1641E]">{pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#F1641E] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {courseLessons.map((lesson) => {
                      const canWatch = unlocked || lesson.is_free_preview;
                      const isDone = completedSet.has(lesson.id);
                      const hasVideo = Boolean(unifiedData.coursesData.lessonHasVideoIds[lesson.id]);
                      const minutes = lesson.duration_seconds
                        ? Math.max(1, Math.round(lesson.duration_seconds / 60))
                        : null;

                      return canWatch ? (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => setSelectedLesson(lesson)}
                          className="flex items-start gap-3 rounded-xl border border-neutral-200 p-4 text-left transition hover:border-[#F1641E] dark:border-white/10 dark:hover:border-[#F1641E]"
                        >
                          <div className="mt-0.5 text-[#F1641E]">
                            {isDone ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                            ) : (
                              <PlayCircle className="h-5 w-5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] font-bold text-[#F1641E]">
                                {String(lesson.lesson_number).padStart(2, '0')}
                              </span>
                              <span className="truncate text-sm font-semibold text-[#212121] dark:text-white">
                                {pickI18n(lesson.title_i18n, locale, lesson.slug)}
                              </span>
                              {hasVideo && (
                                <span className="rounded bg-[#FFF1EB] px-1.5 py-0.5 text-[10px] font-semibold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
                                  VIDEO{minutes ? ` · ${minutes} dk` : ''}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs text-neutral-500 dark:text-neutral-400">
                              {pickI18n(lesson.summary_i18n, locale)}
                            </p>
                          </div>
                        </button>
                      ) : (
                        <a
                          key={lesson.id}
                          href={unifiedData.toolsData.tools[0]?.upgradeHref || '/pricing'}
                          className="flex items-start gap-3 rounded-xl border border-neutral-200/70 bg-neutral-50 p-4 opacity-75 dark:border-white/5 dark:bg-white/[0.02]"
                        >
                          <Lock className="mt-0.5 h-5 w-5 text-neutral-400" />
                          <div className="min-w-0 flex-1">
                            <span className="truncate text-sm font-semibold text-neutral-600 dark:text-neutral-300">
                              {pickI18n(lesson.title_i18n, locale, lesson.slug)}
                            </span>
                            <p className="mt-1 line-clamp-2 text-xs text-neutral-500">
                              {pickI18n(lesson.summary_i18n, locale)}
                            </p>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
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
