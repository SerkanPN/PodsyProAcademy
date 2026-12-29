import 'server-only';

import { GoogleGenAI } from '@google/genai';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import type { BlogPost } from '@/lib/types';

export interface GroundedSource {
  url: string;
  title?: string;
}

export interface GenerateSeoBlogInput {
  focusTopic?: string;
  category?: string;
  publishImmediately?: boolean;
  skipIfAlreadyPublishedToday?: boolean;
}

export interface GenerateSeoBlogResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  post?: BlogPost;
  keywords?: string[];
  sources?: GroundedSource[];
  error?: string;
}

const I18nBlockSchema = z.object({
  tr: z.string().min(2),
  en: z.string().min(2),
  id: z.string().min(2),
});

const EditorialSectionSchema = z.object({
  heading: z.string().min(3),
  paragraphs: z.array(z.string().min(10)).min(1).max(4),
  bullets: z.array(z.string().min(4)).max(6).optional().default([]),
});

const StructuredArticleSchema = z.object({
  intro: z.string().min(30),
  sections: z.array(EditorialSectionSchema).min(2).max(5),
  pro_tip: z.string().min(15).optional().default(''),
  conclusion: z.string().min(25),
});

const GeneratedBlogSchema = z.object({
  slug: z.string().min(3).max(120),
  category: z
    .enum(['guide', 'seo', 'niches', 'workflow', 'case-study', 'compliance', 'news'])
    .default('seo'),
  tags: z.array(z.string().min(1)).min(2).max(12),
  target_keywords: z.array(z.string().min(1)).min(2).max(10),
  reading_minutes: z.number().int().min(2).max(20).default(5),
  title_i18n: I18nBlockSchema,
  excerpt_i18n: I18nBlockSchema,
  article_i18n: z.object({
    tr: StructuredArticleSchema,
    en: StructuredArticleSchema,
    id: StructuredArticleSchema,
  }),
  meta_title_i18n: I18nBlockSchema,
  meta_desc_i18n: I18nBlockSchema,
});

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  return cleaned || `etsy-seo-insights-${new Date().toISOString().slice(0, 10)}`;
}

function extractJsonObject(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch?.[1]?.trim() || trimmed;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

function cleanSentence(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

/**
 * Deterministically converts a structured editorial article object into
 * clean, properly punctuated multi-paragraph Markdown with headings,
 * bullet lists, and an expert callout blockquote.
 */
function buildMarkdownFromStructuredArticle(
  article: z.infer<typeof StructuredArticleSchema>,
  locale: 'tr' | 'en' | 'id'
): string {
  const parts: string[] = [];

  const intro = cleanSentence(article.intro);
  if (intro) {
    parts.push(intro);
  }

  for (const section of article.sections) {
    const heading = cleanSentence(section.heading).replace(/^#+\s*/, '');
    if (heading) {
      parts.push(`## ${heading}`);
    }

    for (const para of section.paragraphs) {
      const cleaned = cleanSentence(para);
      if (cleaned) {
        parts.push(cleaned);
      }
    }

    const bullets = (section.bullets || [])
      .map((b) => cleanSentence(b).replace(/^[-*•]\s*/, ''))
      .filter(Boolean);
    if (bullets.length > 0) {
      parts.push(bullets.map((b) => `- ${b}`).join('\n'));
    }
  }

  const tip = cleanSentence(article.pro_tip || '');
  if (tip) {
    const tipLabel =
      locale === 'tr'
        ? 'PodsyPro Uzman Notu'
        : locale === 'id'
          ? 'Catatan Praktis PodsyPro'
          : 'PodsyPro Pro Tip';
    parts.push(`> **${tipLabel}:** ${tip}`);
  }

  const conclusionHeading =
    locale === 'tr' ? 'Sonuç ve Özet' : locale === 'id' ? 'Kesimpulan' : 'Key Takeaway';
  const conclusion = cleanSentence(article.conclusion);
  if (conclusion) {
    parts.push(`## ${conclusionHeading}`);
    parts.push(conclusion);
  }

  return parts.join('\n\n');
}

const ALLOWED_CATEGORIES = new Set([
  'guide',
  'seo',
  'niches',
  'workflow',
  'case-study',
  'compliance',
  'news',
]);

const STRUCTURED_ARTICLE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    intro: { type: 'string' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string' },
          paragraphs: { type: 'array', items: { type: 'string' } },
          bullets: { type: 'array', items: { type: 'string' } },
        },
        required: ['heading', 'paragraphs', 'bullets'],
      },
    },
    pro_tip: { type: 'string' },
    conclusion: { type: 'string' },
  },
  required: ['intro', 'sections', 'pro_tip', 'conclusion'],
};

