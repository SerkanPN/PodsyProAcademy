import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  buildExtensionCorsHeaders,
  resolveWorkspaceUser,
} from '@/lib/etsy/extension-auth.server';
import { checkRateLimit } from '@/lib/security/validation';
import { isMissingTableError } from '@/lib/etsy/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MessageAssistSchema = z.object({
  mode: z.enum(['analyze_and_suggest', 'translate_draft']),
  sellerLocale: z.enum(['en', 'tr', 'id']).default('tr'),
  conversationId: z.string().trim().max(120).optional().default(''),
  buyerName: z.string().trim().max(140).optional().default(''),
  buyerMessage: z.string().trim().max(4000).optional().default(''),
  recentThread: z
    .array(
      z.object({
        sender: z.enum(['buyer', 'seller', 'unknown']).default('unknown'),
        text: z.string().trim().max(1500),
      })
    )
    .max(10)
    .optional()
    .default([]),
  sellerDraft: z.string().trim().max(3000).optional().default(''),
  tone: z.enum(['warm', 'professional', 'firm_policy']).optional().default('warm'),
  orderId: z.union([z.number(), z.string()]).optional().nullable(),
  listingTitle: z.string().trim().max(300).optional().default(''),
  shopPoliciesSummary: z.string().trim().max(1000).optional().default(''),
});

const ANALYZE_SCHEMA = {
  type: 'object',
  properties: {
    buyer_message_translated: { type: 'string' },
    detected_intent: {
      type: 'string',
      enum: [
        'shipping_delay',
        'customization',
        'refund_or_cancel',
        'digital_download_help',
        'sizing_or_product_question',
        'bulk_or_discount',
        'damaged_or_wrong_item',
        'positive_feedback',
        'general_question',
      ],
    },
    urgency: { type: 'string', enum: ['low', 'medium', 'high'] },
    order_insight: { type: 'string' },
    policy_tip_local: { type: 'string' },
    suggested_replies: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          style: {
            type: 'string',
            enum: ['polite_quick', 'solution_focused', 'polite_boundary'],
          },
          label_local: { type: 'string' },
          reply_en: { type: 'string' },
          back_translation_local: { type: 'string' },
        },
        required: ['style', 'label_local', 'reply_en', 'back_translation_local'],
      },
    },
  },
  required: [
    'buyer_message_translated',
    'detected_intent',
    'urgency',
    'order_insight',
    'policy_tip_local',
    'suggested_replies',
  ],
};

const TRANSLATE_DRAFT_SCHEMA = {
  type: 'object',
  properties: {
    reply_en: { type: 'string' },
    back_translation_local: { type: 'string' },
    policy_tip_local: { type: 'string' },
  },
  required: ['reply_en', 'back_translation_local', 'policy_tip_local'],
};

function localeDisplayName(locale: 'en' | 'tr' | 'id'): string {
  if (locale === 'tr') return 'Turkish (Türkçe)';
  if (locale === 'id') return 'Indonesian (Bahasa Indonesia)';
  return 'English';
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildExtensionCorsHeaders(request),
  });
}

