'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2, ExternalLink, Globe2, GraduationCap, Rocket, ShieldCheck } from 'lucide-react';
import { saveLandingPresetAction } from '@/app/admin/actions';
import {
  LANDING_PRESETS,
  type LandingPresetKey,
} from '@/lib/settings/landing';

interface AdminLandingPresetClientProps {
  initialPreset: LandingPresetKey;
  rootBaseUrl: string;
}

function presetIcon(key: LandingPresetKey) {
  if (key === 'etsy_review') return <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
  if (key === 'aggressive') return <Rocket className="h-5 w-5 text-[#F1641E]" />;
  if (key === 'academy') return <GraduationCap className="h-5 w-5 text-sky-600 dark:text-sky-400" />;
  return <Globe2 className="h-5 w-5 text-amber-600 dark:text-amber-400" />;
}

export function AdminLandingPresetClient({
  initialPreset,
  rootBaseUrl,
}: AdminLandingPresetClientProps) {
  const [activePreset, setActivePreset] = useState<LandingPresetKey>(initialPreset);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  function handleActivate(preset: LandingPresetKey) {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveLandingPresetAction(preset);
      if (!res.ok || !res.preset) {
        setFeedback({ tone: 'err', text: res.error || 'Ana sayfa modu kaydedilemedi.' });
        return;
      }
      setActivePreset(res.preset);
      const selected = LANDING_PRESETS.find((p) => p.key === res.preset);
      setFeedback({
        tone: 'ok',
        text: `Canlı ana sayfa güncellendi: ${selected?.titleTr || res.preset}`,
      });
    });
  }

  const base = rootBaseUrl.replace(/\/$/, '');

  return (
    <section
      id="landing-preset"
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Ana Sayfa (Landing Page) Modu Seçimi
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Ziyaretçilerin <span className="font-mono font-semibold">podsy.pro</span> ana sayfasında hangi tasarımı göreceğini tek tıkla değiştirin. Etsy API başvurusu süresince <strong>Etsy API İnceleme &amp; Uyumlu Mod</strong> seçili kalmalıdır.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF1EB] px-3 py-1.5 text-xs font-semibold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
          Aktif Mod: {LANDING_PRESETS.find((p) => p.key === activePreset)?.titleTr}
        </span>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.tone === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {LANDING_PRESETS.map((item) => {
          const isActive = activePreset === item.key;
          return (
            <div
              key={item.key}
              className={`flex flex-col justify-between rounded-xl border p-5 transition ${
                isActive
                  ? 'border-[#F1641E] bg-[#FFF8F4] dark:border-[#F1641E] dark:bg-[#F1641E]/10'
                  : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {presetIcon(item.key)}
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.titleTr}
                      </h3>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {item.audienceTr} · {item.badgeTr}
                      </p>
                    </div>
                  </div>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white whitespace-nowrap shrink-0">
                      <CheckCircle2 className="h-3 w-3" />
                      CANLI
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.summaryTr}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                  <span>Önizle:</span>
                  <a
                    href={`${base}/en?lp=${item.key}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold text-slate-700 hover:text-[#F1641E] dark:text-slate-300"
                  >
                    EN <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`${base}/tr?lp=${item.key}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold text-slate-700 hover:text-[#F1641E] dark:text-slate-300"
                  >
                    TR <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`${base}/id?lp=${item.key}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold text-slate-700 hover:text-[#F1641E] dark:text-slate-300"
                  >
                    ID <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </div>

                <button
                  type="button"
                  disabled={isPending || isActive}
                  onClick={() => handleActivate(item.key)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'cursor-default bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#212121] text-white hover:bg-[#F1641E] disabled:opacity-50 dark:bg-white dark:text-[#111113] dark:hover:bg-[#F1641E] dark:hover:text-white'
                  }`}
                >
                  {isActive ? 'Şu An Yayında' : isPending ? 'Kaydediliyor...' : 'Bu Modu Aktif Et'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
