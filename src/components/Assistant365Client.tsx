'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Lightbulb,
  Save,
  Search,
  Sparkles,
  StickyNote,
} from 'lucide-react';
import {
  ASSISTANT_PHASES,
  getAllDailyMissions,
  type AssistantPhaseId,
} from '@/lib/assistant/curriculum365';
import {
  clampDay,
  computeNextUncompletedDay,
  computeScheduledDay,
  computeStreak,
  mergeAssistantProgress,
  readLocalAssistantProgress,
  writeLocalAssistantProgress,
  type AssistantProgressState,
} from '@/lib/assistant/progress';
import { normalizeLocale } from '@/lib/i18n/locale';

interface Assistant365ClientProps {
  userId: string;
  userName: string;
  locale: string;
  initialProgress: AssistantProgressState;
}

const COPY = {
  en: {
    kicker: 'Podsy Pro · Daily Store Execution System',
    title: '365-Day Store Building Assistant',
    subtitle:
      'One focused daily mission every single day for a full year—paired directly with your Podsy Pro studios, templates, and SEO playbook.',
    metricActiveDay: 'Active Mission Day',
    metricCompleted: 'Days Completed',
    metricStreak: 'Current Streak',
    metricScheduled: 'Calendar Day Since Start',
    jumpToday: 'Jump to Recommended Day',
    prevDay: 'Previous Day',
    nextDay: 'Next Day',
    dayLabel: 'Day {day} of 365',
    minutes: '~{min} min',
    whyItMatters: 'Why This Matters Today',
    checklistHeading: 'Execution Checklist',
    proTipLabel: 'Assistant Pro Tip',
    notesHeading: 'Personal Notes for Day {day}',
    notesPlaceholder:
      'Log listing links, niche ideas, keywords, or metrics from today’s sprint...',
    saveNote: 'Save Note',
    noteSaved: 'Saved',
    completeAndNext: 'Complete Day {day} & Advance',
    completedDone: 'Day {day} Completed (Click to Undo)',
    roadmapHeading: 'Full 365-Day Interactive Roadmap',
    roadmapSub:
      'Select any phase or click any day tile (1–365) to inspect its task, launch tools, or track progress.',
    filterAll: 'All Days (365)',
    filterRemaining: 'Remaining',
    filterCompleted: 'Completed',
    allPhases: 'All Phases',
    searchPlaceholder: 'Search any day mission, tool, or topic...',
    noResults: 'No daily missions match your search or filter.',
    phaseProgress: '{done} / {total} done',
    statusDone: 'Done',
    statusCurrent: 'Active',
    statusUpcoming: 'Pending',
  },
  tr: {
    kicker: 'Podsy Pro · Günlük Mağaza Uygulama Asistanı',
    title: '365 Günlük Mağaza Kurma Asistanı',
    subtitle:
      'Bir yıl boyunca her gün tek ve net bir görevle ilerleyin—Podsy Pro ürün stüdyoları, şablonlar ve Etsy SEO adımları doğrudan göreve bağlıdır.',
    metricActiveDay: 'Aktif Görev Günü',
    metricCompleted: 'Tamamlanan Gün',
    metricStreak: 'Kesintisiz Seri',
    metricScheduled: 'Başlangıçtan Bu Yana',
    jumpToday: 'Önerilen Güne Dön',
    prevDay: 'Önceki Gün',
    nextDay: 'Sonraki Gün',
    dayLabel: '{day}. Gün / 365',
    minutes: '~{min} dk',
    whyItMatters: 'Bu Adım Neden Önemli?',
    checklistHeading: 'Günlük Uygulama Adımları',
    proTipLabel: 'Asistan İpucu',
    notesHeading: '{day}. Gün Kişisel Notlarınız',
    notesPlaceholder:
      'Bugün yüklediğiniz ürün linklerini, niş fikirlerini veya anahtar kelimeleri buraya not edin...',
    saveNote: 'Notu Kaydet',
    noteSaved: 'Kaydedildi',
    completeAndNext: '{day}. Günü Tamamla ve İlerle',
    completedDone: '{day}. Gün Tamamlandı (Geri Al)',
    roadmapHeading: '365 Günlük Etkileşimli Yol Haritası',
    roadmapSub:
      'Herhangi bir fazı filtreleyin veya 1–365 arasındaki herhangi bir güne tıklayarak o günün görevini açın.',
    filterAll: 'Tüm Günler (365)',
    filterRemaining: 'Kalanlar',
    filterCompleted: 'Tamamlananlar',
    allPhases: 'Tüm Fazlar',
    searchPlaceholder: 'Görev, araç veya konu başlığı ara...',
    noResults: 'Aramanızla eşleşen günlük görev bulunamadı.',
    phaseProgress: '{done} / {total} tamamlandı',
    statusDone: 'Tamam',
    statusCurrent: 'Aktif',
    statusUpcoming: 'Bekliyor',
  },
  id: {
    kicker: 'Podsy Pro · Sistem Eksekusi Toko Harian',
    title: 'Asisten Toko Terpandu 365 Hari',
    subtitle:
      'Satu misi harian yang jelas setiap hari selama setahun penuh—terhubung langsung dengan studio alat, template, dan panduan SEO Podsy Pro.',
    metricActiveDay: 'Hari Misi Aktif',
    metricCompleted: 'Hari Selesai',
    metricStreak: 'Rangkaian Aktif',
    metricScheduled: 'Hari Sejak Mulai',
    jumpToday: 'Buka Hari Rekomendasi',
    prevDay: 'Hari Sebelumnya',
    nextDay: 'Hari Berikutnya',
    dayLabel: 'Hari {day} dari 365',
    minutes: '~{min} mnt',
    whyItMatters: 'Mengapa Langkah Ini Penting',
    checklistHeading: 'Daftar Periksa Eksekusi',
    proTipLabel: 'Tips Pro Asisten',
    notesHeading: 'Catatan Pribadi Hari {day}',
    notesPlaceholder:
      'Catat tautan listing, ide niche, atau kata kunci dari sprint hari ini...',
    saveNote: 'Simpan Catatan',
    noteSaved: 'Tersimpan',
    completeAndNext: 'Selesaikan Hari {day} & Lanjut',
    completedDone: 'Hari {day} Selesai (Klik untuk Batal)',
    roadmapHeading: 'Peta Jalan Interaktif 365 Hari',
    roadmapSub:
      'Pilih fase atau klik kotak hari (1–365) mana pun untuk membuka misi dan alat terkait.',
    filterAll: 'Semua Hari (365)',
    filterRemaining: 'Tersisa',
    filterCompleted: 'Selesai',
    allPhases: 'Semua Fase',
    searchPlaceholder: 'Cari misi harian, alat, atau topik...',
    noResults: 'Tidak ada misi harian yang cocok dengan filter Anda.',
    phaseProgress: '{done} / {total} selesai',
    statusDone: 'Selesai',
    statusCurrent: 'Aktif',
    statusUpcoming: 'Menunggu',
  },
};

