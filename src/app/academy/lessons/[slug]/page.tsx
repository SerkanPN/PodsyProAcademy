import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile, hasRoleAccess } from '@/lib/auth/guards';
import { AppHeader } from '@/components/AppHeader';
import { LessonPlayerClient } from '@/components/LessonPlayerClient';
import { getSubdomainUrl } from '@/lib/config/domains';
import { t3 } from '@/lib/i18n/locale';
import { resolveAppLocale } from '@/lib/i18n/server-locale';
import { pickI18n, type Lesson, type UserRole } from '@/lib/types';
import { ArrowLeft, FileDown } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getSessionProfile();
  const profile = session?.profile || null;
  const locale = await resolveAppLocale(profile?.preferred_locale);
  const supabase = await createClient();

  const { data: lesson } = await supabase
    .from('lessons')
    .select(
      'id, course_id, lesson_number, slug, title_i18n, summary_i18n, duration_seconds, resource_pdf_path, is_free_preview, is_published, sort_order, created_at, updated_at, courses(required_role, title_i18n)'
    )
    .eq('slug', slug)
    .single();

  if (!lesson || (!lesson.is_published && profile?.role !== 'admin')) {
    notFound();
  }

  const courseRel = Array.isArray(lesson.courses) ? lesson.courses[0] : lesson.courses;
  const required = (courseRel?.required_role || ['level_1', 'level_2', 'admin']) as UserRole[];
  const canWatch =
    lesson.is_free_preview ||
    (profile ? hasRoleAccess(profile.role, required) : false);

  if (!canWatch) {
    redirect(getSubdomainUrl('root', '/pricing'));
  }

  // Check whether a video source exists strictly server-side without exposing video_path
  let hasVideo = false;
  try {
    const admin = createAdminClient();
    const { data: videoRow } = await admin
      .from('lessons')
      .select('video_path')
      .eq('id', lesson.id)
      .maybeSingle();
    hasVideo = Boolean(videoRow?.video_path && videoRow.video_path.trim().length > 0);
  } catch {
    hasVideo = false;
  }

  let isCompleted = false;
  if (session) {
    const { data: prog } = await supabase
      .from('lesson_progress')
      .select('is_completed')
      .eq('user_id', session.userId)
      .eq('lesson_id', lesson.id)
      .single();
    isCompleted = Boolean(prog?.is_completed);
  }

  const typed = lesson as Omit<Lesson, 'video_path'>;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="academy" profile={profile} locale={locale} />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t3(locale, 'Back to Academy', 'Akademiye Dön', 'Kembali ke Akademi')}
        </Link>

        <div className="mb-6">
          <span className="text-xs font-bold uppercase text-indigo-600 dark:text-indigo-400">
            {t3(locale, 'Lesson', 'Ders', 'Pelajaran')} {String(typed.lesson_number).padStart(2, '0')}
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            {pickI18n(typed.title_i18n, locale, typed.slug)}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {pickI18n(typed.summary_i18n, locale)}
          </p>
        </div>

        <LessonPlayerClient
          lessonId={typed.id}
          userId={session?.userId || null}
          hasVideo={hasVideo}
          initialCompleted={isCompleted}
        />

        {typed.resource_pdf_path && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <a
              href={`/api/storage/signed-url?bucket=lesson-resources&path=${encodeURIComponent(
                typed.resource_pdf_path
              )}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <FileDown className="h-4 w-4" />
              Download Lesson Resource (PDF)
            </a>
          </div>
        )}
      </main>
    </div>
  );
}
