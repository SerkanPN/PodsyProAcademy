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
          Akademi Dersleri ve Videolar
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Her ders için göreli dosya yolu (Ayarlar ekranındaki Video Sunucu Ana URL&apos;si ile birleşir) veya doğrudan tam MP4 bağlantısı girebilirsiniz.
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
              <span className="text-[11px] font-bold text-[#F1641E]">
                #{String(lesson.lesson_number).padStart(2, '0')}
              </span>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {pickI18n(lesson.title_i18n, 'tr', lesson.slug)}
              </p>
            </div>
            <input
              type="text"
              name="video_path"
              defaultValue={lesson.video_path}
              placeholder="/level1/lesson-01.mp4 veya https://..."
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 lg:col-span-4"
            />
            <label className="flex items-center gap-1.5 text-xs lg:col-span-2">
              <input
                type="checkbox"
                name="is_free_preview"
                defaultChecked={lesson.is_free_preview}
              />
              Önizleme
            </label>
            <label className="flex items-center gap-1.5 text-xs lg:col-span-1">
              <input
                type="checkbox"
                name="is_published"
                defaultChecked={lesson.is_published}
              />
              Yayında
            </label>
            <button
              type="submit"
              className="rounded-lg bg-[#F1641E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D95314] lg:col-span-1"
            >
              Kaydet
            </button>
          </form>
        ))}
        {(!lessons || lessons.length === 0) && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            Henüz kayıtlı ders bulunmuyor.
          </div>
        )}
      </div>
    </div>
  );
}
