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
      { error: 'GEMINI_API_KEY ortam değişkeni tanımlı değil.' },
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
        return NextResponse.json({ error: 'Kitap konusu boş bırakılamaz.' }, { status: 400 });
      }
      const chapterCount = Math.min(8, Math.max(2, Number(body.chapterCount) || 4));
      const language = body.language || 'tr';
      const langName = language === 'tr' ? 'Türkçe' : language === 'en' ? 'English' : language;

      const prompt = `Sen profesyonel bir kitap editörü ve çok satan yazarsın. Aşağıdaki konu için bir e-kitap taslağı hazırla:

Konu: ${body.topic.slice(0, 500)}
Hedef Kitle: ${(body.targetAudience || 'Genel okuyucular ve profesyoneller').slice(0, 300)}
Ton / Üslup: ${(body.tone || 'Pratik, ilham verici, akıcı ve bilgilendirici').slice(0, 200)}
Bölüm Sayısı: ${chapterCount}
Dil: ${langName}

Lütfen yanıtını SADECE geçerli bir JSON nesnesi olarak döndür. JSON yapısı tam olarak şöyle olmalıdır:
{
  "title": "Çarpıcı ve profesyonel kitap başlığı",
  "subtitle": "Açıklayıcı alt başlık",
  "description": "Kitabın 2-3 cümlelik arka kapak / tanıtım bülteni",
  "suggestedAuthor": "Önerilen yazar adı veya unvanı",
  "tagline": "Kısa çarpıcı slogan (maks 5 kelime)",
  "chapters": [
    {
      "title": "Bölüm Başlığı",
      "subtitle": "Bölüm alt başlığı",
      "summary": "Bu bölümde ele alınacak ana fikirler ve hedefler (1-2 cümle)"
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
      const langName = body.language === 'tr' || !body.language ? 'Türkçe' : 'English';
      const prompt = `Sen alanında uzman bir yazarsın. Aşağıdaki kitap bölümünün tam içeriğini Markdown formatında yaz.

Kitap Adı: ${(body.bookTitle || '').slice(0, 300)}
Bölüm Adı: ${(body.chapterTitle || '').slice(0, 300)}
Bölüm Alt Başlığı: ${(body.chapterSubtitle || '').slice(0, 300)}
Bölüm Özeti/Kapsamı: ${(body.summary || '').slice(0, 800)}
Hedef Dil: ${langName}
Üslup: ${(body.tone || 'Akıcı, derinlikli, pratik ve öğretici').slice(0, 200)}

Biçimlendirme Kuralları:
- Bölüm için güçlü bir giriş paragrafı yaz.
- 2-3 adet mantıksal alt başlık (## Başlık) kullan.
- Madde imleri (- Madde) ve önemli ipuçları ekle.
- En az bir adet alıntı veya vurgu kutusu (> [!NOTE] Önemli bilgi...) ekle.
- Bölüm sonunda pratik bir çıkarım veya kontrol listesi sun.
- İçerik yaklaşık 350-500 kelime civarında, somut ve doyurucu olsun.
- Başlangıçta Bölüm adını # ile tekrar yazma, doğrudan metne başla.`;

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
      };
      if (!body.text || !body.text.trim()) {
        return NextResponse.json({ error: 'Geliştirilecek metin boş olamaz.' }, { status: 400 });
      }
      let instruction = 'Metni daha akıcı ve profesyonel hale getir.';
      if (body.action === 'expand') {
        instruction = 'Metni daha detaylandır, somut örnekler ve açıklamalar ekleyerek zenginleştir.';
      } else if (body.action === 'summarize') {
        instruction = 'Metnin ana fikrini koruyarak daha kısa, öz ve net bir biçimde özetle.';
      } else if (body.action === 'actionable') {
        instruction = 'Metni doğrudan uygulanabilir adımlara ve pratik kontrol listesine dönüştür.';
      }
      const prompt = `${instruction}\n\nOrijinal Metin:\n${body.text.slice(0, 12000)}\n\nYanıtında sadece geliştirilmiş Markdown metnini döndür, ek açıklama ekleme.`;
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });
      return NextResponse.json({ enhancedText: response.text || '' });
    }

    return NextResponse.json({ error: 'Bilinmeyen endpoint' }, { status: 404 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Bilinmeyen hata';
    console.error('Ebook Gemini API Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
