import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, hasRoleAccess } from '@/lib/auth/guards';
import { AppHeader } from '@/components/AppHeader';
import { getSubdomainUrl } from '@/lib/config/domains';
import { resolveAppLocale } from '@/lib/i18n/server-locale';
import { pickI18n, type Course, type Lesson, type UserRole } from '@/lib/types';
import { CheckCircle2, Lock, PlayCircle } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AcademyPage() {
  const session = await getSessionProfile();
  const profile = session?.profile || null;
  const locale = await resolveAppLocale(profile?.preferred_locale);
  const supabase = await createClient();

  const [{ data: courses }, { data: lessons }, { data: progressRows }] = await Promise.all([
    supabase
      .from('courses')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('lessons')
      .select(
        'id, course_id, lesson_number, slug, title_i18n, summary_i18n, duration_seconds, resource_pdf_path, is_free_preview, is_published, sort_order, created_at, updated_at'
      )
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    session
      ? supabase
          .from('lesson_progress')
          .select('lesson_id, is_completed')
          .eq('user_id', session.userId)
      : Promise.resolve({ data: [] as { lesson_id: string; is_completed: boolean }[] }),
  ]);

  const completedSet = new Set(
    (progressRows || []).filter((r) => r.is_completed).map((r) => r.lesson_id)
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="academy" profile={profile} locale={locale} />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Podsy Pro Academy
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {profile
                ? `Active role: ${profile.role} • Completed ${completedSet.size} lessons`
                : 'Preview free lessons or sign in to unlock full curriculum.'}
            </p>
          </div>
          {!profile && (
            <a
              href={getSubdomainUrl('root', '/pricing')}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Unlock Full Access
            </a>
          )}
        </div>

        {!courses || courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            No published courses are available yet. Please check back soon.
          </div>
        ) : (
          <div className="space-y-10">
            {(courses as Course[]).map((course) => {
              const courseLessons = ((lessons || []) as Omit<Lesson, 'video_path'>[]).filter(
                (l) => l.course_id === course.id
              );
              const unlocked = profile
                ? hasRoleAccess(profile.role, course.required_role as UserRole[])
                : false;
              const doneCount = courseLessons.filter((l) => completedSet.has(l.id)).length;
              const pct = courseLessons.length
                ? Math.round((doneCount / courseLessons.length) * 100)
                : 0;

              return (
                <section
                  key={course.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        {pickI18n(course.title_i18n, locale, course.slug)}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {pickI18n(course.description_i18n, locale)}
                      </p>
                    </div>
                    <div className="min-w-[160px]">
                      <div className="mb-1 flex justify-between text-xs font-semibold">
                        <span>Progress</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {courseLessons.map((lesson) => {
                      const canWatch = unlocked || lesson.is_free_preview;
                      const isDone = completedSet.has(lesson.id);
                      const inner = (
                        <div
                          className={`flex items-start gap-3 rounded-xl border p-4 transition ${
                            canWatch
                              ? 'border-slate-200 hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-600'
                              : 'border-slate-100 bg-slate-50/70 opacity-75 dark:border-slate-800/60 dark:bg-slate-950/50'
                          }`}
                        >
                          <div className="mt-0.5 text-indigo-600 dark:text-indigo-400">
                            {isDone ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                            ) : canWatch ? (
                              <PlayCircle className="h-5 w-5" />
                            ) : (
                              <Lock className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                                {String(lesson.lesson_number).padStart(2, '0')}
                              </span>
                              <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                {pickI18n(lesson.title_i18n, locale, lesson.slug)}
                              </span>
                              {lesson.is_free_preview && (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  FREE
                                </span>
                              )}
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                              {pickI18n(lesson.summary_i18n, locale)}
                            </p>
                          </div>
                        </div>
                      );

                      return canWatch ? (
                        <Link key={lesson.id} href={`/lessons/${lesson.slug}`}>
                          {inner}
                        </Link>
                      ) : (
                        <a key={lesson.id} href={getSubdomainUrl('root', '/pricing')}>
                          {inner}
                        </a>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
