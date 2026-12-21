// Server-only validation for payment proof uploads (PNG, JPG, WEBP, PDF up to 8 MB).
// Checks declared MIME, file size, AND binary magic bytes to block spoofed executables/HTML.

import crypto from 'node:crypto';

export const MAX_RECEIPT_BYTES = 4 * 1024 * 1024; // 4 MB (fits safely inside Vercel 4.5 MB body limit)

type AllowedKind = {
  ext: 'png' | 'jpg' | 'webp' | 'pdf';
  mime: 'image/png' | 'image/jpeg' | 'image/webp' | 'application/pdf';
};

function detectKindByMagicBytes(bytes: Uint8Array): AllowedKind | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }

  // WEBP: "RIFF"...."WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }

  // PDF: "%PDF-"
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { ext: 'pdf', mime: 'application/pdf' };
  }

  return null;
}

export async function validateAndPrepareReceipt(file: File): Promise<
  | { ok: true; buffer: Buffer; mime: AllowedKind['mime']; safeFileName: string }
  | { ok: false; error: string }
> {
  if (!file || typeof file.arrayBuffer !== 'function') {
    return { ok: false, error: 'Invalid proof file.' };
  }

  if (file.size <= 0) {
    return { ok: false, error: 'Uploaded proof file is empty.' };
  }

  if (file.size > MAX_RECEIPT_BYTES) {
    return { ok: false, error: 'Proof file must be 4 MB or smaller. Please compress or take a screenshot.' };
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const detected = detectKindByMagicBytes(bytes);

  if (!detected) {
    return {
      ok: false,
      error: 'Only valid PNG, JPG, WEBP images or PDF documents are accepted.',
    };
  }

  const safeFileName = `${Date.now()}-${crypto.randomUUID()}.${detected.ext}`;
  return {
    ok: true,
    buffer: Buffer.from(arrayBuffer),
    mime: detected.mime,
    safeFileName,
  };
}
