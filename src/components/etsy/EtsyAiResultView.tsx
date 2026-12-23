'use client';

import { Check, Copy } from 'lucide-react';
import { ETSY_COPY, type EtsyCopyLocale } from '@/components/etsy/etsy-copy';

interface EtsyAiResultViewProps {
  result: Record<string, unknown>;
  locale: EtsyCopyLocale;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
}

export function EtsyAiResultView({
  result,
  locale,
  copiedKey,
  onCopy,
}: EtsyAiResultViewProps) {
  const labels = ETSY_COPY[locale].ai;

  const score =
    typeof result.seoScore === 'number'
      ? { label: labels.seoScore, value: result.seoScore }
      : typeof result.opportunityScore === 'number'
        ? { label: labels.oppScore, value: result.opportunityScore }
        : typeof result.brandScore === 'number'
          ? { label: labels.brandScore, value: result.brandScore }
          : null;

  const optimizedTitle =
    typeof result.optimizedTitle === 'string' ? result.optimizedTitle : null;
  const optimizedTags = Array.isArray(result.optimizedTags)
    ? result.optimizedTags.map(String)
    : Array.isArray(result.recommendedTags)
      ? result.recommendedTags.map(String)
      : null;
  const optimizedDescription =
    typeof result.optimizedDescription === 'string' ? result.optimizedDescription : null;
  const summaryText =
    typeof result.summary === 'string'
      ? result.summary
      : typeof result.positioningSummary === 'string'
        ? result.positioningSummary
        : typeof result.executiveSummary === 'string'
          ? result.executiveSummary
          : typeof result.originalityNote === 'string'
            ? result.originalityNote
            : null;

  const ideas = Array.isArray(result.ideas)
    ? (result.ideas as Array<Record<string, unknown>>)
    : null;

  const stringLists: Array<{ heading: string; items: string[] }> = [];
  const listFields: Array<[string, string]> = [
    ['strengths', labels.strengths],
    ['weaknesses', labels.weaknesses],
    ['conversionTips', labels.tips],
    ['longTailKeywords', labels.longTail],
    ['actionSteps', labels.actions],
    ['growthActions', labels.actions],
    ['topPriorities', labels.actions],
    ['weeklyChecklist', labels.tips],
    ['mockupAngles', labels.mockupAngles],
    ['differentiators', labels.strengths],
  ];

  for (const [key, heading] of listFields) {
    const val = result[key];
    if (Array.isArray(val) && val.length > 0) {
      stringLists.push({ heading, items: val.map(String) });
    }
  }

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3 dark:border-white/10">
        {typeof result.headline === 'string' || typeof result.nicheTheme === 'string' ? (
          <h3 className="font-display text-base font-bold text-[#212121] dark:text-white">
            {String(result.headline || result.nicheTheme)}
          </h3>
        ) : (
          <div className="font-semibold text-neutral-700 dark:text-neutral-200">
            {typeof result.recommendedTagline === 'string'
              ? result.recommendedTagline
              : 'Gemini AI Output'}
          </div>
        )}
        {score && (
          <span className="font-mono text-sm font-bold text-[#F1641E] tabular-nums">
            {score.label}: {score.value}/100
          </span>
        )}
      </div>

      {summaryText && (
        <p className="leading-relaxed text-neutral-700 dark:text-neutral-300">{summaryText}</p>
      )}

      {optimizedTitle && (
        <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase">
              {labels.optimizedTitle} ({optimizedTitle.length}/140)
            </span>
            <button
              type="button"
              onClick={() => onCopy('title', optimizedTitle)}
              className="inline-flex items-center gap-1 font-semibold text-[#F1641E]"
            >
              {copiedKey === 'title' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedKey === 'title' ? labels.copied : labels.copy}</span>
            </button>
          </div>
          <p className="mt-1.5 font-semibold text-[#212121] dark:text-white">{optimizedTitle}</p>
        </div>
      )}

      {optimizedTags && optimizedTags.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase">
              {labels.optimizedTags}
            </span>
            <button
              type="button"
              onClick={() => onCopy('tags', optimizedTags.join(', '))}
              className="inline-flex items-center gap-1 font-semibold text-[#F1641E]"
            >
              {copiedKey === 'tags' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedKey === 'tags' ? labels.copied : labels.copy}</span>
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {optimizedTags.map((tag, i) => (
              <span
                key={`${tag}-${i}`}
                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#212121] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
              >
                {tag}{' '}
                <span className="font-mono text-[10px] text-neutral-400">({tag.length})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {optimizedDescription && (
        <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase">
              {labels.optimizedDesc} ({optimizedDescription.length} chars)
            </span>
            <button
              type="button"
              onClick={() => onCopy('desc', optimizedDescription)}
              className="inline-flex items-center gap-1 font-semibold text-[#F1641E]"
            >
              {copiedKey === 'desc' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedKey === 'desc' ? labels.copied : labels.copy}</span>
            </button>
          </div>
          <p className="mt-2 whitespace-pre-wrap leading-relaxed text-neutral-700 dark:text-neutral-300">
            {optimizedDescription}
          </p>
        </div>
      )}

      {typeof result.recommendedAnnouncement === 'string' && (
        <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <p className="whitespace-pre-wrap leading-relaxed text-neutral-700 dark:text-neutral-300">
            {result.recommendedAnnouncement}
          </p>
        </div>
      )}

      {ideas && ideas.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-[11px] font-semibold tracking-wide text-neutral-500 uppercase">
            {labels.ideasHeading}
          </h4>
          {ideas.map((idea, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-[#212121] dark:text-white">
                  {String(idea.productTitle || '')}
                </div>
                <span className="shrink-0 font-mono font-bold text-[#F1641E]">
                  {String(idea.suggestedPriceUsd || '')}
                </span>
              </div>
              <p className="mt-1 text-neutral-600 dark:text-neutral-400">
                {String(idea.format || '')} · {String(idea.targetBuyer || '')}
              </p>
              <p className="mt-1.5 leading-relaxed text-neutral-700 dark:text-neutral-300">
                {String(idea.whyItSells || '')}
              </p>
            </div>
          ))}
        </div>
      )}

      {stringLists.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {stringLists.map((list) => (
            <div
              key={list.heading}
              className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3.5 dark:border-white/10 dark:bg-white/[0.03]"
            >
              <h4 className="text-[11px] font-semibold text-neutral-500 uppercase">
                {list.heading}
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-neutral-700 dark:text-neutral-300">
                {list.items.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
