'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  Layers,
  Lock,
  Play,
  PlayCircle,
  Search,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import {
  pickI18n,
  type AppLocale,
  type Course,
  type Lesson,
  type UserRole,
} from '@/lib/types';

export type PublicLesson = Omit<Lesson, 'video_path'>;

interface AcademyCatalogBrowserProps {
  courses: Course[];
  lessons: PublicLesson[];
  completedLessonIds: string[];
  lessonHasVideoIds?: Record<string, boolean>;
  userRole: UserRole | null;
  locale: AppLocale;
  upgradeHref: string;
  /** When provided, clicking a lesson invokes this callback (cockpit inline player). Otherwise navigates via Next Link to `/lessons/[slug]`. */
  onSelectLesson?: (lesson: PublicLesson, course: Course) => void;
  /** Controlled or initial phase id to keep user inside the active phase when returning from a video. */
  selectedPhaseId?: string | null;
  onSelectPhaseId?: (courseId: string | null) => void;
  headingTitle?: string;
  headingSubtitle?: string;
}

function hasRoleAccess(userRole: UserRole | null, allowed: UserRole[]): boolean {
  if (!userRole) return false;
  if (userRole === 'admin') return true;
  return allowed.includes(userRole);
}

/** Strips redundant "(Ders 00–05)" or "Faz 1 — " prefix for clean card cover headlines while keeping full fallback. */
function parsePhaseTitle(rawTitle: string, phaseIndex: number): {
  shortTitle: string;
  rangeLabel: string | null;
} {
  const rangeMatch = rawTitle.match(/\(([^)]+)\)\s*$/);
  const rangeLabel = rangeMatch ? rangeMatch[1] : null;
  const withoutRange = rangeLabel
    ? rawTitle.slice(0, rawTitle.lastIndexOf('(')).trim()
    : rawTitle.trim();
  const dashSplit = withoutRange.split(/\s+[—–-]\s+/);
  const shortTitle =
    dashSplit.length > 1 && /^(faz|phase|fase|level)\s*\d+/i.test(dashSplit[0])
      ? dashSplit.slice(1).join(' — ').trim()
      : withoutRange;
  return {
    shortTitle: shortTitle || `Faz ${phaseIndex}`,
    rangeLabel,
  };
}

function formatLessonRange(courseLessons: PublicLesson[], locale: AppLocale): string {
  if (courseLessons.length === 0) return '';
  const nums = courseLessons.map((l) => l.lesson_number).sort((a, b) => a - b);
  const first = String(nums[0]).padStart(2, '0');
  const last = String(nums[nums.length - 1]).padStart(2, '0');
  const word = locale === 'tr' ? 'Ders' : locale === 'id' ? 'Pelajaran' : 'Lessons';
  return first === last ? `${word} ${first}` : `${word} ${first}–${last}`;
}

