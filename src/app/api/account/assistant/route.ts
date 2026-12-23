import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/validation';
import {
  clampDay,
  computeNextUncompletedDay,
  sanitizeChecklistState,
  sanitizeCompletedDays,
  sanitizeDayNotes,
} from '@/lib/assistant/progress';
import { loadAssistantProgress } from '@/lib/assistant/progress.server';

const patchSchema = z.object({
  toggleDay: z.number().int().min(1).max(365).optional(),
  markDayDone: z.boolean().optional(),
  currentFocusDay: z.number().int().min(1).max(365).optional(),
  checklistDay: z.number().int().min(1).max(365).optional(),
  checklistIndices: z.array(z.number().int().min(0).max(20)).max(20).optional(),
  noteDay: z.number().int().min(1).max(365).optional(),
  noteText: z.string().max(2000).optional(),
});

function isMissingTableError(code?: string): boolean {
  return code === '42P01' || code === 'PGRST205';
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const progress = await loadAssistantProgress(user.id, user.created_at);
  return NextResponse.json({ progress });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`assistant:${user.id}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many updates. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid payload' },
      { status: 400 }
    );
  }

  const current = await loadAssistantProgress(user.id, user.created_at);
  const completedSet = new Set(current.completedDays);
  const checklistState = { ...current.checklistState };
  const dayNotes = { ...current.dayNotes };
  let focusDay = current.currentFocusDay;

  if (parsed.data.toggleDay !== undefined) {
    const day = clampDay(parsed.data.toggleDay);
    const shouldComplete =
      parsed.data.markDayDone !== undefined
        ? parsed.data.markDayDone
        : !completedSet.has(day);
    if (shouldComplete) {
      completedSet.add(day);
      if (parsed.data.currentFocusDay === undefined) {
        focusDay = computeNextUncompletedDay(Array.from(completedSet));
      }
    } else {
      completedSet.delete(day);
    }
  }

  if (parsed.data.currentFocusDay !== undefined) {
    focusDay = clampDay(parsed.data.currentFocusDay);
  }

  if (parsed.data.checklistDay !== undefined && parsed.data.checklistIndices !== undefined) {
    const key = String(clampDay(parsed.data.checklistDay));
    const cleaned = Array.from(new Set(parsed.data.checklistIndices)).sort((a, b) => a - b);
    if (cleaned.length > 0) {
      checklistState[key] = cleaned;
    } else {
      delete checklistState[key];
    }
  }

  if (parsed.data.noteDay !== undefined && parsed.data.noteText !== undefined) {
    const key = String(clampDay(parsed.data.noteDay));
    const trimmed = parsed.data.noteText.slice(0, 2000);
    if (trimmed.trim().length > 0) {
      dayNotes[key] = trimmed;
    } else {
      delete dayNotes[key];
    }
  }

  const nextCompleted = sanitizeCompletedDays(Array.from(completedSet));
  const nextChecklist = sanitizeChecklistState(checklistState);
  const nextNotes = sanitizeDayNotes(dayNotes);

  if (!current.tableReady) {
    return NextResponse.json({
      progress: {
        startedAt: current.startedAt,
        currentFocusDay: focusDay,
        completedDays: nextCompleted,
        checklistState: nextChecklist,
        dayNotes: nextNotes,
        tableReady: false,
      },
      persistedToDb: false,
    });
  }

  const { error: upsertError } = await supabase
    .from('daily_assistant_progress')
    .upsert(
      {
        user_id: user.id,
        started_at: current.startedAt,
        current_focus_day: focusDay,
        completed_days: nextCompleted,
        checklist_state: nextChecklist,
        day_notes: nextNotes,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

  if (upsertError) {
    if (isMissingTableError(upsertError.code)) {
      return NextResponse.json({
        progress: {
          startedAt: current.startedAt,
          currentFocusDay: focusDay,
          completedDays: nextCompleted,
          checklistState: nextChecklist,
          dayNotes: nextNotes,
          tableReady: false,
        },
        persistedToDb: false,
      });
    }
    return NextResponse.json({ error: 'Unable to save assistant progress.' }, { status: 500 });
  }

  return NextResponse.json({
    progress: {
      startedAt: current.startedAt,
      currentFocusDay: focusDay,
      completedDays: nextCompleted,
      checklistState: nextChecklist,
      dayNotes: nextNotes,
      tableReady: true,
    },
    persistedToDb: true,
  });
}
