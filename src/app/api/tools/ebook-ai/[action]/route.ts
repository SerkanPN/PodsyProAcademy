import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ action: string }> }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'PodsyPro AI is temporarily unavailable. Please try again shortly.' },
      { status: 503 }
    );
  }

  const { action } = await context.params;
  const ai = new GoogleGenAI({ apiKey });

  try {
    if (action === 'generate-outline') {
      const body = (await req.json()) as {
        topic?: string;
        targetAudience?: string;
        tone?: string;
        language?: string;
        chapterCount?: number;
      };
      if (!body.topic || !body.topic.trim()) {
        return NextResponse.json({ error: 'Book topic cannot be empty.' }, { status: 400 });
      }
      const chapterCount = Math.min(8, Math.max(2, Number(body.chapterCount) || 4));
      const language = body.language || 'en';
      const langName = language === 'tr' ? 'Turkish' : language === 'en' ? 'English' : language;

      const prompt = `You are a professional book editor and bestselling author. Create an e-book outline for the following topic:

Topic: ${body.topic.slice(0, 500)}
Target Audience: ${(body.targetAudience || 'General readers and professionals').slice(0, 300)}
Tone / Style: ${(body.tone || 'Practical, inspiring, fluent, and informative').slice(0, 200)}
Chapter Count: ${chapterCount}
Language: ${langName}

Return ONLY a valid JSON object matching this exact structure:
{
  "title": "Compelling, professional book title",
  "subtitle": "Descriptive subtitle",
  "description": "2-3 sentence back-cover synopsis",
  "suggestedAuthor": "Suggested author name or title",
  "tagline": "Short punchy tagline (max 5 words)",
  "chapters": [
    {
      "title": "Chapter Title",
      "subtitle": "Chapter subtitle",
      "summary": "Core ideas and goals covered in this chapter (1-2 sentences)"
    }
  ]
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });
      const parsed = JSON.parse(response.text || '{}');
      return NextResponse.json(parsed);
    }

    if (action === 'generate-chapter') {
      const body = (await req.json()) as {
        bookTitle?: string;
        chapterTitle?: string;
        chapterSubtitle?: string;
        summary?: string;
        language?: string;
        tone?: string;
      };
      const langName = body.language === 'tr' ? 'Turkish' : 'English';
      const prompt = `You are a subject-matter expert author. Write the full content of the following book chapter in Markdown format.

Book Title: ${(body.bookTitle || '').slice(0, 300)}
Chapter Title: ${(body.chapterTitle || '').slice(0, 300)}
Chapter Subtitle: ${(body.chapterSubtitle || '').slice(0, 300)}
Chapter Summary / Scope: ${(body.summary || '').slice(0, 800)}
Target Language: ${langName}
Tone: ${(body.tone || 'Fluent, insightful, practical, and instructive').slice(0, 200)}

Formatting rules:
- Open with a strong introductory paragraph.
- Include 2-3 logical subheadings (## Heading).
- Add bullet points (- Item) and actionable tips.
- Include at least one callout box (> [!NOTE] Key takeaway...).
- End with a practical summary or checklist.
- Aim for approximately 350-500 words of concrete, substantive content.
- Do not repeat the chapter title with # at the top; start directly with the body text.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });
      return NextResponse.json({ content: response.text || '' });
    }

    if (action === 'enhance-text') {
      const body = (await req.json()) as {
        text?: string;
        action?: 'expand' | 'summarize' | 'polish' | 'actionable';
        language?: string;
      };
      if (!body.text || !body.text.trim()) {
        return NextResponse.json({ error: 'Text to enhance cannot be empty.' }, { status: 400 });
      }
      const langName = body.language === 'tr' ? 'Turkish' : 'English';
      let instruction = `Make the following text more fluent, clear, and professional. Respond in ${langName}.`;
      if (body.action === 'expand') {
        instruction = `Expand and enrich the following text with concrete examples and deeper explanations. Respond in ${langName}.`;
      } else if (body.action === 'summarize') {
        instruction = `Summarize the following text concisely while preserving its core message. Respond in ${langName}.`;
      } else if (body.action === 'actionable') {
        instruction = `Transform the following text into direct actionable steps and a practical checklist. Respond in ${langName}.`;
      }
      const prompt = `${instruction}\n\nOriginal Text:\n${body.text.slice(0, 12000)}\n\nReturn only the enhanced Markdown text with no extra commentary.`;
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });
      return NextResponse.json({ enhancedText: response.text || '' });
    }

    return NextResponse.json({ error: 'Unknown endpoint' }, { status: 404 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Ebook Gemini API Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
