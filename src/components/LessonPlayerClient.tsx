'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { CheckCircle2, Circle } from 'lucide-react';

export function LessonPlayerClient({
  lessonId,
  userId,
  hasVideo,
  initialCompleted,
}: {
  lessonId: string;
  userId: string | null;
  hasVideo: boolean;
  initialCompleted: boolean;
}) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [saving, setSaving] = useState(false);

  async function toggleComplete() {
    if (!userId) return;
    setSaving(true);
    const next = !completed;
    const supabase = createClient();
    const { error } = await supabase.from('lesson_progress').upsert({
      user_id: userId,
      lesson_id: lessonId,
      is_completed: next,
    });
    if (!error) setCompleted(next);
    setSaving(false);
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm dark:border-slate-800">
        {hasVideo ? (
          <video
            controls
            preload="metadata"
            className="aspect-video w-full"
            src={`/api/video/${lessonId}`}
          />
        ) : (
          <div className="flex aspect-video items-center justify-center p-6 text-center text-sm text-slate-400">
            Video URL has not been attached to this lesson yet. Set it in admin.podsy.pro/academy.
          </div>
        )}
      </div>

      {userId && (
        <div className="flex justify-end">
          <button
            onClick={toggleComplete}
            disabled={saving}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              completed
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            {completed ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Circle className="h-4 w-4" />
            )}
            {completed ? 'Completed' : 'Mark as Complete'}
          </button>
        </div>
      )}
    </div>
  );
}
