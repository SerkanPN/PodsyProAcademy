// Server-only transactional email helper (Resend HTTP API).
// Always escapes untrusted strings before rendering HTML emails.

const DEFAULT_NOTIFY_RECIPIENTS = ['support@podsy.pro', 'serkan@podsy.pro'];

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getNotifyRecipients(): string[] {
  const configured = process.env.PAYMENT_NOTIFY_EMAILS?.trim();
  if (!configured) return DEFAULT_NOTIFY_RECIPIENTS;
  const parsed = configured
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item));
  const merged = new Set([...DEFAULT_NOTIFY_RECIPIENTS, ...parsed]);
  return Array.from(merged);
}

interface SendEmailPayload {
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  from?: string;
}

async function sendEmail(payload: SendEmailPayload): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn('[email] RESEND_API_KEY is not configured; skipped outbound email:', payload.subject);
    return { ok: false, skipped: true, error: 'Email provider not configured' };
  }

  const from =
    payload.from?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    'PodsyPro Academy <support@podsy.pro>';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: payload.to,
        reply_to: payload.replyTo,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error('[email] Provider rejected email:', res.status, errText.slice(0, 200));
      return { ok: false, error: `Email send failed (${res.status})` };
    }

    return { ok: true };
  } catch (err) {
    console.error('[email] Network error sending email:', err instanceof Error ? err.message : 'unknown');
    return { ok: false, error: 'Email network error' };
  }
}

export async function sendTransactionalHtmlEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  from?: string;
  replyTo?: string;
}): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const recipient = input.to.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    return { ok: false, error: 'Invalid recipient email address' };
  }
  return sendEmail({
    to: [recipient],
    subject: input.subject,
    html: input.html,
    text: input.text,
    from: input.from,
    replyTo: input.replyTo,
  });
}

export interface PaymentAlertInput {
  requestId?: string;
  studentName: string;
  studentEmail: string;
  studentPhone?: string;
  planName: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  referenceNote: string;
  hasReceipt: boolean;
  receiptPath?: string | null;
  source: 'enrollment' | 'upgrade';
  adminReviewUrl: string;
}

