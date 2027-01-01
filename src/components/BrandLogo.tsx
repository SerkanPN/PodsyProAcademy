'use client';

import { useEffect, useRef, useState } from 'react';
import { Layers } from 'lucide-react';

interface BrandLogoProps {
  /** 'auto' switches light/dark SVG with Tailwind dark mode; 'dark' always uses logo-dark.svg for dark surfaces. */
  mode?: 'auto' | 'dark' | 'light';
  /** Visual height preset in header/footer/auth contexts. */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const HEIGHT_CLASS: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-8 w-auto max-w-[160px]',
  md: 'h-9 w-auto max-w-[190px]',
  lg: 'h-11 w-auto max-w-[220px]',
};

export function BrandLogo({
  mode = 'auto',
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const [lightFailed, setLightFailed] = useState(false);
  const [darkFailed, setDarkFailed] = useState(false);
  const lightRef = useRef<HTMLImageElement | null>(null);
  const darkRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (lightRef.current && lightRef.current.complete && lightRef.current.naturalWidth === 0) {
      setLightFailed(true);
    }
    if (darkRef.current && darkRef.current.complete && darkRef.current.naturalWidth === 0) {
      setDarkFailed(true);
    }
  }, []);

  const heightCls = HEIGHT_CLASS[size];

  const fallbackTextColor =
    mode === 'dark'
      ? 'text-white'
      : mode === 'light'
        ? 'text-[#212121]'
        : 'text-[#212121] dark:text-white';

  const fallback = (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap ${className}`}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white shadow-[0_2px_10px_rgba(241,100,30,0.35)]">
        <Layers className="h-4 w-4" strokeWidth={2.25} />
      </span>
      <span className={`font-display text-[17px] font-bold tracking-tight ${fallbackTextColor}`}>
        Podsy <span className="text-[#F1641E]">Pro</span>
      </span>
    </span>
  );

  if (mode === 'dark') {
    if (darkFailed) return fallback;
    return (
      <img
        ref={darkRef}
        src="/brand/logo-dark.svg"
        alt="Podsy Pro"
        decoding="async"
        onError={() => setDarkFailed(true)}
        className={`${heightCls} object-contain ${className}`}
      />
    );
  }

  if (mode === 'light') {
    if (lightFailed) return fallback;
    return (
      <img
        ref={lightRef}
        src="/brand/logo-light.svg"
        alt="Podsy Pro"
        decoding="async"
        onError={() => setLightFailed(true)}
        className={`${heightCls} object-contain ${className}`}
      />
    );
  }

  if (lightFailed && darkFailed) {
    return fallback;
  }

  return (
    <span className={`inline-flex items-center ${className}`}>
      {!lightFailed ? (
        <img
          ref={lightRef}
          src="/brand/logo-light.svg"
          alt="Podsy Pro"
          decoding="async"
          onError={() => setLightFailed(true)}
          className={`block dark:hidden ${heightCls} object-contain`}
        />
      ) : (
        <span className="inline-flex items-center gap-2 dark:hidden">{fallback}</span>
      )}
      {!darkFailed ? (
        <img
          ref={darkRef}
          src="/brand/logo-dark.svg"
          alt="Podsy Pro"
          decoding="async"
          onError={() => setDarkFailed(true)}
          className={`hidden dark:block ${heightCls} object-contain`}
        />
      ) : (
        <span className="hidden items-center gap-2 dark:inline-flex">{fallback}</span>
      )}
    </span>
  );
}
