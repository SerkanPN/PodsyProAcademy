import { z } from 'zod';
import { getSubdomainUrl } from '@/lib/config/domains';

export const HIGH_CLASS_MARKETPLACES = [
  'Amazon',
  'Walmart',
  'eBay',
  'Etsy',
  'Shopee',
  'Lazada',
  'Tokopedia',
  'AliExpress',
  'Alibaba',
] as const;

export const PRIORITY_READER_CODE = 'BOOK2027';

export const EbookLeadSchema = z.object({
  kind: z.literal('ebook'),
  firstName: z.string().trim().min(1, 'Nama depan wajib diisi').max(80),
  lastName: z.string().trim().min(1, 'Nama belakang wajib diisi').max(80),
  email: z.string().trim().email('Masukkan alamat email yang valid').max(180),
  whatsapp: z.string().trim().min(8, 'Masukkan nomor WhatsApp aktif').max(32),
  city: z.string().trim().min(2, 'Kota domisili wajib diisi').max(100),
  profession: z.string().trim().min(2, 'Profesi / kesibukan wajib diisi').max(120),
  website: z.string().max(120).optional().default(''),
  utmSource: z.string().max(120).optional().default(''),
  utmMedium: z.string().max(120).optional().default(''),
  utmCampaign: z.string().max(120).optional().default(''),
});

export const StudentApplySchema = z.object({
  kind: z.literal('student_apply'),
  fullName: z.string().trim().min(2, 'Nama lengkap wajib diisi').max(140),
  email: z.string().trim().email('Masukkan alamat email yang valid').max(180),
  whatsapp: z.string().trim().min(8, 'Masukkan nomor WhatsApp aktif').max(32),
  city: z.string().trim().min(2, 'Kota domisili wajib diisi').max(100),
  priorityCode: z.string().trim().max(40).optional().default(''),
  experienceLevel: z.enum([
    'zero',
    'tried_little',
    'active_seller_designer',
  ]),
  deviceType: z.enum(['laptop_pc', 'phone_only']),
  dailyCommitment: z.enum(['ready_daily', 'unsure']),
  motivation: z.string().trim().min(10, 'Ceritakan singkat target dan kesiapan Anda').max(1500),
  website: z.string().max(120).optional().default(''),
  utmSource: z.string().max(120).optional().default(''),
  utmMedium: z.string().max(120).optional().default(''),
  utmCampaign: z.string().max(120).optional().default(''),
});

export const HighClassWaitlistSchema = z.object({
  kind: z.literal('highclass_waitlist'),
  fullName: z.string().trim().min(2, 'Nama lengkap wajib diisi').max(140),
  email: z.string().trim().email('Masukkan alamat email yang valid').max(180),
  whatsapp: z.string().trim().min(8, 'Masukkan nomor WhatsApp aktif').max(32),
  sellerProfile: z.enum([
    'graphic_designer_pod',
    'local_marketplace_seller',
    'global_marketplace_seller',
    'brand_owner_team',
  ]),
  marketplaces: z
    .array(z.enum(HIGH_CLASS_MARKETPLACES))
    .min(1, 'Pilih minimal satu marketplace')
    .max(9),
  priorityCode: z.string().trim().max(40).optional().default(''),
  biggestChallenge: z.string().trim().max(1500).optional().default(''),
  website: z.string().max(120).optional().default(''),
  utmSource: z.string().max(120).optional().default(''),
  utmMedium: z.string().max(120).optional().default(''),
  utmCampaign: z.string().max(120).optional().default(''),
});

export const FunnelSubmissionSchema = z.discriminatedUnion('kind', [
  EbookLeadSchema,
  StudentApplySchema,
  HighClassWaitlistSchema,
]);

export type FunnelKind = 'ebook' | 'student_apply' | 'highclass_waitlist';
export type FunnelLeadStatus =
  | 'new'
  | 'contacted'
  | 'approved'
  | 'proof_received'
  | 'enrolled'
  | 'expired'
  | 'quota_full'
  | 'rejected'
  | 'archived';

export type StudentAutoDecision =
  | 'approved_2h'
  | 'rejected_experienced'
  | 'rejected_criteria'
  | 'quota_full';

export interface FunnelLeadRow {
  id: string;
  funnel_kind: FunnelKind;
  status: FunnelLeadStatus;
  full_name: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  whatsapp: string;
  city: string | null;
  profession: string | null;
  priority_code: string | null;
  experience_level: string | null;
  device_type: string | null;
  daily_commitment: string | null;
  motivation: string | null;
  seller_profile: string | null;
  marketplaces: string[] | null;
  biggest_challenge: string | null;
  source_host: string | null;
  admin_note: string | null;
  decision_code?: string | null;
  reservation_expires_at?: string | null;
  payment_proof_submitted_at?: string | null;
  expired_notified_at?: string | null;
  followup_24h_sent_at?: string | null;
  followup_72h_sent_at?: string | null;
  followup_cancelled_at?: string | null;
  launch_email_sent_at?: string | null;
  last_email_template?: string | null;
  last_email_sent_at?: string | null;
  created_at: string;
}

export function buildFunnelLink(
  target: 'form' | 'join' | 'waitlist',
  prefill?: {
    code?: string;
    name?: string;
    email?: string;
    wa?: string;
    city?: string;
    from?: string;
  }
): string {
  const base = getSubdomainUrl(target);
  if (!prefill) return base;
  const params = new URLSearchParams();
  if (prefill.code?.trim()) params.set('code', prefill.code.trim().slice(0, 40));
  if (prefill.name?.trim()) params.set('name', prefill.name.trim().slice(0, 120));
  if (prefill.email?.trim()) params.set('email', prefill.email.trim().slice(0, 160));
  if (prefill.wa?.trim()) params.set('wa', prefill.wa.trim().slice(0, 32));
  if (prefill.city?.trim()) params.set('city', prefill.city.trim().slice(0, 80));
  if (prefill.from?.trim()) params.set('from', prefill.from.trim().slice(0, 32));
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
