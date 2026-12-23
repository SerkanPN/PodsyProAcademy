import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const ALLOWED_ASPECT_RATIOS = new Set([
  '1:1', '9:16', '16:9', '3:4', '4:3', '3:2', '2:3', '5:4', '4:5', '21:9', '4:1', '1:4', '8:1', '1:8',
]);
const ALLOWED_RESOLUTIONS = new Set(['512px', '1K', '2K', '4K']);

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      destination?: string;
      description?: string;
      subjects?: Array<{
        name?: string;
        type?: 'character' | 'object';
        data?: string;
        mimeType?: string;
      }>;
      aspectRatio?: string;
      resolution?: string;
    };

    const destination = (body.destination || '').trim().slice(0, 300);
    const description = (body.description || '').trim().slice(0, 500);
    const subjects = Array.isArray(body.subjects) ? body.subjects.slice(0, 6) : [];

    if (!destination || subjects.length === 0) {
      return NextResponse.json(
        { error: 'Destination and at least one subject are required.' },
        { status: 400 }
      );
    }

    const validSubjects = subjects.filter(
      (s): s is { name: string; type: 'character' | 'object'; data: string; mimeType: string } =>
        Boolean(
          s &&
            typeof s.data === 'string' &&
            typeof s.mimeType === 'string' &&
            s.mimeType.startsWith('image/')
        )
    );
    if (validSubjects.length === 0) {
      return NextResponse.json({ error: 'At least one valid image subject is required.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'PodsyPro AI is temporarily unavailable. Please try again shortly.' },
        { status: 503 }
      );
    }

    const aspectRatio =
      body.aspectRatio && ALLOWED_ASPECT_RATIOS.has(body.aspectRatio)
        ? body.aspectRatio
        : '9:16';
    const imageSize =
      body.resolution && ALLOWED_RESOLUTIONS.has(body.resolution)
        ? body.resolution
        : '1K';

    const ai = new GoogleGenAI({ apiKey });
    const subjectPrompt = validSubjects
      .map((s, idx) => {
        const typeLabel = s.type === 'character' ? 'Pet' : 'Object';
        const typeIdx =
          validSubjects.filter((sub, i) => sub.type === s.type && i < idx).length + 1;
        return `${s.name || 'Subject'} (${typeLabel} ${typeIdx}) = Image ${idx}`;
      })
      .join(', ');

    const contents = [
      {
        role: 'user',
        parts: [
          ...validSubjects.map((s) => ({
            inlineData: {
              data: s.data,
              mimeType: s.mimeType,
            },
          })),
          {
            text: `Place these subjects in a famous global location: ${destination}.
Subjects: ${subjectPrompt}.
Additional Details: ${description}.
Maintain strict subject consistency for characters and objects.
Adjust the subject composition/pose as appropriate for the scene.
Use Image Search for an accurate depiction of the landmark.`,
          },
        ],
      },
    ];

    const response = await ai.models.generateContentStream({
      model: 'gemini-3.1-flash-image-preview',
      config: {
        imageConfig: { aspectRatio, imageSize },
        responseModalities: ['IMAGE', 'TEXT'],
      } as any,
      contents,
    });

    let finalImageUrl = '';
    for await (const chunk of response) {
      if (chunk.candidates?.[0]?.content?.parts) {
        for (const part of chunk.candidates[0].content.parts) {
          if (part.inlineData?.data && part.inlineData?.mimeType) {
            finalImageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          }
        }
      }
    }

    if (!finalImageUrl) {
      return NextResponse.json({ error: 'No image generated.' }, { status: 500 });
    }

    return NextResponse.json({ imageUrl: finalImageUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate image';
    console.error('PetPassport API error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
