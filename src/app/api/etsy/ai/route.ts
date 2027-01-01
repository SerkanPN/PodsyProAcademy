import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { resolveWorkspaceUser } from '@/lib/etsy/extension-auth.server';
import { checkRateLimit } from '@/lib/security/validation';
import { saveAnalysisToPool } from '@/lib/etsy/pool.server';

const AiRequestSchema = z.object({
  mode: z.enum(['keyword', 'listing', 'shop', 'idea', 'clone', 'report']),
  locale: z.enum(['en', 'tr', 'id']).optional().default('en'),
  prompt: z.string().max(3000).optional().default(''),
  title: z.string().max(300).optional().default(''),
  tags: z.array(z.string().max(60)).max(25).optional().default([]),
  description: z.string().max(6000).optional().default(''),
  price: z.union([z.number(), z.string()]).optional(),
  shopName: z.string().max(150).optional().default(''),
  shopTitle: z.string().max(300).optional().default(''),
  announcement: z.string().max(2000).optional().default(''),
  extraNotes: z.string().max(1500).optional().default(''),
});

const SCHEMAS: Record<z.infer<typeof AiRequestSchema>['mode'], Record<string, unknown>> = {
  keyword: {
    type: 'object',
    properties: {
      summary: { type: 'string' },
      opportunityScore: { type: 'number' },
      buyerIntent: { type: 'string' },
      longTailKeywords: { type: 'array', items: { type: 'string' } },
      recommendedTags: { type: 'array', items: { type: 'string' } },
      pricingRangeUsd: { type: 'string' },
      actionSteps: { type: 'array', items: { type: 'string' } },
    },
    required: ['summary', 'opportunityScore', 'longTailKeywords', 'recommendedTags', 'actionSteps'],
  },
  listing: {
    type: 'object',
    properties: {
      seoScore: { type: 'number' },
      strengths: { type: 'array', items: { type: 'string' } },
      weaknesses: { type: 'array', items: { type: 'string' } },
      optimizedTitle: { type: 'string' },
      optimizedTags: { type: 'array', items: { type: 'string' } },
      optimizedDescription: { type: 'string' },
      conversionTips: { type: 'array', items: { type: 'string' } },
    },
    required: [
      'seoScore',
      'strengths',
      'weaknesses',
      'optimizedTitle',
      'optimizedTags',
      'optimizedDescription',
    ],
  },
  shop: {
    type: 'object',
    properties: {
      brandScore: { type: 'number' },
      positioningSummary: { type: 'string' },
      recommendedTagline: { type: 'string' },
      recommendedAnnouncement: { type: 'string' },
      missingTrustSignals: { type: 'array', items: { type: 'string' } },
      growthActions: { type: 'array', items: { type: 'string' } },
    },
    required: [
      'brandScore',
      'positioningSummary',
      'recommendedTagline',
      'recommendedAnnouncement',
      'growthActions',
    ],
  },
  idea: {
    type: 'object',
    properties: {
      nicheTheme: { type: 'string' },
      ideas: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            productTitle: { type: 'string' },
            format: { type: 'string' },
            targetBuyer: { type: 'string' },
            suggestedPriceUsd: { type: 'string' },
            tags: { type: 'array', items: { type: 'string' } },
            whyItSells: { type: 'string' },
          },
          required: ['productTitle', 'format', 'targetBuyer', 'suggestedPriceUsd', 'tags', 'whyItSells'],
        },
      },
    },
    required: ['nicheTheme', 'ideas'],
  },
  clone: {
    type: 'object',
    properties: {
      originalityNote: { type: 'string' },
      optimizedTitle: { type: 'string' },
      optimizedTags: { type: 'array', items: { type: 'string' } },
      optimizedDescription: { type: 'string' },
      mockupAngles: { type: 'array', items: { type: 'string' } },
      differentiators: { type: 'array', items: { type: 'string' } },
    },
    required: [
      'originalityNote',
      'optimizedTitle',
      'optimizedTags',
      'optimizedDescription',
      'mockupAngles',
    ],
  },
  report: {
    type: 'object',
    properties: {
      headline: { type: 'string' },
      executiveSummary: { type: 'string' },
      topPriorities: { type: 'array', items: { type: 'string' } },
      weeklyChecklist: { type: 'array', items: { type: 'string' } },
      riskWarnings: { type: 'array', items: { type: 'string' } },
    },
    required: ['headline', 'executiveSummary', 'topPriorities', 'weeklyChecklist'],
  },
};

function languageInstruction(locale: 'en' | 'tr' | 'id'): string {
  if (locale === 'tr') {
    return 'Write all explanations, summaries, and tips in natural, clear Turkish. For Etsy SEO titles, 13 tags (each <= 20 chars), and product descriptions, generate high-converting English Etsy marketplace copy unless the prompt specifically asks for Turkish storefront copy.';
  }
  if (locale === 'id') {
    return 'Write all explanations, summaries, and tips in natural Bahasa Indonesia. For Etsy SEO titles, 13 tags (each <= 20 chars), and product descriptions, generate high-converting English Etsy marketplace copy unless the prompt explicitly asks otherwise.';
  }
  return 'Write all explanations, summaries, titles, 13 tags (each <= 20 chars), and descriptions in clear, high-converting English.';
}

