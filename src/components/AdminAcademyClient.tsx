'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  createLessonAction,
  deleteLessonAction,
  syncOfficialCurriculumAction,
  updateLessonFullAction,
} from '@/app/admin/actions';
import { pickI18n, type Course, type Lesson } from '@/lib/types';
import { extractYouTubeVideoId } from '@/lib/video/youtube';

interface LessonFormState {
  id?: string;
  course_id: string;
  lesson_number: string;
  slug: string;
  title_tr: string;
  title_en: string;
  title_id: string;
  summary_tr: string;
  summary_en: string;
  summary_id: string;
  video_path: string;
  duration_seconds: string;
  resource_pdf_path: string;
  sort_order: string;
  is_free_preview: boolean;
  is_published: boolean;
}

function makeEmptyForm(defaultCourseId: string): LessonFormState {
  return {
    course_id: defaultCourseId,
    lesson_number: '1',
    slug: '',
    title_tr: '',
    title_en: '',
    title_id: '',
    summary_tr: '',
    summary_en: '',
    summary_id: '',
    video_path: '',
    duration_seconds: '',
    resource_pdf_path: '',
    sort_order: '0',
    is_free_preview: false,
    is_published: true,
  };
}

export function AdminAcademyClient({
  initialCourses,
  initialLessons,
}: {
  initialCourses: Course[];
  initialLessons: Lesson[];
}) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [lessons, setLessons] = useState<Lesson[]>(initialLessons);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>('all');
  const [onlyMissingVideo, setOnlyMissingVideo] = useState(false);
  const [editing, setEditing] = useState<LessonFormState | null>(null);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const publishedCourses = useMemo(
    () => courses.filter((c) => c.is_published).sort((a, b) => a.sort_order - b.sort_order),
    [courses]
  );

  const visibleLessons = useMemo(() => {
    return lessons
      .filter((lesson) => {
        if (selectedCourseFilter !== 'all' && lesson.course_id !== selectedCourseFilter) {
          return false;
        }
        if (onlyMissingVideo && lesson.video_path && lesson.video_path.trim().length > 0) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.sort_order - b.sort_order || a.lesson_number - b.lesson_number);
  }, [lessons, selectedCourseFilter, onlyMissingVideo]);

  const videoStats = useMemo(() => {
    const published = lessons.filter((l) => l.is_published);
    const withVideo = published.filter((l) => l.video_path && l.video_path.trim().length > 0);
    return { total: published.length, ready: withVideo.length };
  }, [lessons]);

  const courseName = (courseId: string) => {
    const c = courses.find((item) => item.id === courseId);
    return c ? pickI18n(c.title_i18n, 'tr', c.slug) : '—';
  };

  function openNew() {
    setFeedback(null);
    const defaultCourse =
      (selectedCourseFilter !== 'all' ? selectedCourseFilter : publishedCourses[0]?.id) ||
      courses[0]?.id ||
      '';
    setEditing(makeEmptyForm(defaultCourse));
  }

  function toggleEdit(lesson: Lesson) {
    setFeedback(null);
    if (editing?.id === lesson.id) {
      setEditing(null);
      return;
    }
    setEditing({
      id: lesson.id,
      course_id: lesson.course_id,
      lesson_number: String(lesson.lesson_number ?? 0),
      slug: lesson.slug,
      title_tr: lesson.title_i18n?.tr || '',
      title_en: lesson.title_i18n?.en || '',
      title_id: lesson.title_i18n?.id || '',
      summary_tr: lesson.summary_i18n?.tr || '',
      summary_en: lesson.summary_i18n?.en || '',
      summary_id: lesson.summary_i18n?.id || '',
      video_path: lesson.video_path || '',
      duration_seconds: lesson.duration_seconds ? String(lesson.duration_seconds) : '',
      resource_pdf_path: lesson.resource_pdf_path || '',
      sort_order: String(lesson.sort_order ?? 0),
      is_free_preview: Boolean(lesson.is_free_preview),
      is_published: Boolean(lesson.is_published),
    });
  }

  async function handleSyncOfficialCurriculum() {
    setSyncing(true);
    setFeedback(null);
    const res = await syncOfficialCurriculumAction();
    setSyncing(false);

    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Müfredat senkronize edilemedi.' });
      return;
    }

    if (res.courses) setCourses(res.courses);
    if (res.lessons) setLessons(res.lessons);
    setEditing(null);
    setSelectedCourseFilter('all');
    setFeedback({
      type: 'ok',
      text: `Müfredat güncellendi: ${res.coursesCount ?? 6} Faz, ${res.lessonsCount ?? 32} Ders (Ders 00–31) ve 32 YouTube video linki yüklendi. Eski dersler temizlendi.`,
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setFeedback(null);

    const parsedLessonNumber =
      editing.lesson_number.trim() !== '' && Number.isFinite(Number(editing.lesson_number))
        ? Number(editing.lesson_number)
        : 0;
    const parsedSortOrder =
      editing.sort_order.trim() !== '' && Number.isFinite(Number(editing.sort_order))
        ? Number(editing.sort_order)
        : 0;

    const payload = {
      course_id: editing.course_id,
      lesson_number: parsedLessonNumber,
      slug: editing.slug,
      title_tr: editing.title_tr,
      title_en: editing.title_en,
      title_id: editing.title_id,
      summary_tr: editing.summary_tr,
      summary_en: editing.summary_en,
      summary_id: editing.summary_id,
      video_path: editing.video_path,
      duration_seconds:
        editing.duration_seconds.trim() === '' ? null : Number(editing.duration_seconds),
      resource_pdf_path: editing.resource_pdf_path.trim() || null,
      sort_order: parsedSortOrder,
      is_free_preview: editing.is_free_preview,
      is_published: editing.is_published,
    };

    const res = editing.id
      ? await updateLessonFullAction({ ...payload, id: editing.id })
      : await createLessonAction(payload);
    setBusy(false);

    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'İşlem başarısız.' });
      return;
    }

    const updatedItem: Lesson = {
      id: editing.id || (res as { id?: string }).id || `new-${Date.now()}`,
      course_id: payload.course_id,
      lesson_number: payload.lesson_number,
      slug: payload.slug.trim().toLowerCase(),
      title_i18n: {
        tr: payload.title_tr || payload.title_en,
        en: payload.title_en || payload.title_tr,
        id: payload.title_id || payload.title_en,
      },
      summary_i18n: {
        tr: payload.summary_tr,
        en: payload.summary_en,
        id: payload.summary_id,
      },
      video_path: payload.video_path,
      duration_seconds: payload.duration_seconds,
      resource_pdf_path: payload.resource_pdf_path,
      is_free_preview: payload.is_free_preview,
      is_published: payload.is_published,
      sort_order: payload.sort_order,
    };

    setLessons((prev) => {
      const next = editing.id
        ? prev.map((l) => (l.id === editing.id ? updatedItem : l))
        : [...prev, updatedItem];
      return next.sort((a, b) => a.sort_order - b.sort_order);
    });
    setEditing(null);
    setFeedback({ type: 'ok', text: editing.id ? 'Ders güncellendi.' : 'Yeni ders eklendi.' });
  }

  async function handleDelete(lessonId: string) {
    setBusy(true);
    setFeedback(null);
    const res = await deleteLessonAction(lessonId);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Ders silinemedi.' });
      return;
    }
    setLessons((prev) => prev.filter((l) => l.id !== lessonId));
    if (editing?.id === lessonId) setEditing(null);
    setConfirmDeleteId(null);
    setFeedback({ type: 'ok', text: 'Ders silindi.' });
  }

  function renderLessonFormFields(form: LessonFormState) {
    const ytId = extractYouTubeVideoId(form.video_path);
    return (
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">
              YouTube Liste Dışı Linki / ID (veya MP4)
            </label>
            <input
              value={form.video_path}
              onChange={(e) => setEditing({ ...form, video_path: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            {ytId && (
              <p className="mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                ✓ YouTube Liste Dışı algılandı (ID: {ytId}) · Korumalı oynatıcı + öğrenci filigranı aktif
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">PDF Kaynak Yolu / HTTPS URL</label>
            <input
              value={form.resource_pdf_path}
              onChange={(e) => setEditing({ ...form, resource_pdf_path: e.target.value })}
              placeholder="/pdfs/ders-01.pdf veya https://..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Faz / Kurs *</label>
            <select
              required
              value={form.course_id}
              onChange={(e) => setEditing({ ...form, course_id: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {pickI18n(c.title_i18n, 'tr', c.slug)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Slug *</label>
            <input
              required
              value={form.slug}
              onChange={(e) => setEditing({ ...form, slug: e.target.value })}
              placeholder="ders-00-baslamadan-once"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Ders No / Sıra</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min={0}
                value={form.lesson_number}
                onChange={(e) => setEditing({ ...form, lesson_number: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                min={0}
                value={form.sort_order}
                onChange={(e) => setEditing({ ...form, sort_order: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Süre (sn)</label>
            <input
              type="number"
              min={0}
              value={form.duration_seconds}
              onChange={(e) => setEditing({ ...form, duration_seconds: e.target.value })}
              placeholder="420"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Başlık (TR) *</label>
            <input
              required
              value={form.title_tr}
              onChange={(e) => setEditing({ ...form, title_tr: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Başlık (EN)</label>
            <input
              value={form.title_en}
              onChange={(e) => setEditing({ ...form, title_en: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Başlık (ID)</label>
            <input
              value={form.title_id}
              onChange={(e) => setEditing({ ...form, title_id: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Açıklama / Özet (TR)</label>
            <textarea
              rows={3}
              value={form.summary_tr}
              onChange={(e) => setEditing({ ...form, summary_tr: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Açıklama / Özet (EN)</label>
            <textarea
              rows={3}
              value={form.summary_en}
              onChange={(e) => setEditing({ ...form, summary_en: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Açıklama / Özet (ID)</label>
            <textarea
              rows={3}
              value={form.summary_id}
              onChange={(e) => setEditing({ ...form, summary_id: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setEditing({ ...form, is_published: e.target.checked })}
              />
              Yayında
            </label>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.is_free_preview}
                onChange={(e) => setEditing({ ...form, is_free_preview: e.target.checked })}
              />
              Ücretsiz Önizleme Dersi
            </label>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Kapat
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
            >
              {busy ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Akademi Dersleri ve Videolar
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            6 Faz / 32 Ders (Ders 00–31) müfredatını ve tüm YouTube Liste Dışı linklerini tek tıkla senkronize edin; düzenlemek için ders kartını yerinde genişletin.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSyncOfficialCurriculum}
            disabled={syncing || busy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Senkronize ediliyor...' : '6 Faz / 32 Ders + Videoları Senkronize Et'}
          </button>
          <button
            type="button"
            onClick={openNew}
            disabled={courses.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Yeni Ders Ekle
          </button>
        </div>
      </div>

      {/* Video Readiness & Phase Filter Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCourseFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              selectedCourseFilter === 'all'
                ? 'bg-[#212121] text-white dark:bg-[#F1641E]'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
            }`}
          >
            Tüm Fazlar ({lessons.length})
          </button>
          {publishedCourses.map((course, idx) => {
            const count = lessons.filter((l) => l.course_id === course.id).length;
            const active = selectedCourseFilter === course.id;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => setSelectedCourseFilter(course.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#F1641E] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                }`}
              >
                Faz {idx + 1} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Video className="h-3.5 w-3.5 text-[#F1641E]" />
            Video: {videoStats.ready}/{videoStats.total}
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={onlyMissingVideo}
              onChange={(e) => setOnlyMissingVideo(e.target.checked)}
            />
            Sadece videosu eksik
          </label>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Top form ONLY when creating a brand-new lesson */}
      {editing && !editing.id && (
        <div className="space-y-4 rounded-2xl border border-[#F1641E]/50 bg-white p-6 shadow-sm dark:border-[#F1641E]/40 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Yeni Ders Oluştur
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {renderLessonFormFields(editing)}
        </div>
      )}

      {/* Lesson cards with inline accordion editing right inside each card */}
      <div className="space-y-2.5">
        {visibleLessons.map((lesson) => {
          const ytId = extractYouTubeVideoId(lesson.video_path);
          const hasVideo = Boolean(lesson.video_path && lesson.video_path.trim().length > 0);
          const isEditingThis = editing?.id === lesson.id;

          return (
            <div
              key={lesson.id}
              className={`rounded-xl border transition ${
                isEditingThis
                  ? 'border-[#F1641E] bg-white shadow-sm dark:border-[#F1641E]/70 dark:bg-slate-900'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#F1641E]">
                      Ders {String(lesson.lesson_number).padStart(2, '0')}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {courseName(lesson.course_id)}
                    </span>
                    {lesson.is_published ? (
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                        Yayında
                      </span>
                    ) : (
                      <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        Taslak
                      </span>
                    )}
                    {lesson.is_free_preview && (
                      <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300">
                        Önizleme
                      </span>
                    )}
                    {hasVideo ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Video Hazır
                      </span>
                    ) : (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                        Video Bekliyor
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                    {pickI18n(lesson.title_i18n, 'tr', lesson.slug)}
                  </p>
                  {lesson.summary_i18n?.tr && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {lesson.summary_i18n.tr}
                    </p>
                  )}
                  <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                    {ytId
                      ? `YouTube Liste Dışı · ${ytId} (Korumalı + Filigran)`
                      : lesson.video_path || 'Video tanımlı değil — Düzenle ile YouTube Liste Dışı linki yapıştırın'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleEdit(lesson)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      isEditingThis
                        ? 'border-[#F1641E] bg-[#F1641E] text-white'
                        : 'border-slate-300 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {isEditingThis ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        Kapat
                      </>
                    ) : (
                      <>
                        <Pencil className="h-3.5 w-3.5" />
                        Düzenle
                        <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                      </>
                    )}
                  </button>
                  {confirmDeleteId === lesson.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(lesson.id)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                      >
                        Sil
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[11px] text-slate-500 hover:text-slate-900"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(lesson.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      aria-label="Dersi sil"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {isEditingThis && editing && (
                <div className="border-t border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/50 rounded-b-xl">
                  {renderLessonFormFields(editing)}
                </div>
              )}
            </div>
          );
        })}
        {visibleLessons.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            Bu filtrede gösterilecek ders bulunmuyor.
          </div>
        )}
      </div>
    </div>
  );
}