const BLOG_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    slug: { type: 'string' },
    category: {
      type: 'string',
      enum: ['guide', 'seo', 'niches', 'workflow', 'case-study', 'compliance', 'news'],
    },
    tags: { type: 'array', items: { type: 'string' } },
    target_keywords: { type: 'array', items: { type: 'string' } },
    reading_minutes: { type: 'integer' },
    title_i18n: {
      type: 'object',
      properties: { tr: { type: 'string' }, en: { type: 'string' }, id: { type: 'string' } },
      required: ['tr', 'en', 'id'],
    },
    excerpt_i18n: {
      type: 'object',
      properties: { tr: { type: 'string' }, en: { type: 'string' }, id: { type: 'string' } },
      required: ['tr', 'en', 'id'],
    },
    article_i18n: {
      type: 'object',
      properties: {
        tr: STRUCTURED_ARTICLE_JSON_SCHEMA,
        en: STRUCTURED_ARTICLE_JSON_SCHEMA,
        id: STRUCTURED_ARTICLE_JSON_SCHEMA,
      },
      required: ['tr', 'en', 'id'],
    },
    meta_title_i18n: {
      type: 'object',
      properties: { tr: { type: 'string' }, en: { type: 'string' }, id: { type: 'string' } },
      required: ['tr', 'en', 'id'],
    },
    meta_desc_i18n: {
      type: 'object',
      properties: { tr: { type: 'string' }, en: { type: 'string' }, id: { type: 'string' } },
      required: ['tr', 'en', 'id'],
    },
  },
  required: [
    'slug',
    'category',
    'tags',
    'target_keywords',
    'reading_minutes',
    'title_i18n',
    'excerpt_i18n',
    'article_i18n',
    'meta_title_i18n',
    'meta_desc_i18n',
  ],
};

