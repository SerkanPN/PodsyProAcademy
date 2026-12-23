import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/security/validation';
import { sendBulkAnnouncementEmail } from '@/lib/notifications/email';

const ConsultationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  shopUrl: z.string().trim().max(300).optional().default(''),
  topic: z.enum([
    'free_training',
    'personalization_tools',
    'pod_early_access',
    'shop_consultation',
  ]),
  message: z.string().trim().min(5).max(1500),
  locale: z.enum(['en', 'tr', 'id']).optional().default('en'),
});

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';
  const limit = checkRateLimit(`consultation:${ip}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const parsed = ConsultationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please complete your name, valid email address, and short message.' },
      { status: 400 }
    );
  }

  const { name, email, shopUrl, topic, message, locale } = parsed.data;
  const adminRecipients = ['support@podsy.pro', 'serkan@podsy.pro'];

  try {
    await sendBulkAnnouncementEmail({
      recipients: adminRecipients,
      subject: `[Podsy Pro Consultation · ${topic}] ${name}`,
      body: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Locale: ${locale.toUpperCase()}`,
        `Etsy Shop / URL: ${shopUrl || 'Not provided yet'}`,
        `Topic: ${topic}`,
        '',
        message,
      ].join('\n'),
    });
  } catch {
    // Non-fatal if outbound email provider is unconfigured in local dev
  }

  return NextResponse.json({ ok: true });
}
