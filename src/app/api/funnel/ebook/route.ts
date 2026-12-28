import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';

const ASSETS_ROOT = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
const EBOOK_FILENAME = 'PodsyPro-Panduan-Etsy-2027-ID_79f054f2.pdf';
const DOWNLOAD_NAME = 'PodsyPro-Panduan-Etsy-2027-ID.pdf';

export async function GET(request: NextRequest) {
  const resolved = path.resolve(ASSETS_ROOT, EBOOK_FILENAME);
  if (!resolved.startsWith(ASSETS_ROOT + path.sep)) {
    return NextResponse.json({ error: 'Invalid asset path' }, { status: 400 });
  }

  try {
    const fileBuffer = await readFile(resolved);
    const inline = request.nextUrl.searchParams.get('view') === '1';

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${DOWNLOAD_NAME}"`,
        'Content-Length': String(fileBuffer.byteLength),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Panduan PDF tidak ditemukan saat ini.' },
      { status: 404 }
    );
  }
}
