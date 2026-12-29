export const AFFILIATE_PAYOUT_HOLD_DAYS = 30;
export const AFFILIATE_TERMS_VERSION = '2026-03';

export interface PayoutWindowInfo {
  eligibleAt: Date;
  isEligibleNow: boolean;
  daysRemaining: number;
  windowLabelTr: string;
  windowLabelEn: string;
  windowLabelId: string;
}

/**
 * Adds exactly one calendar month while clamping end-of-month dates
 * (e.g., Jan 31 -> Feb 28/29) so commissions mature on the same day next month.
 */
function addOneCalendarMonth(date: Date): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const lastDayOfNextMonth = new Date(Date.UTC(year, month + 2, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfNextMonth);
  return new Date(
    Date.UTC(
      year,
      month + 1,
      clampedDay,
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds()
    )
  );
}

/**
 * Browser-safe helper computing the exact 30-day / same-day-next-month
 * commission maturity and payout date.
 */
export function getNextAffiliatePayoutWindow(createdAtIso: string): PayoutWindowInfo {
  const parsed = new Date(createdAtIso);
  const baseDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const eligibleAt = addOneCalendarMonth(baseDate);
  const now = new Date();
  const diffMs = eligibleAt.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  const isEligibleNow = diffMs <= 0;

  const opts: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  };

  return {
    eligibleAt,
    isEligibleNow,
    daysRemaining,
    windowLabelTr: eligibleAt.toLocaleDateString('tr-TR', opts),
    windowLabelEn: eligibleAt.toLocaleDateString('en-GB', opts),
    windowLabelId: eligibleAt.toLocaleDateString('id-ID', opts),
  };
}
