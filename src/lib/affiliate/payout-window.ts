export const AFFILIATE_PAYOUT_HOLD_DAYS = 60;
export const AFFILIATE_TERMS_VERSION = '2026-02';

export interface PayoutWindowInfo {
  eligibleAt: Date;
  isEligibleNow: boolean;
  daysRemaining: number;
  windowLabelTr: string;
  windowLabelEn: string;
  windowLabelId: string;
}

/**
 * Browser-safe helper computing the earliest batch payout window (1st–5th of the
 * payout month) after the mandatory 60-day holding period.
 */
export function getNextAffiliatePayoutWindow(createdAtIso: string): PayoutWindowInfo {
  const created = new Date(createdAtIso);
  const baseTime = Number.isNaN(created.getTime()) ? Date.now() : created.getTime();
  const eligibleAt = new Date(baseTime + AFFILIATE_PAYOUT_HOLD_DAYS * 24 * 60 * 60 * 1000);
  const now = new Date();
  const diffMs = eligibleAt.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  const isEligibleNow = diffMs <= 0;

  const batchMonth =
    eligibleAt.getDate() <= 5
      ? new Date(eligibleAt.getFullYear(), eligibleAt.getMonth(), 1)
      : new Date(eligibleAt.getFullYear(), eligibleAt.getMonth() + 1, 1);

  const trMonth = batchMonth.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
  const enMonth = batchMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const idMonth = batchMonth.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  return {
    eligibleAt,
    isEligibleNow,
    daysRemaining,
    windowLabelTr: `1–5 ${trMonth}`,
    windowLabelEn: `1–5 ${enMonth}`,
    windowLabelId: `1–5 ${idMonth}`,
  };
}
