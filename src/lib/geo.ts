import type { AppLocale } from '@/i18n/routing';

export interface GeoPricing {
  country: string;
  locale: AppLocale;
  currency: string;
  rate: number; // 1 USD = rate units of currency
  idrRate: number; // 1 USD = idrRate IDR (for legacy DB store target compatibility)
}

const EURO_COUNTRIES = new Set([
  'AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK',
]);

export const COUNTRY_TO_CURRENCY: Record<string, string> = {
  US: 'USD',
  PR: 'USD',
  EC: 'USD',
  SV: 'USD',
  PA: 'USD',
  TR: 'TRY',
  ID: 'IDR',
  GB: 'GBP',
  CA: 'CAD',
  AU: 'AUD',
  NZ: 'NZD',
  JP: 'JPY',
  KR: 'KRW',
  CN: 'CNY',
  HK: 'HKD',
  TW: 'TWD',
  SG: 'SGD',
  MY: 'MYR',
  TH: 'THB',
  PH: 'PHP',
  VN: 'VND',
  IN: 'INR',
  PK: 'PKR',
  BD: 'BDT',
  SA: 'SAR',
  AE: 'AED',
  QA: 'QAR',
  KW: 'KWD',
  BH: 'BHD',
  OM: 'OMR',
  CH: 'CHF',
  SE: 'SEK',
  NO: 'NOK',
  DK: 'DKK',
  PL: 'PLN',
  CZ: 'CZK',
  HU: 'HUF',
  RO: 'RON',
  BG: 'BGN',
  BR: 'BRL',
  MX: 'MXN',
  AR: 'ARS',
  CL: 'CLP',
  CO: 'COP',
  PE: 'PEN',
  ZA: 'ZAR',
  EG: 'EGP',
  NG: 'NGN',
  KE: 'KES',
  MA: 'MAD',
  RU: 'RUB',
  UA: 'UAH',
  AZ: 'AZN',
  KZ: 'KZT',
  GE: 'GEL',
  IL: 'ILS',
};

export const ZERO_DECIMAL_CURRENCIES = new Set([
  'IDR', 'JPY', 'KRW', 'VND', 'CLP', 'HUF', 'COP',
]);

export const FALLBACK_FX_RATES: Record<string, number> = {
  USD: 1,
  TRY: 38,
  IDR: 16200,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.38,
  AUD: 1.52,
  NZD: 1.66,
  JPY: 152,
  KRW: 1380,
  CNY: 7.25,
  HKD: 7.78,
  TWD: 32.2,
  SGD: 1.34,
  MYR: 4.45,
  THB: 34.5,
  PHP: 57.5,
  VND: 25400,
  INR: 85,
  PKR: 278,
  BDT: 120,
  SAR: 3.75,
  AED: 3.67,
  QAR: 3.64,
  KWD: 0.31,
  BHD: 0.38,
  OMR: 0.38,
  CHF: 0.88,
  SEK: 10.7,
  NOK: 10.9,
  DKK: 6.86,
  PLN: 4.0,
  CZK: 23.2,
  HUF: 375,
  RON: 4.58,
  BGN: 1.8,
  BRL: 5.8,
  MXN: 20,
  ARS: 1050,
  CLP: 960,
  COP: 4250,
  PEN: 3.75,
  ZAR: 18.2,
  EGY: 50,
  EGP: 50,
  NGN: 1600,
  KES: 129,
  MAD: 10,
  RUB: 92,
  UAH: 41.5,
  AZN: 1.7,
  KZT: 500,
  GEL: 2.75,
  ILS: 3.65,
};

// Canonical 1-year milestone goal in USD (replaces legacy "100 Juta" IDR wording)
export const YEARLY_GOAL_USD = 6500;

export function detectCountryFromHeaders(headers: Headers): string | null {
  const candidates = [
    headers.get('x-vercel-ip-country'),
    headers.get('cf-ipcountry'),
    headers.get('x-country-code'),
    headers.get('x-appengine-country'),
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    const code = raw.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code) && code !== 'XX' && code !== 'T1') {
      return code;
    }
  }
  return null;
}

export function countryToLocale(country: string | null): AppLocale {
  if (country === 'TR') return 'tr';
  if (country === 'ID') return 'id';
  return 'en';
}

export function acceptLanguageToLocale(header: string | null): AppLocale {
  if (!header) return 'en';
  const tags = header.split(',').map((part) => part.split(';')[0].trim().toLowerCase());
  for (const tag of tags) {
    if (tag.startsWith('tr')) return 'tr';
    if (tag.startsWith('id') || tag.startsWith('in')) return 'id';
    if (tag.startsWith('en')) return 'en';
  }
  return 'en';
}

export function countryToCurrency(country: string | null): string {
  if (!country) return 'USD';
  if (EURO_COUNTRIES.has(country)) return 'EUR';
  return COUNTRY_TO_CURRENCY[country] || 'USD';
}

export function getIntlLocale(locale: string): string {
  if (locale === 'tr') return 'tr-TR';
  if (locale === 'id') return 'id-ID';
  return 'en-US';
}

/**
 * Converts a canonical USD amount to the visitor's target currency and formats it nicely.
 */
export function convertFromUsd(amountUsd: number, currency: string, rate: number): number {
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : 1;
  const raw = amountUsd * safeRate;
  if (currency === 'USD') {
    return Number.isInteger(amountUsd) ? amountUsd : Math.round(amountUsd * 100) / 100;
  }
  if (currency === 'IDR' || currency === 'VND') {
    if (raw >= 1_000_000) return Math.round(raw / 50_000) * 50_000;
    if (raw >= 100_000) return Math.round(raw / 10_000) * 10_000;
    return Math.round(raw / 1_000) * 1_000;
  }
  if (ZERO_DECIMAL_CURRENCIES.has(currency)) {
    return Math.round(raw);
  }
  if (raw >= 100) {
    return Math.round(raw);
  }
  return Math.round(raw * 100) / 100;
}

export function formatMoneyFromUsd(
  amountUsd: number,
  currency: string,
  rate: number,
  locale = 'en',
  options?: { compact?: boolean; exact?: boolean }
): string {
  const safeCurrency = /^[A-Z]{3}$/.test(currency) ? currency : 'USD';
  const converted = options?.exact
    ? amountUsd * (Number.isFinite(rate) && rate > 0 ? rate : 1)
    : convertFromUsd(amountUsd, safeCurrency, rate);

  const isZeroDec =
    ZERO_DECIMAL_CURRENCIES.has(safeCurrency) ||
    (!options?.exact && Math.abs(converted) >= 100) ||
    Number.isInteger(converted);

  try {
    return new Intl.NumberFormat(getIntlLocale(locale), {
      style: 'currency',
      currency: safeCurrency,
      notation: options?.compact ? 'compact' : 'standard',
      minimumFractionDigits: isZeroDec ? 0 : 2,
      maximumFractionDigits: options?.compact ? 1 : isZeroDec ? 0 : 2,
    }).format(converted);
  } catch {
    return `$${Math.round(amountUsd).toLocaleString('en-US')}`;
  }
}

export function mapToCheckoutCurrency(currency: string): 'USD' | 'TRY' | 'IDR' {
  if (currency === 'TRY') return 'TRY';
  if (currency === 'IDR') return 'IDR';
  return 'USD';
}

export function replaceTemplateTokens(
  text: string,
  tokens: Record<string, string>
): string {
  return text.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(tokens, key) ? tokens[key] : match
  );
}
