'use client';

import { useEffect, useRef, useState } from 'react';

export interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  format?: (value: number) => string;
  durationMs?: number;
  className?: string;
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export function AnimatedCounter({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  locale,
  format,
  durationMs = 780,
  className = '',
}: AnimatedCounterProps) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);
  const currentRef = useRef<number>(safeTarget);
  const hasMountedRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const isVisibleRef = useRef<boolean>(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      currentRef.current = safeTarget;
      setDisplayValue(safeTarget);
      hasMountedRef.current = true;
      return;
    }

    const startAnimation = (from: number, to: number) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }

      if (Math.abs(to - from) < 1e-6) {
        currentRef.current = to;
        setDisplayValue(to);
        return;
      }

      const startTime = performance.now();
      const duration = Math.max(180, durationMs);

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = easeOutExpo(progress);
        const nextVal = from + (to - from) * eased;

        currentRef.current = nextVal;
        setDisplayValue(progress >= 1 ? to : nextVal);

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          currentRef.current = to;
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(step);
    };

    // Subsequent updates after initial mount animate smoothly from current displayed number
    if (hasMountedRef.current) {
      startAnimation(currentRef.current, safeTarget);
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }

    // Initial mount: count up from 0 once visible in viewport (or immediately if observer unavailable)
    const el = spanRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      hasMountedRef.current = true;
      isVisibleRef.current = true;
      startAnimation(0, safeTarget);
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isVisibleRef.current) {
          isVisibleRef.current = true;
          hasMountedRef.current = true;
          observer.disconnect();
          startAnimation(0, safeTarget);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [safeTarget, durationMs]);

  const rounded =
    decimals > 0
      ? Number(displayValue.toFixed(decimals))
      : Math.round(displayValue);

  let formatted: string;
  if (format) {
    formatted = format(rounded);
  } else if (locale) {
    formatted = rounded.toLocaleString(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  } else if (decimals > 0) {
    formatted = rounded.toFixed(decimals);
  } else {
    formatted = rounded.toLocaleString();
  }

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`.trim()}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