function normalizeEtsySeoTitle(rawTitle: string): string {
  const cleaned = rawTitle.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const words = cleaned.split(' ').slice(0, 14);
  let out = '';
  for (const w of words) {
    const candidate = out ? `${out} ${w}` : w;
    if (candidate.length <= 100) {
      out = candidate;
    } else {
      break;
    }
  }
  return out || cleaned.slice(0, 100).trim();
}

function normalizeEtsySeoTags(rawTags: unknown): string[] {
  if (!Array.isArray(rawTags)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawTags) {
    const tag = String(item || '')
      .replace(/[,;|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 20)
      .trim();
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= 13) break;
  }
  return out;
}

export async function POST(request: NextRequest) {
  const auth = await resolveWorkspaceUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`etsy:ai:${auth.userId}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many AI requests. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'PodsyPro AI is temporarily unavailable. Please try again shortly.' },
      { status: 503 }
    );
  }

  let bodyRaw: unknown;
  try {
    bodyRaw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = AiRequestSchema.safeParse(bodyRaw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid AI request payload' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = `You are PodsyPro Etsy & Print-on-Demand Growth Strategist.
${languageInstruction(data.locale)}

Rules:
- Strictly respect modern Etsy SEO 2025/2026 standards: Etsy listing titles MUST be <= 100 characters and <= 14 words, natural buyer-friendly English, front-loading the primary keyword with ZERO repeated words and no keyword stuffing.
- Generate at most 13 unique multi-word tags where EVERY SINGLE tag is strictly <= 20 characters and avoids repeating the exact same phrase.
- When generating listing descriptions, write 900-1500 characters covering item value, file specs or garment sizing, delivery expectations, and clear call-to-action.
- Never promote trademarked brands, celebrity IP, or misleading income claims.
- Return valid JSON strictly matching the requested schema.`;

  const inputParts: string[] = [`Mode: ${data.mode}`];
  if (data.prompt) inputParts.push(`User Prompt / Niche / Keyword: ${data.prompt}`);
  if (data.title) inputParts.push(`Listing Title: ${data.title}`);
  if (data.tags.length > 0) inputParts.push(`Current Tags: ${data.tags.join(', ')}`);
  if (data.description) inputParts.push(`Description:\n${data.description}`);
  if (data.price !== undefined) inputParts.push(`Price: ${data.price}`);
  if (data.shopName) inputParts.push(`Shop Name: ${data.shopName}`);
  if (data.shopTitle) inputParts.push(`Shop Tagline/Title: ${data.shopTitle}`);
  if (data.announcement) inputParts.push(`Shop Announcement: ${data.announcement}`);
  if (data.extraNotes) inputParts.push(`Extra Context: ${data.extraNotes}`);

  if (inputParts.length === 1) {
    return NextResponse.json(
      { error: 'Please provide a keyword, listing details, or prompt to analyze.' },
      { status: 400 }
    );
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: inputParts.join('\n\n'),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SCHEMAS[data.mode],
      },
    });

    const rawText = (interaction.output_text || '').trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'AI returned an empty response. Please try again.' },
        { status: 502 }
      );
    }

    let resultJson: Record<string, unknown>;
    try {
      resultJson = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      const start = rawText.indexOf('{');
      const end = rawText.lastIndexOf('}');
      if (start !== -1 && end > start) {
        resultJson = JSON.parse(rawText.slice(start, end + 1)) as Record<string, unknown>;
      } else {
        throw new Error('Malformed JSON output from AI');
      }
    }

    if (typeof resultJson.optimizedTitle === 'string') {
      resultJson.optimizedTitle = normalizeEtsySeoTitle(resultJson.optimizedTitle);
    }
    if (Array.isArray(resultJson.optimizedTags)) {
      resultJson.optimizedTags = normalizeEtsySeoTags(resultJson.optimizedTags);
    }
    if (Array.isArray(resultJson.recommendedTags)) {
      resultJson.recommendedTags = normalizeEtsySeoTags(resultJson.recommendedTags);
    }

    const promptSummary = (
      data.prompt ||
      data.title ||
      data.shopName ||
      `${data.mode} analysis`
    ).slice(0, 240);

    let savedId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    try {
      const admin = createAdminClient();
      const { data: inserted } = await admin
        .from('etsy_ai_generations')
        .insert({
          user_id: auth.userId,
          studio_type: data.mode,
          prompt: promptSummary,
          result_json: resultJson,
        })
        .select('id, created_at')
        .maybeSingle();

      if (inserted?.id) {
        savedId = inserted.id;
      }
    } catch {
      // Gracefully continue even if migration 0016 has not been executed yet
    }

    await saveAnalysisToPool({
      userId: auth.userId,
      analysisType: 'ai',
      query: promptSummary,
      filters: { mode: data.mode, locale: data.locale },
      totalCount: 1,
      summary: { mode: data.mode, ai_result: resultJson },
      rawPayload: {
        mode: data.mode,
        title: data.title,
        tags: data.tags,
        shopName: data.shopName,
      },
      source: 'ai',
    });

    return NextResponse.json({
      ok: true,
      id: savedId,
      studio_type: data.mode,
      prompt: promptSummary,
      result: resultJson,
      created_at: createdAt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI generation failed';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
