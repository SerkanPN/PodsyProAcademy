'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Sparkles,
} from 'lucide-react';
import { getDailyMission } from '@/lib/assistant/curriculum365';
import {
  computeNextUncompletedDay,
  computeStreak,
  mergeAssistantProgress,
  readLocalAssistantProgress,
  writeLocalAssistantProgress,
  type AssistantProgressState,
} from '@/lib/assistant/progress';
import { normalizeLocale } from '@/lib/i18n/locale';

interface DailyAssistantWidgetProps {
  userId: string;
  locale: string;
  initialProgress: AssistantProgressState;
  assistantHref: string;
}

const WIDGET_COPY = {
  en: {
    kicker: '365-Day Guided Store Assistant',
    streakLabel: 'Day Streak',
    progressLabel: 'Year Progress',
    dayOf: 'Day {day} of 365',
    minutes: '{min} min',
    whyItMatters: 'Why this moves the needle',
    checklistLabel: 'Today’s Action Steps',
    openAssistant: 'Open Full 365-Day Assistant',
    markComplete: 'Mark Day Complete',
    completedBadge: 'Day Completed',
    nextDayHint: 'Next suggested mission: Day {day}',
    allComplete: 'All 365 days completed!',
  },
  tr: {
    kicker: '365 Günlük Mağaza Asistanı',
    streakLabel: 'Günlük Seri',
    progressLabel: 'Yıllık İlerleme',
    dayOf: '{day}. Gün / 365',
    minutes: '{min} dk',
    whyItMatters: 'Bugün neden kritik?',
    checklistLabel: 'Bugünün Adımları',
    openAssistant: '365 Gün Asistanını Aç',
    markComplete: 'Günü Tamamlandı İşaretle',
    completedBadge: 'Gün Tamamlandı',
    nextDayHint: 'Sıradaki görev: {day}. Gün',
    allComplete: '365 günün tamamı tamamlandı!',
  },
  id: {
    kicker: 'Asisten Toko Terpandu 365 Hari',
    streakLabel: 'Rangkaian Hari',
    progressLabel: 'Progres Tahunan',
    dayOf: 'Hari {day} dari 365',
    minutes: '{min} mnt',
    whyItMatters: 'Mengapa langkah ini penting',
    checklistLabel: 'Langkah Hari Ini',
    openAssistant: 'Buka Asisten 365 Hari',
    markComplete: 'Tandai Hari Selesai',
    completedBadge: 'Hari Selesai',
    nextDayHint: 'Misi berikutnya: Hari {day}',
    allComplete: 'Seluruh 365 hari telah selesai!',
  },
};

