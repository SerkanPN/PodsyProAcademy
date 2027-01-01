'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  Loader2,
  Save,
} from 'lucide-react';
import { getDailyMission } from '@/lib/assistant/curriculum365';
import {
  clampDay,
  computeNextUncompletedDay,
  computeStreak,
  type AssistantProgressState,
} from '@/lib/assistant/progress';
import { COCKPIT_COPY } from './i18n';
import { authedFetch, type ExtensionLocale } from './types';

interface Assistant365TabProps {
  locale: ExtensionLocale;
  token: string | null;
  onOpenExternalUrl: (url: string) => void;
}

export function Assistant365Tab({
  locale,
  token,
  onOpenExternalUrl,
}: Assistant365TabProps) {
  const t = COCKPIT_COPY[locale].plan365;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  const [progress, setProgress] = useState<AssistantProgressState>({
    startedAt: new Date().toISOString(),
    currentFocusDay: 1,
    completedDays: [],
    checklistState: {},
    dayNotes: {},
    tableReady: true,
  });
  const [activeDay, setActiveDay] = useState(1);
  const [noteDraft, setNoteDraft] = useState('');

  const loadProgress = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authedFetch('/api/account/assistant', token);
      if (res.ok) {
        const json = (await res.json()) as { progress?: AssistantProgressState };
        if (json.progress) {
          setProgress(json.progress);
          const day = clampDay(
            json.progress.currentFocusDay ||
              computeNextUncompletedDay(json.progress.completedDays)
          );
          setActiveDay(day);
          setNoteDraft(json.progress.dayNotes[String(day)] || '');
        }
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  useEffect(() => {
    setNoteDraft(progress.dayNotes[String(activeDay)] || '');
    setSavedNote(false);
  }, [activeDay, progress.dayNotes]);

  const mission = useMemo(() => getDailyMission(activeDay, locale), [activeDay, locale]);
  const isCompleted = progress.completedDays.includes(activeDay);
  const streak = computeStreak(progress.completedDays);
  const pct = Math.round((progress.completedDays.length / 365) * 100);
  const checkedIndices = progress.checklistState[String(activeDay)] || [];

  async function patchProgress(payload: Record<string, unknown>) {
    setSaving(true);
    try {
      const res = await authedFetch('/api/account/assistant', token, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = (await res.json()) as { progress?: AssistantProgressState };
        if (json.progress) setProgress(json.progress);
      }
    } finally {
      setSaving(false);
    }
  }

  function handleToggleCheck(index: number) {
    const next = checkedIndices.includes(index)
      ? checkedIndices.filter((i) => i !== index)
      : [...checkedIndices, index].sort((a, b) => a - b);
    setProgress((prev) => ({
      ...prev,
      checklistState: { ...prev.checklistState, [String(activeDay)]: next },
    }));
    void patchProgress({ checklistDay: activeDay, checklistIndices: next });
  }

  async function handleSaveNote() {
    await patchProgress({ noteDay: activeDay, noteText: noteDraft });
    setSavedNote(true);
    setTimeout(() => setSavedNote(false), 1800);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-neutral-400">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Progress Header */}
      <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#212121] dark:text-white">
            <CalendarCheck className="h-4 w-4 text-[#F1641E]" />
            {t.title}
          </div>
          <span className="inline-flex items-center gap-1 rounded bg-[#FFF1EB] px-2 py-0.5 font-mono text-[10px] font-bold text-[#C94B0F] dark:bg-[#F1641E]/20 dark:text-[#FF9B6B]">
            <Flame className="h-3 w-3" />
            {streak}d {t.streak}
          </span>
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-neutral-500">
          <span>
            {t.completed}: <strong className="font-mono">{progress.completedDays.length}/365</strong>
          </span>
          <span className="font-mono font-bold text-[#212121] dark:text-white">{pct}%</span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-[#F1641E]"
            style={{ width: `${Math.max(2, pct)}%` }}
          />
        </div>

        {/* Day Stepper */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={activeDay <= 1}
            onClick={() => setActiveDay((d) => clampDay(d - 1))}
            className="rounded-lg border border-neutral-200 p-1.5 text-neutral-700 disabled:opacity-40 dark:border-white/10 dark:text-neutral-200"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-center">
            <p className="font-mono text-xs font-extrabold text-[#212121] dark:text-white">
              {t.dayLabel} {activeDay} / 365
            </p>
            <p className="text-[10px] text-neutral-500">{mission.phase.title[locale]}</p>
          </div>
          <button
            type="button"
            disabled={activeDay >= 365}
            onClick={() => setActiveDay((d) => clampDay(d + 1))}
            className="rounded-lg border border-neutral-200 p-1.5 text-neutral-700 disabled:opacity-40 dark:border-white/10 dark:text-neutral-200"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mission Card */}
      <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700 dark:bg-white/10 dark:text-neutral-200">
              {mission.categoryLabel} · {mission.estimatedMinutes}m
            </span>
            <h3 className="mt-1.5 text-xs font-extrabold text-[#212121] dark:text-white">
              {mission.title}
            </h3>
          </div>
        </div>

        <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-300">
          {mission.objective}
        </p>

        {/* Checklist */}
        <div className="mt-3 space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">
            {t.checklistTitle}
          </p>
          {mission.checklist.map((item, idx) => {
            const checked = checkedIndices.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleToggleCheck(idx)}
                className="flex w-full items-start gap-2 rounded-lg border border-neutral-100 bg-neutral-50 p-2 text-left text-[11px] transition hover:border-[#F1641E] dark:border-white/5 dark:bg-white/[0.04]"
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    checked
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-neutral-300 bg-white dark:border-white/20 dark:bg-transparent'
                  }`}
                >
                  {checked && <Check className="h-3 w-3" />}
                </span>
                <span
                  className={
                    checked
                      ? 'text-neutral-400 line-through'
                      : 'text-neutral-800 dark:text-neutral-200'
                  }
                >
                  {item}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void patchProgress({ toggleDay: activeDay, markDayDone: !isCompleted })
            }
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              isCompleted
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-[#F1641E] text-white hover:bg-[#D95314]'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            {isCompleted ? t.markedDone : t.markDone}
          </button>
          <button
            type="button"
            onClick={() => onOpenExternalUrl(mission.actionHref)}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:text-neutral-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Personal Day Notes */}
      <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
        <p className="text-xs font-bold text-[#212121] dark:text-white">{t.notesTitle}</p>
        <textarea
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          rows={2}
          placeholder={t.notesPlaceholder}
          className="mt-2 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs text-[#212121] placeholder:text-neutral-400 focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSaveNote()}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#212121] px-3 py-1.5 text-[11px] font-bold text-white dark:bg-white dark:text-[#111114]"
        >
          <Save className="h-3 w-3" />
          {savedNote ? t.savedNote : t.saveNote}
        </button>
      </div>
    </div>
  );
}
