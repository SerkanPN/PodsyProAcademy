import { headers } from 'next/headers';
import {
  acceptLanguageToLocale,
  countryToCurrency,
  countryToLocale,
  detectCountryFromHeaders,
  FALLBACK_FX_RATES,
  type GeoPricing,
} from '@/lib/geo';
import type { AppLocale } from '@/i18n/routing';

interface FxApiResponse {
  result?: string;
  rates?: Record<string, number>;
}

async function fetchUsdRates(): Promise<Record<string, number>> {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return FALLBACK_FX_RATES;
    const data = (await res.json()) as FxApiResponse;
    if (data?.result === 'success' && data.rates && typeof data.rates === 'object') {
      return { ...FALLBACK_FX_RATES, ...data.rates };
    }
    return FALLBACK_FX_RATES;
  } catch {
    return FALLBACK_FX_RATES;
  }
}

export async function getVisitorGeoPricing(localeOverride?: string): Promise<GeoPricing> {
  const hdrs = await headers();
  const detectedCountry = detectCountryFromHeaders(hdrs);

  const locale: AppLocale =
    localeOverride === 'tr' || localeOverride === 'id' || localeOverride === 'en'
      ? localeOverride
      : detectedCountry
        ? countryToLocale(detectedCountry)
        : acceptLanguageToLocale(hdrs.get('accept-language'));

  // Infer country fallback from locale only when edge geo header is absent (local dev / preview)
  const effectiveCountry =
    detectedCountry || (locale === 'tr' ? 'TR' : locale === 'id' ? 'ID' : 'US');
  const currency = countryToCurrency(effectiveCountry);

  const rates = currency === 'USD' ? FALLBACK_FX_RATES : await fetchUsdRates();
  const rawRate = rates[currency];
  const rate =
    currency === 'USD'
      ? 1
      : typeof rawRate === 'number' && Number.isFinite(rawRate) && rawRate > 0
        ? rawRate
        : FALLBACK_FX_RATES[currency] ?? 1;

  const rawIdr = rates.IDR;
  const idrRate =
    typeof rawIdr === 'number' && Number.isFinite(rawIdr) && rawIdr > 0
      ? rawIdr
      : FALLBACK_FX_RATES.IDR;

  return {
    country: effectiveCountry,
    locale,
    currency,
    rate,
    idrRate,
  };
}