export function Assistant365Client({
  userId,
  userName,
  locale,
  initialProgress,
}: Assistant365ClientProps) {
  const activeLocale = normalizeLocale(locale);
  const copy = COPY[activeLocale];

  const [progress, setProgress] = useState<AssistantProgressState>(initialProgress);
  const [selectedDay, setSelectedDay] = useState<number>(() =>
    clampDay(
      initialProgress.currentFocusDay ||
        computeNextUncompletedDay(initialProgress.completedDays)
    )
  );
  const [noteDraft, setNoteDraft] = useState<string>(
    initialProgress.dayNotes[String(selectedDay)] || ''
  );
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [busy, setBusy] = useState(false);

  // Explorer filters
  const [phaseFilter, setPhaseFilter] = useState<'all' | AssistantPhaseId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'remaining' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const local = readLocalAssistantProgress(userId);
    if (local) {
      const merged = mergeAssistantProgress(initialProgress, local);
      setProgress(merged);
      const initialFocus = clampDay(
        merged.currentFocusDay || computeNextUncompletedDay(merged.completedDays)
      );
      setSelectedDay(initialFocus);
      setNoteDraft(merged.dayNotes[String(initialFocus)] || '');
    }
  }, [userId, initialProgress]);

  useEffect(() => {
    setNoteDraft(progress.dayNotes[String(selectedDay)] || '');
    setNoteSavedToast(false);
  }, [selectedDay, progress.dayNotes]);

  const allMissions = useMemo(
    () => getAllDailyMissions(activeLocale),
    [activeLocale]
  );

  const completedSet = useMemo(
    () => new Set(progress.completedDays),
    [progress.completedDays]
  );

  const recommendedDay = useMemo(
    () => computeNextUncompletedDay(progress.completedDays),
    [progress.completedDays]
  );
  const scheduledDay = useMemo(
    () => computeScheduledDay(progress.startedAt),
    [progress.startedAt]
  );
  const streak = useMemo(
    () => computeStreak(progress.completedDays),
    [progress.completedDays]
  );
  const totalDone = progress.completedDays.length;
  const pct = Math.round((totalDone / 365) * 100);

  const activeMission = allMissions[selectedDay - 1] || allMissions[0];
  const isSelectedDone = completedSet.has(selectedDay);
  const checkedIndices = progress.checklistState[String(selectedDay)] || [];

  async function persistPatch(
    payload: Record<string, unknown>,
    optimistic: AssistantProgressState
  ) {
    setProgress(optimistic);
    writeLocalAssistantProgress(userId, optimistic);
    setBusy(true);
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
      // Offline / local fallback remains intact
    } finally {
      setBusy(false);
    }
  }

  function handleSelectDay(day: number) {
    const clamped = clampDay(day);
    setSelectedDay(clamped);
    const optimistic: AssistantProgressState = {
      ...progress,
      currentFocusDay: clamped,
    };
    void persistPatch({ currentFocusDay: clamped }, optimistic);
  }

  function handleToggleChecklist(idx: number) {
    const exists = checkedIndices.includes(idx);
    const nextIndices = exists
      ? checkedIndices.filter((i) => i !== idx)
      : [...checkedIndices, idx].sort((a, b) => a - b);

    const nextChecklist = { ...progress.checklistState };
    if (nextIndices.length > 0) {
      nextChecklist[String(selectedDay)] = nextIndices;
    } else {
      delete nextChecklist[String(selectedDay)];
    }

    const optimistic: AssistantProgressState = {
      ...progress,
      checklistState: nextChecklist,
    };

    void persistPatch(
      { checklistDay: selectedDay, checklistIndices: nextIndices },
      optimistic
    );
  }

  function handleToggleDayDone() {
    const markDone = !isSelectedDone;
    const nextCompleted = markDone
      ? Array.from(new Set([...progress.completedDays, selectedDay])).sort((a, b) => a - b)
      : progress.completedDays.filter((d) => d !== selectedDay);

    const nextDay = markDone ? clampDay(selectedDay + 1) : selectedDay;
    const nextFocus = markDone
      ? computeNextUncompletedDay(nextCompleted)
      : selectedDay;

    const optimistic: AssistantProgressState = {
      ...progress,
      completedDays: nextCompleted,
      currentFocusDay: nextFocus,
    };

    if (markDone && selectedDay < 365) {
      setSelectedDay(nextDay);
    }

    void persistPatch(
      {
        toggleDay: selectedDay,
        markDayDone: markDone,
        currentFocusDay: nextFocus,
      },
      optimistic
    );
  }

  async function handleSaveNote() {
    const trimmed = noteDraft.slice(0, 2000);
    const nextNotes = { ...progress.dayNotes };
    if (trimmed.trim().length > 0) {
      nextNotes[String(selectedDay)] = trimmed;
    } else {
      delete nextNotes[String(selectedDay)];
    }

    const optimistic: AssistantProgressState = {
      ...progress,
      dayNotes: nextNotes,
    };

    await persistPatch({ noteDay: selectedDay, noteText: trimmed }, optimistic);
    setNoteSavedToast(true);
    window.setTimeout(() => setNoteSavedToast(false), 2000);
  }

  const filteredMissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMissions.filter((m) => {
      if (phaseFilter !== 'all' && m.phase.id !== phaseFilter) return false;
      const done = completedSet.has(m.day);
      if (statusFilter === 'completed' && !done) return false;
      if (statusFilter === 'remaining' && done) return false;
      if (q) {
        const hay = `${m.day} ${m.title} ${m.objective} ${m.categoryLabel} ${m.phase.title[activeLocale]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allMissions, phaseFilter, statusFilter, searchQuery, completedSet, activeLocale]);

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Top Hero Header & KPI Strip */}
        <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 lg:flex-row lg:items-end dark:border-white/10">
          <div>
            <p className="text-xs font-semibold text-[#F1641E]">
              {copy.kicker} · {userName}
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#212121] dark:text-white">
              {copy.title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
              {copy.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSelectDay(recommendedDay)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            {copy.jumpToday} (#{recommendedDay})
          </button>
        </div>

        {/* 4 Metric Tiles */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {copy.metricActiveDay}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F1641E]">
              {selectedDay} <span className="text-sm font-normal text-neutral-400">/ 365</span>
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {copy.metricCompleted}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#212121] dark:text-white">
              {totalDone}{' '}
              <span className="text-sm font-normal text-neutral-500 dark:text-neutral-400">
                ({pct}%)
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {copy.metricStreak}
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-2xl font-bold tabular-nums text-[#212121] dark:text-white">
              <Flame className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
              {streak}
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {copy.metricScheduled}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#212121] dark:text-white">
              {scheduledDay}{' '}
              <span className="text-sm font-normal text-neutral-400">/ 365</span>
            </p>
          </div>
        </div>

        {/* Active Daily Mission Workspace */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Left 8 cols: Active Day Focus Card */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 lg:col-span-8 dark:border-white/10 dark:bg-[#151518]">
            {/* Day Switcher Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-5 dark:border-white/10">
              <div>
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  <span className="font-mono font-bold tabular-nums text-[#F1641E]">
                    {copy.dayLabel.replace('{day}', String(activeMission.day))}
                  </span>
                  {' · '}
                  <span>{activeMission.phase.title[activeLocale]}</span>
                  {' · '}
                  <span>{activeMission.categoryLabel}</span>
                  {' · '}
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {copy.minutes.replace('{min}', String(activeMission.estimatedMinutes))}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={selectedDay <= 1}
                  onClick={() => handleSelectDay(selectedDay - 1)}
                  aria-label={copy.prevDay}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-[#F5F5F5] text-neutral-700 transition hover:border-[#F1641E] disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono text-xs font-bold tabular-nums text-[#212121] dark:text-white">
                  #{selectedDay}
                </span>
                <button
                  type="button"
                  disabled={selectedDay >= 365}
                  onClick={() => handleSelectDay(selectedDay + 1)}
                  aria-label={copy.nextDay}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-[#F5F5F5] text-neutral-700 transition hover:border-[#F1641E] disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-200"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Mission Title & Objective */}
            <div className="mt-6">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#212121] dark:text-white">
                {activeMission.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                {activeMission.objective}
              </p>

              <div className="mt-4 border-t border-neutral-200 pt-4 dark:border-white/10">
                <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  {copy.whyItMatters}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {activeMission.whyItMatters}
                </p>
              </div>
            </div>

            {/* Step-by-Step Checklist */}
            <div className="mt-6 border-t border-neutral-200 pt-6 dark:border-white/10">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  {copy.checklistHeading}
                </h3>
                <span className="font-mono text-xs font-bold tabular-nums text-[#212121] dark:text-white">
                  {checkedIndices.length} / {activeMission.checklist.length}
                </span>
              </div>

              <ul className="mt-3 space-y-2.5">
                {activeMission.checklist.map((step, idx) => {
                  const checked = checkedIndices.includes(idx);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => handleToggleChecklist(idx)}
                        className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                          checked
                            ? 'border-emerald-200 bg-emerald-50/70 text-neutral-500 line-through dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-neutral-400'
                            : 'border-neutral-200 bg-[#F5F5F5]/70 text-[#212121] hover:border-[#F1641E] dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-100'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            checked
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-neutral-300 bg-white dark:border-white/25 dark:bg-transparent'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Pro Tip */}
            <div className="mt-6 rounded-xl border border-[#F1641E]/25 bg-[#FFF8F4] p-4 dark:border-[#F1641E]/25 dark:bg-[#F1641E]/[0.07]">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C94B0F] dark:text-[#FF9B6B]">
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.proTipLabel}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-700 dark:text-neutral-200">
                {activeMission.proTip}
              </p>
            </div>

            {/* Primary Actions Footer */}
            <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-6 dark:border-white/10">
              <a
                href={activeMission.actionHref}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314] whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {activeMission.actionLabel}
              </a>

              <button
                type="button"
                disabled={busy}
                onClick={handleToggleDayDone}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold transition whitespace-nowrap disabled:opacity-60 ${
                  isSelectedDone
                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-[#212121] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#111113] dark:hover:bg-neutral-200'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {(isSelectedDone ? copy.completedDone : copy.completeAndNext).replace(
                  '{day}',
                  String(selectedDay)
                )}
              </button>
            </div>
          </div>

          {/* Right 4 cols: Personal Notes + Phase Summary */}
          <div className="space-y-6 lg:col-span-4">
            {/* Personal Day Scratchpad */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#212121] dark:text-white">
                  <StickyNote className="h-3.5 w-3.5 text-[#F1641E]" aria-hidden="true" />
                  {copy.notesHeading.replace('{day}', String(selectedDay))}
                </h3>
                {noteSavedToast && (
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {copy.noteSaved}
                  </span>
                )}
              </div>

              <textarea
                rows={5}
                maxLength={2000}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder={copy.notesPlaceholder}
                className="mt-3 w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 text-xs leading-relaxed text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-100"
              />

              <button
                type="button"
                disabled={busy}
                onClick={handleSaveNote}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.saveNote}
              </button>
            </div>

            {/* 5 Phases Progress Breakdown */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                <CalendarCheck2 className="h-3.5 w-3.5 text-[#F1641E]" aria-hidden="true" />
                <span>5 Phases · 365 Days</span>
              </h3>

              <div className="mt-4 space-y-3">
                {ASSISTANT_PHASES.map((p) => {
                  const totalInPhase = p.endDay - p.startDay + 1;
                  let doneInPhase = 0;
                  for (let d = p.startDay; d <= p.endDay; d++) {
                    if (completedSet.has(d)) doneInPhase += 1;
                  }
                  const pPct = Math.round((doneInPhase / totalInPhase) * 100);
                  const isCurrentPhase =
                    selectedDay >= p.startDay && selectedDay <= p.endDay;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPhaseFilter(p.id);
                        handleSelectDay(p.startDay);
                      }}
                      className={`block w-full rounded-xl border p-3 text-left transition ${
                        isCurrentPhase
                          ? 'border-[#F1641E] bg-[#FFF8F4] dark:border-[#F1641E]/60 dark:bg-[#F1641E]/10'
                          : 'border-neutral-200 hover:border-neutral-300 dark:border-white/10 dark:hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#212121] dark:text-white">
                        <span className="truncate">{p.title[activeLocale]}</span>
                        <span className="font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                          {doneInPhase}/{totalInPhase}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200/80 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#F1641E] transition-all"
                          style={{ width: `${pPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Full 365-Day Interactive Matrix + Searchable Directory */}
        <section className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-5 lg:flex-row lg:items-center dark:border-white/10">
            <div>
              <h2 className="font-display text-xl font-bold text-[#212121] dark:text-white">
                {copy.roadmapHeading}
              </h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                {copy.roadmapSub}
              </p>
            </div>

            {/* Search & Filters */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="h-9 w-56 rounded-lg border border-neutral-200 bg-[#F5F5F5] pl-8 pr-3 text-xs text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/10 dark:bg-[#0E0E10] dark:text-white"
                />
              </div>

              <select
                value={phaseFilter === 'all' ? 'all' : String(phaseFilter)}
                onChange={(e) => {
                  const val = e.target.value;
                  setPhaseFilter(
                    val === 'all' ? 'all' : (Number(val) as AssistantPhaseId)
                  );
                }}
                aria-label={copy.allPhases}
                className="h-9 rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 text-xs font-medium text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/10 dark:bg-[#0E0E10] dark:text-white"
              >
                <option value="all">{copy.allPhases}</option>
                {ASSISTANT_PHASES.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.title[activeLocale]}
                  </option>
                ))}
              </select>

              <div className="inline-flex rounded-lg border border-neutral-200 bg-[#F5F5F5] p-0.5 dark:border-white/10 dark:bg-[#0E0E10]">
                {(['all', 'remaining', 'completed'] as const).map((statusKey) => {
                  const active = statusFilter === statusKey;
                  const label =
                    statusKey === 'all'
                      ? copy.filterAll
                      : statusKey === 'remaining'
                        ? copy.filterRemaining
                        : copy.filterCompleted;
                  return (
                    <button
                      key={statusKey}
                      type="button"
                      onClick={() => setStatusFilter(statusKey)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#212121] shadow-xs dark:bg-white/15 dark:text-white'
                          : 'text-neutral-500 hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 365-Day Compact Tile Grid (Always accessible overview) */}
          <div className="mt-5">
            <div className="flex flex-wrap gap-1">
              {allMissions.map((m) => {
                const done = completedSet.has(m.day);
                const isCurrent = m.day === selectedDay;
                const matchesPhase = phaseFilter === 'all' || m.phase.id === phaseFilter;
                return (
                  <button
                    key={m.day}
                    type="button"
                    title={`Day ${m.day}: ${m.title}`}
                    onClick={() => {
                      setSelectedDay(m.day);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`flex h-7 w-7 items-center justify-center rounded-md font-mono text-[10px] font-semibold tabular-nums transition ${
                      isCurrent
                        ? 'bg-[#F1641E] text-white ring-2 ring-[#F1641E]/40'
                        : done
                          ? 'bg-emerald-500/20 text-emerald-700 hover:bg-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : matchesPhase
                            ? 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-white/[0.06] dark:text-neutral-400 dark:hover:bg-white/15'
                            : 'bg-neutral-100/40 text-neutral-300 dark:bg-white/[0.02] dark:text-neutral-600'
                    }`}
                  >
                    {m.day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filterable Mission Directory List */}
          <div className="mt-6 border-t border-neutral-200 pt-5 dark:border-white/10">
            {filteredMissions.length === 0 ? (
              <p className="py-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
                {copy.noResults}
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredMissions.slice(0, 60).map((m) => {
                  const done = completedSet.has(m.day);
                  const isCurrent = m.day === selectedDay;
                  return (
                    <button
                      key={m.day}
                      type="button"
                      onClick={() => {
                        setSelectedDay(m.day);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                        isCurrent
                          ? 'border-[#F1641E] bg-[#FFF8F4] dark:border-[#F1641E] dark:bg-[#F1641E]/10'
                          : 'border-neutral-200 bg-[#F5F5F5]/50 hover:border-neutral-300 dark:border-white/10 dark:bg-[#0E0E10] dark:hover:border-white/25'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono font-bold tabular-nums text-[#F1641E]">
                            #{m.day} · {m.categoryLabel}
                          </span>
                          <span
                            className={`font-semibold ${
                              done
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isCurrent
                                  ? 'text-[#F1641E]'
                                  : 'text-neutral-400'
                            }`}
                          >
                            {done
                              ? copy.statusDone
                              : isCurrent
                                ? copy.statusCurrent
                                : copy.statusUpcoming}
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-[#212121] dark:text-white">
                          {m.title}
                        </p>
                      </div>
                      <p className="mt-2 font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                        ~{m.estimatedMinutes} min
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
