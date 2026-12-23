'use client';

import React, { createContext, useContext } from 'react';
import type { AppLocale } from '@/lib/types';
import { t3 } from './locale';

const ToolLocaleContext = createContext<AppLocale>('en');

export function ToolLocaleProvider({
  locale,
  children,
}: {
  locale: AppLocale;
  children: React.ReactNode;
}) {
  return (
    <ToolLocaleContext.Provider value={locale}>
      {children}
    </ToolLocaleContext.Provider>
  );
}

export function useToolLocale(): AppLocale {
  return useContext(ToolLocaleContext);
}

export function useToolText() {
  const locale = useToolLocale();
  return (en: string, tr: string, id: string) => t3(locale, en, tr, id);
}