export async function sendAdminPaymentAlertEmail(input: PaymentAlertInput) {
  const recipients = getNotifyRecipients();
  const safeName = escapeHtml(input.studentName);
  const safeEmail = escapeHtml(input.studentEmail);
  const safePhone = escapeHtml(input.studentPhone || '—');
  const safePlan = escapeHtml(input.planName);
  const safeAmount = escapeHtml(`${input.amount} ${input.currency}`);
  const safeMethod = escapeHtml(input.paymentMethod);
  const safeRef = escapeHtml(input.referenceNote);
  const safeSource = input.source === 'enrollment' ? 'New Paid Enrollment' : 'Plan Upgrade / Payment Notice';
  const safeReceipt = input.hasReceipt ? 'Yes — attached in Admin Payments' : 'No file attached';
  const safeUrl = /^https?:\/\//i.test(input.adminReviewUrl)
    ? input.adminReviewUrl
    : 'https://admin.podsy.pro/payments';

  const subject = `[Podsy Pro Payment] ${input.studentName} — ${input.planName} (${input.amount} ${input.currency})`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #18181b; max-width: 600px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 12px; overflow: hidden;">
      <div style="background: #18181b; color: #ffffff; padding: 20px 24px;">
        <p style="margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #fb923c; font-weight: 700;">Podsy Pro · Payment Verification Required</p>
        <h2 style="margin: 6px 0 0; font-size: 20px;">${safeSource}</h2>
      </div>
      <div style="padding: 24px; background: #ffffff;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr><td style="padding: 8px 0; color: #71717a; width: 150px;">Student Name</td><td style="padding: 8px 0; font-weight: 600;">${safeName}</td></tr>
          <tr><td style="padding: 8px 0; color: #71717a;">Email</td><td style="padding: 8px 0;">${safeEmail}</td></tr>
          <tr><td style="padding: 8px 0; color: #71717a;">Phone / WhatsApp</td><td style="padding: 8px 0;">${safePhone}</td></tr>
          <tr><td style="padding: 8px 0; color: #71717a;">Plan</td><td style="padding: 8px 0; font-weight: 600;">${safePlan}</td></tr>
          <tr><td style="padding: 8px 0; color: #71717a;">Amount</td><td style="padding: 8px 0; font-weight: 700; color: #ea580c;">${safeAmount}</td></tr>
          <tr><td style="padding: 8px 0; color: #71717a;">Payment Method</td><td style="padding: 8px 0; font-weight: 600;">${safeMethod}</td></tr>
          <tr><td style="padding: 8px 0; color: #71717a;">Proof File</td><td style="padding: 8px 0;">${safeReceipt}</td></tr>
          <tr><td style="padding: 8px 0; color: #71717a; vertical-align: top;">Reference / Note</td><td style="padding: 8px 0; white-space: pre-wrap;">${safeRef}</td></tr>
        </table>
        <div style="margin-top: 24px;">
          <a href="${escapeHtml(safeUrl)}" style="display: inline-block; background: #F1641E; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 22px; border-radius: 8px;">Review Payment in Admin Panel →</a>
        </div>
        <p style="margin-top: 16px; font-size: 12px; color: #71717a;">
          The student's account is currently set to pending verification. Please review within 24 hours.
        </p>
      </div>
    </div>
  `.trim();

  const text = [
    `Podsy Pro - ${safeSource}`,
    `Student: ${input.studentName}`,
    `Email: ${input.studentEmail}`,
    `Phone: ${input.studentPhone || '—'}`,
    `Plan: ${input.planName}`,
    `Amount: ${input.amount} ${input.currency}`,
    `Method: ${input.paymentMethod}`,
    `Proof Uploaded: ${input.hasReceipt ? 'Yes' : 'No'}`,
    `Reference: ${input.referenceNote}`,
    `Admin Review: ${safeUrl}`,
  ].join('\n');

  return sendEmail({
    to: recipients,
    replyTo: input.studentEmail,
    subject,
    html,
    text,
  });
}

export async function sendStudentApprovalEmail(input: {
  studentEmail: string;
  studentName: string;
  planName: string;
  loginUrl: string;
}) {
  const safeName = escapeHtml(input.studentName || 'Student');
  const safePlan = escapeHtml(input.planName);
  const safeUrl = /^https?:\/\//i.test(input.loginUrl) ? input.loginUrl : 'https://podsy.pro/login';

  return sendEmail({
    to: [input.studentEmail],
    subject: `Your Podsy Pro account is now active (${input.planName})`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #18181b; max-width: 560px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 12px; overflow: hidden;">
        <div style="background: #18181b; color: #ffffff; padding: 20px 24px;">
          <p style="margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #fb923c; font-weight: 700;">Podsy Pro Digital Art Academy</p>
          <h2 style="margin: 6px 0 0; font-size: 20px;">Payment Approved & Access Unlocked</h2>
        </div>
        <div style="padding: 24px; background: #ffffff; font-size: 14px; line-height: 1.6;">
          <p>Hello ${safeName},</p>
          <p>Your payment has been verified and your <strong>${safePlan}</strong> student account is now active. You can sign in to access your dashboard, connected stores, academy lessons, and tools.</p>
          <div style="margin: 24px 0;">
            <a href="${escapeHtml(safeUrl)}" style="display: inline-block; background: #F1641E; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 22px; border-radius: 8px;">Sign In to Your Account →</a>
          </div>
          <p style="font-size: 12px; color: #71717a;">If you need help, reply or email support@podsy.pro.</p>
        </div>
      </div>
    `.trim(),
    text: `Hello ${input.studentName || 'Student'},\n\nYour payment has been verified and your ${input.planName} account is now active.\nSign in here: ${safeUrl}\n\nSupport: support@podsy.pro`,
  });
}

