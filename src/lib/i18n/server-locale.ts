import 'server-only';

import { cookies, headers } from 'next/headers';
import type { AppLocale } from '@/lib/types';
import {
  acceptLanguageToLocale,
  countryToLocale,
  detectCountryFromHeaders,
} from '@/lib/geo';
import { isAppLocale, LOCALE_COOKIE_NAME, normalizeLocale } from './locale';

/**
 * Resolves the active UI locale for Server Components in the app modules:
 * 1. Explicit `podsy_locale` cookie chosen via the Language Switcher
 * 2. Geo-detected visitor country from request headers (fallback: Accept-Language)
 * 3. Signed-in user profile `preferred_locale`
 * 4. English ('en') default
 */
export async function resolveAppLocale(
  profileLocale?: string | null
): Promise<AppLocale> {
  try {
    const cookieStore = await cookies();
    const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
    if (isAppLocale(cookieLocale)) {
      return cookieLocale;
    }
  } catch {
    // Ignore if cookies() is unavailable outside request context
  }

  try {
    const headerStore = await headers();
    const detectedCountry = detectCountryFromHeaders(headerStore);
    if (detectedCountry) {
      return countryToLocale(detectedCountry);
    }
  } catch {
    // Ignore header read errors
  }

  if (isAppLocale(profileLocale)) {
    return profileLocale;
  }

  try {
    const headerStore = await headers();
    const acceptLang = headerStore.get('accept-language');
    if (acceptLang) {
      return acceptLanguageToLocale(acceptLang);
    }
  } catch {
    // Ignore header read errors
  }

  return normalizeLocale(profileLocale);
}
