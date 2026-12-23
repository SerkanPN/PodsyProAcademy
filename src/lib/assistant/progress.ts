export interface AssistantProgressState {
  startedAt: string;
  currentFocusDay: number;
  completedDays: number[];
  checklistState: Record<string, number[]>;
  dayNotes: Record<string, string>;
  tableReady: boolean;
}

export function clampDay(day: number): number {
  if (!Number.isFinite(day)) return 1;
  return Math.max(1, Math.min(365, Math.floor(day)));
}

export function sanitizeCompletedDays(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const set = new Set<number>();
  for (const item of raw) {
    const num = Number(item);
    if (Number.isInteger(num) && num >= 1 && num <= 365) {
      set.add(num);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function sanitizeChecklistState(raw: unknown): Record<string, number[]> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const dayNum = Number(k);
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 365) continue;
    if (!Array.isArray(v)) continue;
    const indices = Array.from(
      new Set(
        v
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 0 && n <= 20)
      )
    ).sort((a, b) => a - b);
    if (indices.length > 0) {
      result[String(dayNum)] = indices;
    }
  }
  return result;
}

export function sanitizeDayNotes(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const dayNum = Number(k);
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 365) continue;
    if (typeof v !== 'string') continue;
    const trimmed = v.slice(0, 2000);
    if (trimmed.trim().length > 0) {
      result[String(dayNum)] = trimmed;
    }
  }
  return result;
}

/**
 * Computes the user's "Today's Scheduled Day" (1..365) from their journey start date,
 * and suggests the recommended active day (next uncompleted day or focus day).
 */
export function computeScheduledDay(startedAt: string): number {
  const startMs = Date.parse(startedAt);
  if (!Number.isFinite(startMs)) return 1;
  const elapsedDays = Math.floor((Date.now() - startMs) / (1000 * 60 * 60 * 24));
  return clampDay(elapsedDays + 1);
}

export function computeNextUncompletedDay(completedDays: number[]): number {
  const doneSet = new Set(completedDays);
  for (let d = 1; d <= 365; d++) {
    if (!doneSet.has(d)) return d;
  }
  return 365;
}

export function computeStreak(completedDays: number[]): number {
  if (completedDays.length === 0) return 0;
  const sorted = sanitizeCompletedDays(completedDays);
  const doneSet = new Set(sorted);
  const highest = sorted[sorted.length - 1];
  let streak = 0;
  for (let d = highest; d >= 1; d--) {
    if (doneSet.has(d)) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function getAssistantStorageKey(userId: string): string {
  return `podsypro_assistant_365_${userId}`;
}

export function readLocalAssistantProgress(userId: string): Partial<AssistantProgressState> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getAssistantStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : undefined,
      currentFocusDay:
        typeof parsed.currentFocusDay === 'number' ? clampDay(parsed.currentFocusDay) : undefined,
      completedDays: parsed.completedDays ? sanitizeCompletedDays(parsed.completedDays) : undefined,
      checklistState: parsed.checklistState
        ? sanitizeChecklistState(parsed.checklistState)
        : undefined,
      dayNotes: parsed.dayNotes ? sanitizeDayNotes(parsed.dayNotes) : undefined,
    };
  } catch {
    return null;
  }
}

export function writeLocalAssistantProgress(
  userId: string,
  state: AssistantProgressState
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getAssistantStorageKey(userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeAssistantProgress(
  serverState: AssistantProgressState,
  localState: Partial<AssistantProgressState> | null
): AssistantProgressState {
  if (!localState) return serverState;
  // If database table is ready and has meaningful data, prefer server + union of completions
  if (serverState.tableReady) {
    return serverState;
  }
  return {
    startedAt: localState.startedAt || serverState.startedAt,
    currentFocusDay: localState.currentFocusDay ?? serverState.currentFocusDay,
    completedDays: localState.completedDays ?? serverState.completedDays,
    checklistState: localState.checklistState ?? serverState.checklistState,
    dayNotes: localState.dayNotes ?? serverState.dayNotes,
    tableReady: serverState.tableReady,
  };
}
