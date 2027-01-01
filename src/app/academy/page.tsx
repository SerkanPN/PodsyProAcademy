import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSessionProfile } from '@/lib/auth/guards';
import { AppHeader } from '@/components/AppHeader';
import { AcademyCatalogBrowser } from '@/components/academy/AcademyCatalogBrowser';
import { getSubdomainUrl } from '@/lib/config/domains';
import { resolveAppLocale } from '@/lib/i18n/server-locale';
import type { Course, Lesson } from '@/lib/types';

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

  const completedLessonIds = (progressRows || [])
    .filter((r) => r.is_completed)
    .map((r) => r.lesson_id);

  // Check video availability strictly server-side without exposing raw video_path
  const lessonHasVideoIds: Record<string, boolean> = {};
  try {
    const admin = createAdminClient();
    const { data: videoRows } = await admin
      .from('lessons')
      .select('id, video_path')
      .eq('is_published', true);
    for (const row of videoRows || []) {
      lessonHasVideoIds[row.id] = Boolean(row.video_path && row.video_path.trim().length > 0);
    }
  } catch {
    // Fallback cleanly if service role key is not configured locally
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5] dark:bg-[#0E0E10]">
      <AppHeader active="academy" profile={profile} locale={locale} />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {!profile && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-3.5 dark:border-white/10 dark:bg-[#151518]">
            <p className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              {locale === 'tr'
                ? 'Önizleme dersini ücretsiz izleyebilir veya tüm 6 Faz / 32 Ders erişimi için giriş yapabilirsiniz.'
                : locale === 'id'
                  ? 'Tonton pelajaran pratinjau gratis atau masuk untuk membuka seluruh 6 Fase / 32 Pelajaran.'
                  : 'Watch the free preview lesson or sign in to unlock all 6 Phases / 32 Lessons.'}
            </p>
            <a
              href={getSubdomainUrl('root', '/pricing')}
              className="rounded-lg bg-[#FF751F] px-4 py-2 text-xs font-bold text-[#141414] transition hover:bg-[#ff8538] whitespace-nowrap shrink-0"
            >
              {locale === 'tr'
                ? 'Tam Erişimi Aç'
                : locale === 'id'
                  ? 'Buka Akses Penuh'
                  : 'Unlock Full Access'}
            </a>
          </div>
        )}

        <AcademyCatalogBrowser
          courses={(courses || []) as Course[]}
          lessons={(lessons || []) as Omit<Lesson, 'video_path'>[]}
          completedLessonIds={completedLessonIds}
          lessonHasVideoIds={lessonHasVideoIds}
          userRole={profile?.role || null}
          locale={locale}
          upgradeHref={getSubdomainUrl('root', '/pricing')}
        />
      </main>
    </div>
  );
}
