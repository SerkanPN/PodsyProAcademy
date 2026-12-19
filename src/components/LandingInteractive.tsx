'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface LessonItem {
  num: string;
  title: string;
  summary: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export function CurriculumAccordion({ lessons }: { lessons: LessonItem[] }) {
  const [openNum, setOpenNum] = useState<string>(lessons[0]?.num || '01');

  return (
    <div className="grid gap-x-10 border-t border-stone-200 md:grid-cols-2">
      {lessons.map((lesson) => {
        const isOpen = openNum === lesson.num;
        return (
          <div key={lesson.num} className="border-b border-stone-200">
            <button
              type="button"
              onClick={() => setOpenNum(isOpen ? '' : lesson.num)}
              aria-expanded={isOpen}
              className="flex w-full items-start justify-between gap-4 py-4 text-left transition-colors duration-150 hover:text-amber-800"
            >
              <div className="flex items-baseline gap-3.5 min-w-0">
                <span className="font-mono text-xs font-medium tabular-nums text-amber-700 shrink-0">
                  {lesson.num}
                </span>
                <span className="font-display text-sm font-semibold text-stone-900 sm:text-[15px]">
                  {lesson.title}
                </span>
              </div>
              <ChevronDown
                className={`mt-0.5 h-4 w-4 shrink-0 text-stone-500 transition-transform duration-150 ${
                  isOpen ? 'rotate-180 text-amber-700' : ''
                }`}
              />
            </button>
            {isOpen && (
              <p className="pb-4 pl-8 pr-6 text-sm leading-relaxed text-stone-600">
                {lesson.summary}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function FaqAccordion({ faqs }: { faqs: FaqItem[] }) {
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <div className="divide-y divide-stone-200 border-y border-stone-200">
      {faqs.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-6 py-5 text-left transition-colors duration-150 hover:text-amber-800"
            >
              <span className="font-display text-base font-semibold text-stone-900">
                {item.q}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-stone-500 transition-transform duration-150 ${
                  isOpen ? 'rotate-180 text-amber-700' : ''
                }`}
              />
            </button>
            {isOpen && (
              <p className="max-w-3xl pb-5 pr-8 text-sm leading-relaxed text-stone-600">
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
