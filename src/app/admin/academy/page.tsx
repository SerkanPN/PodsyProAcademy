import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { updateLessonVideoAction } from '@/app/admin/actions';
import { pickI18n, type Lesson } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminAcademyPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();
  const { data: lessons } = await admin
    .from('lessons')
    .select('*')
    .order('sort_order', { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Academy Lessons & Self-Hosted Videos
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter either a relative path (combined with Video Base URL in Settings) or a full MP4 URL from your hosting.
        </p>
      </div>

      <div className="space-y-3">
        {((lessons || []) as Lesson[]).map((lesson) => (
          <form
            key={lesson.id}
            action={updateLessonVideoAction}
            className="grid items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-12"
          >
            <input type="hidden" name="lesson_id" value={lesson.id} />
            <div className="lg:col-span-4">
              <span className="text-[11px] font-bold text-indigo-600">
                #{String(lesson.lesson_number).padStart(2, '0')}
              </span>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {pickI18n(lesson.title_i18n, 'en', lesson.slug)}
              </p>
            </div>
            <input
              type="text"
              name="video_path"
              defaultValue={lesson.video_path}
              placeholder="/level1/lesson-01.mp4 or https://..."
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 lg:col-span-5"
            />
            <label className="flex items-center gap-1.5 text-xs lg:col-span-1">
              <input
                type="checkbox"
                name="is_free_preview"
                defaultChecked={lesson.is_free_preview}
              />
              Free
            </label>
            <label className="flex items-center gap-1.5 text-xs lg:col-span-1">
              <input
                type="checkbox"
                name="is_published"
                defaultChecked={lesson.is_published}
              />
              Live
            </label>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 lg:col-span-1"
            >
              Save
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
