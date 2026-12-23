import { createClient } from '@/lib/supabase/server';
import {
  clampDay,
  computeNextUncompletedDay,
  sanitizeChecklistState,
  sanitizeCompletedDays,
  sanitizeDayNotes,
  type AssistantProgressState,
} from '@/lib/assistant/progress';

function isMissingTableError(code?: string): boolean {
  return code === '42P01' || code === 'PGRST205';
}

export async function loadAssistantProgress(
  userId: string,
  fallbackCreatedAt?: string
): Promise<AssistantProgressState> {
  const defaultStartedAt = fallbackCreatedAt || new Date().toISOString();
  const fallback: AssistantProgressState = {
    startedAt: defaultStartedAt,
    currentFocusDay: 1,
    completedDays: [],
    checklistState: {},
    dayNotes: {},
    tableReady: true,
  };

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('daily_assistant_progress')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error.code)) {
        return { ...fallback, tableReady: false };
      }
      return fallback;
    }

    if (!data) {
      return fallback;
    }

    const completedDays = sanitizeCompletedDays(data.completed_days);
    const focusDay =
      typeof data.current_focus_day === 'number'
        ? clampDay(data.current_focus_day)
        : computeNextUncompletedDay(completedDays);

    return {
      startedAt: typeof data.started_at === 'string' ? data.started_at : defaultStartedAt,
      currentFocusDay: focusDay,
      completedDays,
      checklistState: sanitizeChecklistState(data.checklist_state),
      dayNotes: sanitizeDayNotes(data.day_notes),
      tableReady: true,
    };
  } catch {
    return fallback;
  }
}