export async function sendStudentRejectionEmail(input: {
  studentEmail: string;
  studentName: string;
  planName: string;
  reason?: string | null;
  retryUrl: string;
}) {
  const safeName = escapeHtml(input.studentName || 'Student');
  const safePlan = escapeHtml(input.planName);
  const safeReason = escapeHtml(
    input.reason?.trim() || 'The uploaded payment proof could not be verified. Please double check the amount and transaction reference.'
  );
  const safeUrl = /^https?:\/\//i.test(input.retryUrl) ? input.retryUrl : 'https://podsy.pro/account';

  return sendEmail({
    to: [input.studentEmail],
    subject: `Action required: Payment proof could not be verified (${input.planName})`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #18181b; max-width: 560px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 12px; overflow: hidden;">
        <div style="background: #18181b; color: #ffffff; padding: 20px 24px;">
          <p style="margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #fb923c; font-weight: 700;">Podsy Pro Digital Art Academy</p>
          <h2 style="margin: 6px 0 0; font-size: 20px;">Payment Verification Update</h2>
        </div>
        <div style="padding: 24px; background: #ffffff; font-size: 14px; line-height: 1.6;">
          <p>Hello ${safeName},</p>
          <p>We reviewed your payment submission for <strong>${safePlan}</strong>, and we were unable to verify it with the following note:</p>
          <div style="margin: 16px 0; padding: 12px 14px; border-left: 4px solid #e11d48; background: #fff1f2; border-radius: 6px; font-size: 13px; color: #881337;">
            ${safeReason}
          </div>
          <p>Please upload a clear screenshot or PDF receipt with your transaction reference to complete verification:</p>
          <div style="margin: 22px 0;">
            <a href="${escapeHtml(safeUrl)}" style="display: inline-block; background: #F1641E; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 22px; border-radius: 8px;">Upload New Payment Proof →</a>
          </div>
          <p style="font-size: 12px; color: #71717a;">If you believe this is a mistake, reply or email support@podsy.pro.</p>
        </div>
      </div>
    `.trim(),
    text: `Hello ${input.studentName || 'Student'},\n\nWe could not verify your payment for ${input.planName}.\nNote: ${input.reason || 'Please re-upload a clear receipt.'}\n\nRetry here: ${safeUrl}\n\nSupport: support@podsy.pro`,
  });
}

export async function sendBulkAnnouncementEmail(input: {
  recipients: string[];
  subject: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): Promise<{ ok: boolean; sent: number; failed: number; skipped?: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      sent: 0,
      failed: input.recipients.length,
      skipped: true,
      error: 'RESEND_API_KEY ortam değişkeni tanımlı değil.',
    };
  }

  const validEmails = Array.from(
    new Set(
      input.recipients
        .map((e) => e.trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    )
  );
  if (validEmails.length === 0) {
    return { ok: false, sent: 0, failed: 0, error: 'Geçerli alıcı e-posta adresi bulunamadı.' };
  }

  const safeSubject = escapeHtml(input.subject.trim());
  const safeBodyHtml = escapeHtml(input.body.trim()).replace(/\n/g, '<br />');
  const safeCtaUrl =
    input.ctaUrl && /^https?:\/\//i.test(input.ctaUrl.trim()) ? input.ctaUrl.trim() : '';
  const safeCtaLabel = escapeHtml(input.ctaLabel?.trim() || 'Podsy Pro');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #18181b; max-width: 600px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 12px; overflow: hidden;">
      <div style="background: #18181b; color: #ffffff; padding: 20px 24px;">
        <p style="margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #fb923c; font-weight: 700;">Podsy Pro Digital Art Academy</p>
        <h2 style="margin: 6px 0 0; font-size: 19px;">${safeSubject}</h2>
      </div>
      <div style="padding: 24px; background: #ffffff; font-size: 14px; line-height: 1.65;">
        <div>${safeBodyHtml}</div>
        ${
          safeCtaUrl
            ? `<div style="margin-top: 24px;"><a href="${escapeHtml(safeCtaUrl)}" style="display: inline-block; background: #F1641E; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 22px; border-radius: 8px;">${safeCtaLabel} →</a></div>`
            : ''
        }
        <p style="margin-top: 24px; font-size: 12px; color: #71717a;">Podsy Pro · Digital Art House LTD · support@podsy.pro</p>
      </div>
    </div>
  `.trim();

  let sent = 0;
  let failed = 0;

  // Send individually in small parallel chunks so recipient emails are never exposed to each other
  const chunkSize = 5;
  for (let i = 0; i < validEmails.length; i += chunkSize) {
    const chunk = validEmails.slice(i, i + chunkSize);
    const results = await Promise.all(
      chunk.map((addr) =>
        sendEmail({
          to: [addr],
          subject: input.subject.trim(),
          html,
          text: `${input.body.trim()}${safeCtaUrl ? `\n\n${safeCtaUrl}` : ''}\n\nPodsy Pro · support@podsy.pro`,
        })
      )
    );
    for (const r of results) {
      if (r.ok) sent += 1;
      else failed += 1;
    }
  }

  return { ok: sent > 0, sent, failed };
}