export async function POST(request: NextRequest) {
  const corsHeaders = buildExtensionCorsHeaders(request);
  const auth = await resolveWorkspaceUser(request);
  if (!auth) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required' },
      { status: 401, headers: corsHeaders }
    );
  }

  const rate = checkRateLimit(`ext:msg-assist:${auth.userId}`, 40, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests. Please wait a minute.' },
      { status: 429, headers: { ...corsHeaders, 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: 'AI Message Assistant is temporarily unavailable.' },
      { status: 503, headers: corsHeaders }
    );
  }

  let bodyRaw: unknown;
  try {
    bodyRaw = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body' },
      { status: 400, headers: corsHeaders }
    );
  }

  const parsed = MessageAssistSchema.safeParse(bodyRaw);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid message assist payload' },
      { status: 400, headers: corsHeaders }
    );
  }

  const data = parsed.data;
  if (data.mode === 'analyze_and_suggest' && !data.buyerMessage && data.recentThread.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'Provide buyerMessage or recentThread to analyze.' },
      { status: 400, headers: corsHeaders }
    );
  }
  if (data.mode === 'translate_draft' && !data.sellerDraft) {
    return NextResponse.json(
      { ok: false, error: 'Provide sellerDraft to translate.' },
      { status: 400, headers: corsHeaders }
    );
  }

  // Enrich with synced order context from etsy_receipts if orderId provided
  let linkedOrderContext = '';
  const numericOrderId =
    data.orderId !== null && data.orderId !== undefined && /^\d{5,20}$/.test(String(data.orderId))
      ? Number(data.orderId)
      : null;

  if (numericOrderId) {
    try {
      const admin = createAdminClient();
      const { data: orderRow } = await admin
        .from('etsy_receipts')
        .select(
          'etsy_receipt_id, status, grandtotal_amount, currency, is_paid, is_shipped, buyer_country_iso, items_count, items_json, receipt_created_at'
        )
        .eq('user_id', auth.userId)
        .eq('etsy_receipt_id', numericOrderId)
        .maybeSingle();

      if (orderRow) {
        linkedOrderContext = JSON.stringify({
          receipt_id: orderRow.etsy_receipt_id,
          status: orderRow.status,
          total: `${orderRow.grandtotal_amount} ${orderRow.currency}`,
          is_paid: orderRow.is_paid,
          is_shipped: orderRow.is_shipped,
          country: orderRow.buyer_country_iso,
          items_count: orderRow.items_count,
          order_date: orderRow.receipt_created_at,
          items: orderRow.items_json,
        });
      }
    } catch {
      // Optional order context
    }
  }

  const sellerLang = localeDisplayName(data.sellerLocale);
  const systemInstruction = `You are PodsyPro Etsy Seller Customer Support Coach & Translator.
You help non-English Etsy sellers understand buyer messages and reply in warm, natural, polite Etsy-standard English while complying with Etsy Purchase Protection & Seller Policies.

CRITICAL SAFETY RULES:
1. NEVER hallucinate or invent tracking numbers, shipping carriers, delivery dates, refund amounts, or policy guarantees that were NOT explicitly provided in the input or order context.
2. If specific info is missing (e.g., tracking number or dispatch date), use a clear bracketed placeholder like [TRACKING NUMBER] or [DATE] or tell the buyer you will check and update them right away.
3. Never encourage off-Etsy payments or violating Etsy policies (e.g. asking buyers to change reviews in exchange for refunds).
4. Write all local translations, order insights, labels, and policy tips in ${sellerLang}.
5. Write all reply_en values in natural, courteous, concise Etsy US/UK buyer-facing English.
6. Return valid JSON strictly matching the schema.`;

  const inputBlocks: string[] = [
    `Mode: ${data.mode}`,
    `Seller Native Language: ${sellerLang}`,
    `Requested Tone: ${data.tone}`,
  ];
  if (data.buyerName) inputBlocks.push(`Buyer Name: ${data.buyerName}`);
  if (data.listingTitle) inputBlocks.push(`Related Listing: ${data.listingTitle}`);
  if (linkedOrderContext) inputBlocks.push(`Verified Synced Order Data: ${linkedOrderContext}`);
  if (data.shopPoliciesSummary) inputBlocks.push(`Shop Policies: ${data.shopPoliciesSummary}`);
  if (data.recentThread.length > 0) {
    inputBlocks.push(
      `Recent Conversation Thread:\n${data.recentThread
        .map((m) => `[${m.sender.toUpperCase()}]: ${m.text}`)
        .join('\n')}`
    );
  }
  if (data.buyerMessage) inputBlocks.push(`Latest Buyer Message:\n${data.buyerMessage}`);
  if (data.sellerDraft) inputBlocks.push(`Seller Draft (to convert into natural Etsy English):\n${data.sellerDraft}`);

  if (data.mode === 'analyze_and_suggest') {
    inputBlocks.push(
      `Generate exactly 3 suggested_replies with styles: "polite_quick", "solution_focused", and "polite_boundary".`
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: inputBlocks.join('\n\n'),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: data.mode === 'analyze_and_suggest' ? ANALYZE_SCHEMA : TRANSLATE_DRAFT_SCHEMA,
      },
    });

    const rawText = (interaction.output_text || '').trim();
    if (!rawText) {
      return NextResponse.json(
        { ok: false, error: 'AI returned an empty response. Please try again.' },
        { status: 502, headers: corsHeaders }
      );
    }

    let resultJson: Record<string, unknown>;
    try {
      resultJson = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      const s = rawText.indexOf('{');
      const e = rawText.lastIndexOf('}');
      if (s !== -1 && e > s) {
        resultJson = JSON.parse(rawText.slice(s, e + 1)) as Record<string, unknown>;
      } else {
        throw new Error('Malformed JSON output from AI');
      }
    }

    // Best-effort telemetry logging (no raw PII stored)
    try {
      const admin = createAdminClient();
      const { error: logErr } = await admin.from('etsy_message_assist_logs').insert({
        user_id: auth.userId,
        conversation_id: data.conversationId || null,
        mode: data.mode,
        seller_locale: data.sellerLocale,
        detected_intent:
          typeof resultJson.detected_intent === 'string' ? resultJson.detected_intent : null,
        urgency: typeof resultJson.urgency === 'string' ? resultJson.urgency : null,
        tone: data.tone,
      });
      if (logErr && !isMissingTableError(logErr.code, logErr.message)) {
        // Non-blocking
      }
    } catch {
      // Non-blocking
    }

    return NextResponse.json(
      {
        ok: true,
        mode: data.mode,
        hasOrderContext: Boolean(linkedOrderContext),
        result: resultJson,
      },
      { headers: corsHeaders }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Message assistant failed';
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: corsHeaders }
    );
  }
}