export function DailyAssistantWidget({
  userId,
  locale,
  initialProgress,
  assistantHref,
}: DailyAssistantWidgetProps) {
  const activeLocale = normalizeLocale(locale);
  const copy = WIDGET_COPY[activeLocale];
  const [progress, setProgress] = useState<AssistantProgressState>(initialProgress);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const local = readLocalAssistantProgress(userId);
    if (local) {
      setProgress((prev) => mergeAssistantProgress(prev, local));
    }
  }, [userId]);

  const activeDay = useMemo(() => {
    return progress.currentFocusDay || computeNextUncompletedDay(progress.completedDays);
  }, [progress.currentFocusDay, progress.completedDays]);

  const mission = useMemo(
    () => getDailyMission(activeDay, activeLocale),
    [activeDay, activeLocale]
  );

  const completedSet = useMemo(
    () => new Set(progress.completedDays),
    [progress.completedDays]
  );
  const isDayDone = completedSet.has(activeDay);
  const checkedIndices = progress.checklistState[String(activeDay)] || [];
  const streak = computeStreak(progress.completedDays);
  const totalDone = progress.completedDays.length;
  const pct = Math.round((totalDone / 365) * 100);

  async function persistPatch(payload: Record<string, unknown>, optimistic: AssistantProgressState) {
    setProgress(optimistic);
    writeLocalAssistantProgress(userId, optimistic);
    setSaving(true);
    try {
      const res = await fetch('/api/account/assistant', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.progress) {
          setProgress(json.progress);
          writeLocalAssistantProgress(userId, json.progress);
        }
      }
    } catch {
      // Local state & localStorage already updated gracefully
    } finally {
      setSaving(false);
    }
  }

  function handleToggleChecklist(idx: number) {
    const exists = checkedIndices.includes(idx);
    const nextIndices = exists
      ? checkedIndices.filter((i) => i !== idx)
      : [...checkedIndices, idx].sort((a, b) => a - b);

    const nextChecklist = { ...progress.checklistState };
    if (nextIndices.length > 0) {
      nextChecklist[String(activeDay)] = nextIndices;
    } else {
      delete nextChecklist[String(activeDay)];
    }

    const optimistic: AssistantProgressState = {
      ...progress,
      checklistState: nextChecklist,
    };

    void persistPatch(
      { checklistDay: activeDay, checklistIndices: nextIndices },
      optimistic
    );
  }

  function handleToggleCompleteDay() {
    const nextDone = !isDayDone;
    const nextCompleted = nextDone
      ? Array.from(new Set([...progress.completedDays, activeDay])).sort((a, b) => a - b)
      : progress.completedDays.filter((d) => d !== activeDay);
    const nextFocus = nextDone ? computeNextUncompletedDay(nextCompleted) : activeDay;

    const optimistic: AssistantProgressState = {
      ...progress,
      completedDays: nextCompleted,
      currentFocusDay: nextFocus,
    };

    void persistPatch(
      {
        toggleDay: activeDay,
        markDayDone: nextDone,
        currentFocusDay: nextFocus,
      },
      optimistic
    );
  }

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-5 sm:flex-row sm:items-center dark:border-white/10">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F1641E]">
            <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.kicker}</span>
          </p>
          <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-mono font-semibold tabular-nums text-[#212121] dark:text-white">
              {copy.dayOf.replace('{day}', String(mission.day))}
            </span>
            {' · '}
            <span>{mission.phase.title[activeLocale]}</span>
            {' · '}
            <span>{mission.categoryLabel}</span>
            {' · '}
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {copy.minutes.replace('{min}', String(mission.estimatedMinutes))}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {copy.streakLabel}
            </p>
            <p className="inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums text-[#212121] dark:text-white">
              <Flame className="h-3.5 w-3.5 text-[#F1641E]" aria-hidden="true" />
              {streak}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {copy.progressLabel}
            </p>
            <p className="font-mono text-sm font-bold tabular-nums text-[#212121] dark:text-white">
              {totalDone}/365 ({pct}%)
            </p>
          </div>
          <a
            href={assistantHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-[#F5F5F5] px-3.5 py-2 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/15 dark:bg-white/[0.06] dark:text-white whitespace-nowrap shrink-0"
          >
            <span>{copy.openAssistant}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Progress Line */}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10">
        <div
          className="h-full rounded-full bg-[#F1641E] transition-all duration-300"
          style={{ width: `${Math.max(pct, totalDone > 0 ? 2 : 0)}%` }}
        />
      </div>

      {/* Mission Body */}
      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-[#212121] dark:text-white">
            {mission.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            {mission.objective}
          </p>

          <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-white/10">
            <p className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
              {copy.whyItMatters}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              {mission.whyItMatters}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <a
              href={mission.actionHref}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314] whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {mission.actionLabel}
            </a>

            <button
              type="button"
              disabled={saving}
              onClick={handleToggleCompleteDay}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition whitespace-nowrap disabled:opacity-60 ${
                isDayDone
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border border-neutral-200 bg-white text-[#212121] hover:border-emerald-500 hover:text-emerald-700 dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:border-emerald-400'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isDayDone ? copy.completedBadge : copy.markComplete}
            </button>
          </div>
        </div>

        {/* Interactive Checklist */}
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            {copy.checklistLabel} ({checkedIndices.length}/{mission.checklist.length})
          </p>
          <ul className="mt-3 space-y-2">
            {mission.checklist.map((stepText, idx) => {
              const checked = checkedIndices.includes(idx);
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => handleToggleChecklist(idx)}
                    className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                      checked
                        ? 'border-emerald-200 bg-emerald-50/60 text-neutral-500 line-through dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-neutral-400'
                        : 'border-neutral-200 bg-[#F5F5F5]/70 text-[#212121] hover:border-[#F1641E]/60 dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-200'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                        checked
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-neutral-300 bg-white dark:border-white/25 dark:bg-transparent'
                      }`}
                    >
                      {checked && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                    </span>
                    <span className="leading-relaxed">{stepText}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