export async function generateSeoBlogPostWithGemini(
  input: GenerateSeoBlogInput = {}
): Promise<GenerateSeoBlogResult> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      error: 'PodsyPro AI şu an yapılandırılmamış veya geçici olarak kullanılamıyor.',
    };
  }

  const admin = createAdminClient();

  const { data: existingRows, error: fetchError } = await admin
    .from('blog_posts')
    .select('id, slug, status, title_i18n, published_at, created_at')
    .order('created_at', { ascending: false })
    .limit(40);

  if (fetchError) {
    if (fetchError.code === '42P01' || fetchError.code === 'PGRST205') {
      return {
        ok: false,
        error:
          'blog_posts tablosu henüz veritabanında oluşturulmamış. Önce Supabase SQL Editor üzerinden 0013_blog_and_affiliate_terms.sql dosyasını çalıştırın.',
      };
    }
    return { ok: false, error: fetchError.message };
  }

  const existing = existingRows || [];
  const todayUtcPrefix = new Date().toISOString().slice(0, 10);

  if (input.skipIfAlreadyPublishedToday) {
    const alreadyToday = existing.find(
      (row) =>
        row.status === 'published' &&
        typeof row.published_at === 'string' &&
        row.published_at.startsWith(todayUtcPrefix)
    );
    if (alreadyToday) {
      return {
        ok: true,
        skipped: true,
        reason: `Already published today (${alreadyToday.slug})`,
      };
    }
  }

  const existingSlugs = new Set(existing.map((r) => String(r.slug || '').toLowerCase()));
  const recentTopicsSummary = existing
    .slice(0, 15)
    .map((r) => {
      const titles = r.title_i18n as Record<string, string> | null;
      return `- ${r.slug}: ${titles?.en || titles?.tr || r.slug}`;
    })
    .join('\n');

  const requestedCategory =
    input.category && input.category !== 'auto' && ALLOWED_CATEGORIES.has(input.category)
      ? input.category
      : null;
  const focusTopic = (input.focusTopic || '').trim().slice(0, 240);

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = `You are the Chief Editorial & Etsy SEO Strategist for Podsy Pro Digital Art Academy (https://podsy.pro, operated by Digital Art House — Design & Technology Community).
Write ONE publication-grade, authoritative SEO blog article in 3 native languages: Turkish ("tr"), English ("en"), and Bahasa Indonesia ("id").

EDITORIAL QUALITY & FORMATTING RULES:
1. Return ONLY a valid JSON object matching the required schema.
2. Write natural, publication-ready prose with impeccable grammar, punctuation (periods, commas, colons), and clear paragraph rhythm in EVERY language.
   - Turkish ("tr") must use proper Turkish characters (ç, ğ, ı, İ, ö, ş, ü), natural phrasing, and correct TDK punctuation.
   - Bahasa Indonesia ("id") must read like a polished modern editorial guide (not a robotic translation).
   - English ("en") must be crisp, expert, and clear.
3. Structure each language inside "article_i18n.{lang}":
   - "intro": 2-3 engaging sentences framing the reader's problem and what they will learn.
   - "sections": Exactly 3 to 4 distinct sections. Each section MUST have a clear "heading" (NO "#" prefix), 1-2 well-crafted "paragraphs" (3-4 sentences each), and 2-4 concrete "bullets" formatted as "**Short Label:** Clear actionable explanation."
   - "pro_tip": 1-2 sentences sharing a real, practical insider rule (no fluff).
   - "conclusion": 2-3 sentences summarizing the key next steps cleanly.
4. Educational & compliant tone ONLY: NEVER promise guaranteed income, overnight riches, or trademarked/copyrighted niches. Focus on concrete specs (300 DPI / 150 DPI, listing SEO, mockups, niche validation, Etsy policies, 2026-2027 buyer demand).
5. Keep "meta_title_i18n" <= 60 characters and "meta_desc_i18n" between 120-158 characters per language.
6. Set "category" to one of: "guide", "seo", "niches", "workflow", "case-study", "compliance", "news".`;

  const promptParts = [
    `Today's UTC date: ${todayUtcPrefix}.`,
    focusTopic
      ? `Target Focus Topic / Keyword requested by Admin: "${focusTopic}". Craft the highest-value editorial SEO guide around this topic.`
      : `Choose a fresh, high-demand search topic for 2026-2027 Etsy digital downloads, printable wall art, digital planners, niche research, or automated listing workflows.`,
    requestedCategory
      ? `Required category field value: "${requestedCategory}".`
      : `Choose the most fitting category from: guide, seo, niches, workflow, case-study, compliance, news.`,
    recentTopicsSummary
      ? `Already published articles (MUST NOT duplicate these topics or slugs):\n${recentTopicsSummary}`
      : `No prior articles exist yet — pick a flagship pillar topic.`,
  ];

  const userInput = promptParts.join('\n\n');
  let interaction;
  try {
    interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: userInput,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: BLOG_RESPONSE_SCHEMA,
      },
      store: false,
    });
  } catch (primaryErr) {
    console.warn(
      '[seo-blog-agent] Grounded JSON interaction failed, retrying without google_search tool:',
      primaryErr instanceof Error ? primaryErr.message : 'unknown'
    );
    try {
      interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: userInput,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: BLOG_RESPONSE_SCHEMA,
        },
        store: false,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PodsyPro AI çağrısı başarısız oldu.';
      return { ok: false, error: `PodsyPro AI hatası: ${msg}` };
    }
  }

  const rawOutput = (interaction.output_text || '').trim();
  if (!rawOutput) {
    return {
      ok: false,
      error: 'PodsyPro AI boş yanıt döndürdü. Lütfen tekrar deneyin.',
    };
  }

  const sourcesMap = new Map<string, GroundedSource>();
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !sourcesMap.has(ann.url)) {
              sourcesMap.set(ann.url, {
                url: ann.url,
                title: ann.title || undefined,
              });
            }
          }
        }
      }
    }
  }
  const sources = Array.from(sourcesMap.values()).slice(0, 8);

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(extractJsonObject(rawOutput));
  } catch {
    return {
      ok: false,
      error: 'AI çıktısı geçerli JSON formatında ayrıştırılamadı. Lütfen tekrar deneyin.',
    };
  }

  const validated = GeneratedBlogSchema.safeParse(parsedRaw);
  if (!validated.success) {
    return {
      ok: false,
      error: `AI içerik şeması doğrulanamadı: ${validated.error.issues[0]?.message || 'geçersiz alan'}`,
    };
  }

  const data = validated.data;
  let finalSlug = sanitizeSlug(data.slug);
  if (existingSlugs.has(finalSlug)) {
    const dateSuffix = todayUtcPrefix.replace(/-/g, '');
    finalSlug = `${finalSlug.slice(0, 90)}-${dateSuffix}`;
    if (existingSlugs.has(finalSlug)) {
      finalSlug = `${finalSlug.slice(0, 84)}-${Date.now().toString().slice(-4)}`;
    }
  }

  const finalCategory = requestedCategory || data.category;
  const cleanTags = Array.from(
    new Set(
      [...data.tags, ...data.target_keywords]
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 12)
    )
  );

  const contentTr = buildMarkdownFromStructuredArticle(data.article_i18n.tr, 'tr');
  const contentEn = buildMarkdownFromStructuredArticle(data.article_i18n.en, 'en');
  const contentId = buildMarkdownFromStructuredArticle(data.article_i18n.id, 'id');

  const shouldPublish = input.publishImmediately !== false;
  const nowIso = new Date().toISOString();

  const insertPayload = {
    slug: finalSlug,
    status: shouldPublish ? 'published' : 'draft',
    category: finalCategory,
    tags: cleanTags,
    cover_image_url: null,
    author_name: 'Podsy Pro AI SEO Agent',
    reading_minutes: data.reading_minutes,
    title_i18n: {
      tr: cleanSentence(data.title_i18n.tr),
      en: cleanSentence(data.title_i18n.en),
      id: cleanSentence(data.title_i18n.id),
    },
    excerpt_i18n: {
      tr: cleanSentence(data.excerpt_i18n.tr),
      en: cleanSentence(data.excerpt_i18n.en),
      id: cleanSentence(data.excerpt_i18n.id),
    },
    content_i18n: {
      tr: contentTr,
      en: contentEn,
      id: contentId,
    },
    meta_title_i18n: {
      tr: cleanSentence(data.meta_title_i18n.tr).slice(0, 80),
      en: cleanSentence(data.meta_title_i18n.en).slice(0, 80),
      id: cleanSentence(data.meta_title_i18n.id).slice(0, 80),
    },
    meta_desc_i18n: {
      tr: cleanSentence(data.meta_desc_i18n.tr).slice(0, 170),
      en: cleanSentence(data.meta_desc_i18n.en).slice(0, 170),
      id: cleanSentence(data.meta_desc_i18n.id).slice(0, 170),
    },
    published_at: shouldPublish ? nowIso : null,
    updated_at: nowIso,
  };

  const { data: inserted, error: insertError } = await admin
    .from('blog_posts')
    .insert(insertPayload)
    .select('*')
    .single();

  if (insertError || !inserted) {
    return {
      ok: false,
      error: insertError?.message || 'AI tarafından üretilen yazı veritabanına kaydedilemedi.',
    };
  }

  revalidatePath('/admin/blog');
  revalidatePath('/en/blog');
  revalidatePath('/tr/blog');
  revalidatePath('/id/blog');
  revalidatePath(`/en/blog/${finalSlug}`);
  revalidatePath(`/tr/blog/${finalSlug}`);
  revalidatePath(`/id/blog/${finalSlug}`);
  revalidatePath('/sitemap.xml');
  revalidatePath('/llms.txt');
  revalidatePath('/llms-full.txt');

  return {
    ok: true,
    post: inserted as BlogPost,
    keywords: data.target_keywords,
    sources,
  };
}
