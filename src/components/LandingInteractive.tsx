'use client';

import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  Quote,
  Star,
} from 'lucide-react';

export interface FaqItem {
  q: string;
  a: string;
}

export interface TestimonialItem {
  quote: string;
  name: string;
  role: string;
  result: string;
  initials: string;
}

export interface CountdownLabels {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

const DEADLINE_KEY = 'podsy_founding_deadline_v1';
const WINDOW_MS = (3 * 24 * 60 * 60 + 14 * 60 * 60 + 28 * 60) * 1000; // 3d 14h 28m

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeTimeLeft(deadline: number): TimeLeft {
  const diff = Math.max(0, deadline - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function CountdownTimer({
  label,
  labels,
}: {
  label: string;
  labels: CountdownLabels;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    let deadline = 0;
    try {
      const saved = Number(window.localStorage.getItem(DEADLINE_KEY));
      if (saved && saved > Date.now()) {
        deadline = saved;
      } else {
        deadline = Date.now() + WINDOW_MS;
        window.localStorage.setItem(DEADLINE_KEY, String(deadline));
      }
    } catch {
      deadline = Date.now() + WINDOW_MS;
    }

    setTimeLeft(computeTimeLeft(deadline));

    const timer = window.setInterval(() => {
      if (Date.now() >= deadline) {
        deadline = Date.now() + WINDOW_MS;
        try {
          window.localStorage.setItem(DEADLINE_KEY, String(deadline));
        } catch {
          // ignore storage errors
        }
      }
      setTimeLeft(computeTimeLeft(deadline));
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const units = [
    { value: timeLeft ? pad(timeLeft.days) : '03', text: labels.days },
    { value: timeLeft ? pad(timeLeft.hours) : '14', text: labels.hours },
    { value: timeLeft ? pad(timeLeft.minutes) : '28', text: labels.minutes },
    { value: timeLeft ? pad(timeLeft.seconds) : '00', text: labels.seconds },
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
      <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#FF9B6B] sm:justify-start">
        <Clock className="h-3.5 w-3.5 text-[#F1641E]" />
        <span>{label}</span>
      </div>

      <div
        className="mt-3.5 grid grid-cols-4 gap-2 sm:gap-3"
        aria-live="off"
        role="timer"
      >
        {units.map((unit) => (
          <div
            key={unit.text}
            className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#171717] px-2 py-3 shadow-inner"
          >
            <span className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl">
              {unit.value}
            </span>
            <span className="mt-1 font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-400">
              {unit.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TestimonialsCarousel({
  items,
}: {
  items: TestimonialItem[];
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const total = items.length;

  useEffect(() => {
    if (paused || total <= 1) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % total);
    }, 5500);
    return () => window.clearInterval(id);
  }, [paused, total]);

  function prev() {
    setActive((i) => (i - 1 + total) % total);
  }

  function next() {
    setActive((i) => (i + 1) % total);
  }

  if (total === 0) return null;

  const visibleIndices = [
    active,
    (active + 1) % total,
    (active + 2) % total,
  ];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative"
    >
      {/* Cards Grid showing 1 on mobile, 2 on md, 3 on lg */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleIndices.map((itemIdx, position) => {
          const item = items[itemIdx];
          const isPrimary = position === 0;
          const visibilityClass =
            position === 1
              ? 'hidden md:flex'
              : position === 2
                ? 'hidden lg:flex'
                : 'flex';

          return (
            <article
              key={`${item.name}-${position}`}
              className={`${visibilityClass} flex-col justify-between rounded-2xl border p-7 transition-all duration-300 ${
                isPrimary
                  ? 'border-[#F1641E]/35 bg-white shadow-[0_18px_45px_-22px_rgba(241,100,30,0.28)]'
                  : 'border-black/[0.07] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-0.5" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <Star
                        key={starIdx}
                        className="h-3.5 w-3.5 fill-[#F1641E] text-[#F1641E]"
                      />
                    ))}
                  </div>
                  <span className="rounded-md bg-[#FFF1EB] px-2.5 py-1 text-[11px] font-semibold text-[#C94B0F]">
                    {item.result}
                  </span>
                </div>

                <Quote className="mt-5 h-5 w-5 text-neutral-300" />
                <p className="mt-2.5 text-sm leading-relaxed text-[#212121]">
                  {item.quote}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-neutral-100 pt-5">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${
                    isPrimary
                      ? 'bg-[#F1641E] text-white'
                      : 'bg-[#212121] text-white'
                  }`}
                >
                  {item.initials}
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-[#212121]">
                    {item.name}
                  </p>
                  <p className="text-xs text-neutral-500">{item.role}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Controls */}
      <div className="mt-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2" role="tablist" aria-label="Testimonial slides">
          {items.map((item, idx) => (
            <button
              key={item.name}
              type="button"
              role="tab"
              aria-selected={idx === active}
              aria-label={`Slide ${idx + 1}: ${item.name}`}
              onClick={() => setActive(idx)}
              className={`h-2 rounded-full transition-all duration-200 ${
                idx === active
                  ? 'w-7 bg-[#F1641E]'
                  : 'w-2 bg-neutral-300 hover:bg-neutral-400'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous testimonial"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-[#212121] shadow-sm transition hover:border-[#212121] hover:bg-[#F5F5F5]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next testimonial"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-[#212121] shadow-sm transition hover:border-[#212121] hover:bg-[#F5F5F5]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function FaqAccordion({ faqs }: { faqs: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <div className="space-y-3">
      {faqs.map((faq, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={faq.q}
            className={`overflow-hidden rounded-2xl border transition-all duration-150 ${
              isOpen
                ? 'border-[#F1641E]/35 bg-white shadow-[0_8px_28px_-14px_rgba(241,100,30,0.2)]'
                : 'border-black/[0.07] bg-white hover:border-neutral-300'
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
            >
              <span className="font-display text-[15px] font-semibold text-[#212121] sm:text-base">
                {faq.q}
              </span>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  isOpen
                    ? 'bg-[#F1641E] text-white'
                    : 'bg-[#F5F5F5] text-neutral-600'
                }`}
              >
                {isOpen ? (
                  <Minus className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
              </span>
            </button>
            {isOpen && (
              <div className="px-6 pb-5 pt-0 text-sm leading-relaxed text-neutral-600">
                {faq.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