export function AcademyCatalogBrowser({
  courses,
  lessons,
  completedLessonIds,
  lessonHasVideoIds = {},
  userRole,
  locale,
  upgradeHref,
  onSelectLesson,
  selectedPhaseId: controlledPhaseId,
  onSelectPhaseId,
  headingTitle,
  headingSubtitle,
}: AcademyCatalogBrowserProps) {
  const [internalPhaseId, setInternalPhaseId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const activePhaseId =
    controlledPhaseId !== undefined ? controlledPhaseId : internalPhaseId;

  const setActivePhaseId = (next: string | null) => {
    setSearchQuery('');
    if (onSelectPhaseId) {
      onSelectPhaseId(next);
    } else {
      setInternalPhaseId(next);
    }
  };

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);

  const sortedCourses = useMemo(
    () => [...courses].sort((a, b) => a.sort_order - b.sort_order),
    [courses]
  );

  const lessonsByCourse = useMemo(() => {
    const map = new Map<string, PublicLesson[]>();
    for (const c of sortedCourses) {
      map.set(c.id, []);
    }
    for (const l of lessons) {
      const list = map.get(l.course_id);
      if (list) list.push(l);
    }
    for (const [, list] of map) {
      list.sort((a, b) => a.sort_order - b.sort_order || a.lesson_number - b.lesson_number);
    }
    return map;
  }, [sortedCourses, lessons]);

  const totalLessons = lessons.length;
  const totalCompleted = lessons.filter((l) => completedSet.has(l.id)).length;
  const totalPct = totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0;

  const activeCourse = useMemo(
    () => sortedCourses.find((c) => c.id === activePhaseId) || null,
    [sortedCourses, activePhaseId]
  );
  const activeCourseIndex = useMemo(
    () => (activeCourse ? sortedCourses.findIndex((c) => c.id === activeCourse.id) : -1),
    [sortedCourses, activeCourse]
  );

  const copy = useMemo(() => {
    if (locale === 'tr') {
      return {
        phaseWord: 'FAZ',
        moduleWord: 'MODÜL',
        lessonWord: 'DERS',
        allPhases: 'Tüm Fazlara Dön',
        openPhase: 'Fazı Aç',
        lessonsCount: (n: number) => `${n} Ders`,
        completedLabel: 'Tamamlandı',
        overallProgress: 'Genel İlerleme',
        freePreview: 'Önizleme',
        locked: 'Üyelik Gerekli',
        watchNow: 'Dersi Aç',
        videoReady: 'Video Hazır',
        comingSoon: 'Video Hazırlanıyor',
        minutesShort: 'dk',
        searchPlaceholder: 'Bu fazda ders ara...',
        noCourses: 'Henüz yayınlanmış eğitim fazı bulunmuyor.',
        noLessons: 'Bu fazda eşleşen ders bulunamadı.',
        defaultTitle: 'Podsy Pro Akademi Müfredatı',
        defaultSubtitle:
          'İlerlemek istediğiniz faz kartına tıklayın, ardından o fazın ders kartlarını görüntüleyip izleyin.',
      };
    }
    if (locale === 'id') {
      return {
        phaseWord: 'FASE',
        moduleWord: 'MODUL',
        lessonWord: 'PELAJARAN',
        allPhases: 'Kembali ke Semua Fase',
        openPhase: 'Buka Fase',
        lessonsCount: (n: number) => `${n} Pelajaran`,
        completedLabel: 'Selesai',
        overallProgress: 'Progres Keseluruhan',
        freePreview: 'Pratinjau',
        locked: 'Khusus Anggota',
        watchNow: 'Buka Pelajaran',
        videoReady: 'Video Siap',
        comingSoon: 'Video Segera Hadir',
        minutesShort: 'mnt',
        searchPlaceholder: 'Cari pelajaran di fase ini...',
        noCourses: 'Belum ada fase kursus yang dipublikasikan.',
        noLessons: 'Tidak ada pelajaran yang cocok di fase ini.',
        defaultTitle: 'Kurikulum Podsy Pro Academy',
        defaultSubtitle:
          'Pilih kartu fase untuk membuka daftar kartu pelajaran video di dalamnya.',
      };
    }
    return {
      phaseWord: 'PHASE',
      moduleWord: 'MODULE',
      lessonWord: 'LESSON',
      allPhases: 'Back to All Phases',
      openPhase: 'Open Phase',
      lessonsCount: (n: number) => `${n} Lessons`,
      completedLabel: 'Completed',
      overallProgress: 'Overall Progress',
      freePreview: 'Preview',
      locked: 'Members Only',
      watchNow: 'Open Lesson',
      videoReady: 'Video Ready',
      comingSoon: 'Video Coming Soon',
      minutesShort: 'min',
      searchPlaceholder: 'Search lessons in this phase...',
      noCourses: 'No published phases are available yet.',
      noLessons: 'No matching lessons in this phase.',
      defaultTitle: 'Podsy Pro Academy Curriculum',
      defaultSubtitle:
        'Select any phase card below to browse and watch all video lessons inside that phase.',
    };
  }, [locale]);

  if (sortedCourses.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-12 text-center text-sm text-neutral-500 dark:border-white/15 dark:bg-[#151518] dark:text-neutral-400">
        {copy.noCourses}
      </div>
    );
  }

  // =========================================================================
  // LEVEL 2: LESSONS COVER CARD GRID INSIDE SELECTED PHASE
  // =========================================================================
  if (activeCourse) {
    const phaseNum = activeCourseIndex + 1;
    const rawPhaseTitle = pickI18n(activeCourse.title_i18n, locale, activeCourse.slug);
    const { shortTitle } = parsePhaseTitle(rawPhaseTitle, phaseNum);
    const phaseDesc = pickI18n(activeCourse.description_i18n, locale);
    const phaseLessons = lessonsByCourse.get(activeCourse.id) || [];
    const rangeStr = formatLessonRange(phaseLessons, locale);
    const unlocked = hasRoleAccess(userRole, activeCourse.required_role as UserRole[]);
    const phaseDoneCount = phaseLessons.filter((l) => completedSet.has(l.id)).length;
    const phasePct =
      phaseLessons.length > 0 ? Math.round((phaseDoneCount / phaseLessons.length) * 100) : 0;

    const q = searchQuery.trim().toLowerCase();
    const filteredLessons = q
      ? phaseLessons.filter((l) => {
          const t = pickI18n(l.title_i18n, locale, l.slug).toLowerCase();
          const s = pickI18n(l.summary_i18n, locale).toLowerCase();
          const num = String(l.lesson_number).padStart(2, '0');
          return t.includes(q) || s.includes(q) || num.includes(q);
        })
      : phaseLessons;

    return (
      <div className="space-y-6">
        {/* Top Breadcrumb + Quick Phase Switcher */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => setActivePhaseId(null)}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-[#212121] transition hover:border-[#FF751F] hover:text-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F] dark:border-white/10 dark:bg-[#151518] dark:text-white whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{copy.allPhases}</span>
          </button>

          <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-neutral-200 bg-neutral-100/90 p-1 dark:border-white/10 dark:bg-[#151518]">
            {sortedCourses.map((c, idx) => {
              const isCurrent = c.id === activeCourse.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActivePhaseId(c.id)}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-[#212121] text-white shadow-sm dark:bg-[#FF751F] dark:text-[#141414]'
                      : 'text-neutral-600 hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  {copy.phaseWord} {String(idx + 1).padStart(2, '0')}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Phase Editorial Header Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#212121] via-[#1B1B1E] to-[#141416] p-6 text-white sm:p-7">
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(245,245,245,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,245,245,0.06) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-25 blur-3xl"
            style={{ background: '#FF751F' }}
            aria-hidden="true"
          />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold tracking-wide text-[#FF751F] tabular-nums">
                <span>
                  {copy.phaseWord} {String(phaseNum).padStart(2, '0')}
                </span>
                {rangeStr && (
                  <>
                    <span className="text-white/30" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-neutral-300">{rangeStr}</span>
                  </>
                )}
                <span className="text-white/30" aria-hidden="true">
                  ·
                </span>
                <span className="text-neutral-300">{copy.lessonsCount(phaseLessons.length)}</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-balance text-white sm:text-3xl">
                {shortTitle}
              </h1>
              {phaseDesc && (
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-300">{phaseDesc}</p>
              )}
            </div>

            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto lg:flex-col lg:items-end">
              <div className="min-w-[200px] flex-1 lg:flex-none">
                <div className="mb-1.5 flex items-center justify-between font-mono text-xs font-semibold tabular-nums">
                  <span className="text-neutral-300">
                    {phaseDoneCount}/{phaseLessons.length} {copy.completedLabel}
                  </span>
                  <span className="text-[#FF751F]">{phasePct}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#FF751F] transition-all duration-300"
                    style={{ width: `${phasePct}%` }}
                  />
                </div>
              </div>

              {phaseLessons.length > 4 && (
                <div className="relative w-full sm:w-56">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    className="w-full rounded-lg border border-white/15 bg-black/35 py-2 pr-3 pl-8 text-xs text-white placeholder-neutral-400 focus:border-[#FF751F] focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Lesson Cover Cards Grid (16:9 Studio Cover + Details Footer) */}
        {filteredLessons.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500 dark:border-white/15 dark:bg-[#151518] dark:text-neutral-400">
            {copy.noLessons}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredLessons.map((lesson) => {
              const canWatch = unlocked || lesson.is_free_preview;
              const isDone = completedSet.has(lesson.id);
              const hasVideo = Boolean(lessonHasVideoIds[lesson.id]);
              const lessonTitle = pickI18n(lesson.title_i18n, locale, lesson.slug);
              const lessonSummary = pickI18n(lesson.summary_i18n, locale);
              const numPadded = String(lesson.lesson_number).padStart(2, '0');
              const minutes = lesson.duration_seconds
                ? Math.max(1, Math.round(lesson.duration_seconds / 60))
                : null;
              const progressPct = Math.max(
                4,
                Math.min(100, Math.round(((lesson.lesson_number + 1) / Math.max(totalLessons, 32)) * 100))
              );

              const cardBody = (
                <article
                  className={`group flex h-full flex-col overflow-hidden rounded-xl border transition-all duration-200 ${
                    canWatch
                      ? 'border-neutral-200 bg-white hover:-translate-y-0.5 hover:border-[#FF751F]/80 dark:border-white/10 dark:bg-[#161619] dark:hover:border-[#FF751F]/80'
                      : 'border-neutral-200/80 bg-neutral-50/90 opacity-85 dark:border-white/10 dark:bg-[#141416]'
                  }`}
                >
                  {/* 16:9 Podsy Pro Academy Cover Art */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-[#212121] via-[#1C1C1F] to-[#141416] p-4 sm:p-5 flex flex-col justify-between text-left">
                    {/* Subtle architectural grid */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(245,245,245,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,245,245,0.045) 1px, transparent 1px)',
                        backgroundSize: '28px 28px',
                      }}
                      aria-hidden="true"
                    />
                    {/* Warm brand glow */}
                    <div
                      className="pointer-events-none absolute -top-12 -right-10 h-40 w-40 rounded-full opacity-30 blur-2xl transition-opacity duration-200 group-hover:opacity-45"
                      style={{ background: '#FF751F' }}
                      aria-hidden="true"
                    />
                    {/* Corner technical brackets matching cover studio */}
                    <span
                      className="pointer-events-none absolute top-2.5 left-2.5 h-3 w-3 border-t-2 border-l-2 border-[#FF751F]/50"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute top-2.5 right-2.5 h-3 w-3 border-t-2 border-r-2 border-[#FF751F]/50"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute bottom-3 left-2.5 h-3 w-3 border-b-2 border-l-2 border-[#FF751F]/50"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute right-2.5 bottom-3 h-3 w-3 border-r-2 border-b-2 border-[#FF751F]/50"
                      aria-hidden="true"
                    />

                    {/* Cover Top Row: Brand Logo + Status Play Circle */}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <BrandLogo mode="dark" size="sm" className="!h-4 !max-w-[90px]" />
                        <span className="h-3 w-px bg-white/15 shrink-0" aria-hidden="true" />
                        <span className="font-mono text-[10px] font-semibold tracking-wider text-neutral-400 truncate">
                          ACADEMY
                        </span>
                      </div>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105 ${
                          isDone
                            ? 'bg-emerald-500 text-[#111]'
                            : canWatch
                              ? 'bg-[#FF751F] text-[#141414]'
                              : 'bg-white/10 text-neutral-400'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} />
                        ) : canWatch ? (
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </div>

                    {/* Cover Center: Phase/Lesson Tag + Bold Cover Title */}
                    <div className="relative z-10 my-auto py-2">
                      <p className="font-mono text-[10px] font-bold tracking-wider text-[#FF751F] tabular-nums">
                        {copy.phaseWord} {phaseNum} · {copy.lessonWord} {numPadded}
                      </p>
                      <h3 className="mt-1.5 line-clamp-2 font-display text-base leading-snug font-extrabold text-white sm:text-[17px]">
                        {lessonTitle}
                      </h3>
                      <div className="mt-2.5 h-[3px] w-10 rounded-full bg-[#FF751F]" aria-hidden="true" />
                    </div>

                    {/* Cover Bottom Row: Lesson Index + Brand Domain */}
                    <div className="relative z-10 flex items-center justify-between gap-2 border-t border-white/10 pt-2 font-mono text-[10px] tabular-nums">
                      <span className="font-bold text-white/90">
                        {copy.lessonWord} {numPadded} / {String(Math.max(totalLessons - 1, 31)).padStart(2, '0')}
                      </span>
                      <span className="text-neutral-400">podsy.pro</span>
                    </div>

                    {/* Bottom Orange Progress Line */}
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10" aria-hidden="true">
                      <div
                        className={`h-full transition-all ${
                          isDone ? 'bg-emerald-500' : 'bg-[#FF751F]'
                        }`}
                        style={{ width: isDone ? '100%' : `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Card Footer: Summary & Clean Unboxed Metadata */}
                  <div className="flex flex-1 flex-col justify-between p-4 text-left">
                    <p className="line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                      {lessonSummary}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-neutral-100 pt-3 text-xs dark:border-white/10">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                        {minutes && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {minutes} {copy.minutesShort}
                          </span>
                        )}
                        {minutes && <span aria-hidden="true">·</span>}
                        <span
                          className={
                            isDone
                              ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                              : hasVideo
                                ? 'font-semibold text-[#C94B0F] dark:text-[#FF8A4C]'
                                : 'text-neutral-500 dark:text-neutral-400'
                          }
                        >
                          {isDone
                            ? copy.completedLabel
                            : lesson.is_free_preview
                              ? copy.freePreview
                              : hasVideo
                                ? copy.videoReady
                                : copy.comingSoon}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 font-semibold text-[#212121] transition group-hover:text-[#FF751F] dark:text-white whitespace-nowrap shrink-0">
                        <span>{canWatch ? copy.watchNow : copy.locked}</span>
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </article>
              );

              if (!canWatch) {
                return (
                  <a
                    key={lesson.id}
                    href={upgradeHref}
                    className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]"
                  >
                    {cardBody}
                  </a>
                );
              }

              if (onSelectLesson) {
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onSelectLesson(lesson, activeCourse)}
                    className="block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]"
                  >
                    {cardBody}
                  </button>
                );
              }

              return (
                <Link
                  key={lesson.id}
                  href={`/lessons/${lesson.slug}`}
                  className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]"
                >
                  {cardBody}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // LEVEL 1: PHASES COVER CARD GRID ("Önce Fazların Kartları Görünsün")
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Top Academy Header & Overall Progress */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-[#212121] dark:text-white sm:text-3xl">
            <GraduationCap className="h-6 w-6 text-[#FF751F]" aria-hidden="true" />
            <span>{headingTitle || copy.defaultTitle}</span>
          </h1>
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
            {headingSubtitle || copy.defaultSubtitle}
          </p>
        </div>

        <div className="min-w-[220px] rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#151518]">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold tabular-nums">
            <span className="text-neutral-500 dark:text-neutral-400">{copy.overallProgress}</span>
            <span className="font-mono text-[#FF751F]">
              {totalCompleted}/{totalLessons} · {totalPct}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#FF751F] transition-all duration-300"
              style={{ width: `${totalPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 6 Phase Cards Grid (16:9 Studio Phase Covers + Syllabus Preview) */}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {sortedCourses.map((course, idx) => {
          const phaseNum = idx + 1;
          const phaseLessons = lessonsByCourse.get(course.id) || [];
          const rawTitle = pickI18n(course.title_i18n, locale, course.slug);
          const { shortTitle } = parsePhaseTitle(rawTitle, phaseNum);
          const desc = pickI18n(course.description_i18n, locale);
          const rangeStr = formatLessonRange(phaseLessons, locale);
          const unlocked = hasRoleAccess(userRole, course.required_role as UserRole[]);
          const doneCount = phaseLessons.filter((l) => completedSet.has(l.id)).length;
          const pct =
            phaseLessons.length > 0 ? Math.round((doneCount / phaseLessons.length) * 100) : 0;
          const isPhaseComplete = phaseLessons.length > 0 && doneCount === phaseLessons.length;
          const videoReadyCount = phaseLessons.filter((l) => Boolean(lessonHasVideoIds[l.id])).length;

          return (
            <button
              key={course.id}
              type="button"
              onClick={() => setActivePhaseId(course.id)}
              className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF751F]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F] dark:border-white/10 dark:bg-[#161619] dark:hover:border-[#FF751F]/80"
            >
              {/* 16:9 Podsy Pro Phase Cover Art */}
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-[#212121] via-[#1B1B1E] to-[#141416] p-5 flex flex-col justify-between">
                {/* Architectural Grid */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(245,245,245,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,245,245,0.045) 1px, transparent 1px)',
                    backgroundSize: '30px 30px',
                  }}
                  aria-hidden="true"
                />
                {/* Warm Orange Studio Glow */}
                <div
                  className="pointer-events-none absolute -top-14 -left-14 h-44 w-44 rounded-full opacity-25 blur-2xl transition-opacity duration-200 group-hover:opacity-45"
                  style={{ background: '#FF751F' }}
                  aria-hidden="true"
                />
                {/* Corner Brackets */}
                <span
                  className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5 border-t-2 border-l-2 border-[#FF751F]/55"
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute top-3 right-3 h-3.5 w-3.5 border-t-2 border-r-2 border-[#FF751F]/55"
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute bottom-3.5 left-3 h-3.5 w-3.5 border-b-2 border-l-2 border-[#FF751F]/55"
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute right-3 bottom-3.5 h-3.5 w-3.5 border-r-2 border-b-2 border-[#FF751F]/55"
                  aria-hidden="true"
                />

                {/* Top Row: Podsy Pro Logo + Phase Range Indicator */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <BrandLogo mode="dark" size="sm" className="!h-4 !max-w-[96px]" />
                  <span className="rounded-full bg-[#FF751F] px-2.5 py-0.5 font-mono text-[10px] font-extrabold tracking-wide text-[#141414] tabular-nums whitespace-nowrap shrink-0">
                    {copy.phaseWord} {String(phaseNum).padStart(2, '0')}
                    {rangeStr ? ` · ${rangeStr.replace(/^(Ders|Lessons|Pelajaran)\s+/i, '')}` : ''}
                  </span>
                </div>

                {/* Middle: Module Kicker + Bold Phase Title */}
                <div className="relative z-10 my-auto py-2">
                  <p className="font-mono text-[10px] font-bold tracking-wider text-[#FF751F] tabular-nums">
                    PODSY PRO ACADEMY · {copy.moduleWord} {String(phaseNum).padStart(2, '0')}
                  </p>
                  <h2 className="mt-1.5 line-clamp-2 font-display text-lg leading-snug font-extrabold text-balance text-white sm:text-[19px]">
                    {shortTitle}
                  </h2>
                  <div className="mt-2.5 h-[3px] w-12 rounded-full bg-[#FF751F]" aria-hidden="true" />
                </div>

                {/* Bottom Cover Bar */}
                <div className="relative z-10 flex items-center justify-between gap-2 border-t border-white/10 pt-2 font-mono text-[10px] text-neutral-300 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3 w-3 text-[#FF751F]" aria-hidden="true" />
                    <span>{copy.lessonsCount(phaseLessons.length)}</span>
                  </span>
                  <span className="text-neutral-400">
                    {doneCount}/{phaseLessons.length} · {pct}%
                  </span>
                </div>

                {/* Phase Progress Line */}
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10" aria-hidden="true">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isPhaseComplete ? 'bg-emerald-500' : 'bg-[#FF751F]'
                    }`}
                    style={{ width: `${Math.max(pct, Math.round((phaseNum / sortedCourses.length) * 18))}%` }}
                  />
                </div>
              </div>

              {/* Card Body: Description + First 3 Lesson Titles Preview + CTA */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                    {desc}
                  </p>

                  {phaseLessons.length > 0 && (
                    <ul className="mt-3.5 space-y-1.5 border-t border-neutral-100 pt-3 dark:border-white/10">
                      {phaseLessons.slice(0, 3).map((les) => {
                        const isLesDone = completedSet.has(les.id);
                        return (
                          <li
                            key={les.id}
                            className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300"
                          >
                            <span className="font-mono text-[10px] font-bold text-[#FF751F] tabular-nums shrink-0">
                              {String(les.lesson_number).padStart(2, '0')}
                            </span>
                            <span className="truncate flex-1">
                              {pickI18n(les.title_i18n, locale, les.slug)}
                            </span>
                            {isLesDone && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                                aria-hidden="true"
                              />
                            )}
                          </li>
                        );
                      })}
                      {phaseLessons.length > 3 && (
                        <li className="font-mono text-[10px] text-neutral-400">
                          +{phaseLessons.length - 3}{' '}
                          {locale === 'tr'
                            ? 'ders daha'
                            : locale === 'id'
                              ? 'pelajaran lainnya'
                              : 'more lessons'}
                        </li>
                      )}
                    </ul>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-neutral-100 pt-3.5 text-xs dark:border-white/10">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                    {isPhaseComplete ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {copy.completedLabel}
                      </span>
                    ) : !unlocked ? (
                      <span className="inline-flex items-center gap-1 text-neutral-500">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        {copy.locked}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <PlayCircle className="h-3.5 w-3.5 text-[#FF751F]" aria-hidden="true" />
                        {videoReadyCount > 0
                          ? `${videoReadyCount}/${phaseLessons.length} Video`
                          : rangeStr || copy.lessonsCount(phaseLessons.length)}
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1.5 font-bold text-[#212121] transition group-hover:text-[#FF751F] dark:text-white whitespace-nowrap shrink-0">
                    <span>{copy.openPhase}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
