/**
 * Masks personal names and storefront names so only the first 1-2 characters
 * of each token are shown followed by "***" (e.g. "Serkan Kaya" -> "Se*** Ka***").
 */
export function maskToken(token: string): string {
  const chars = Array.from(token.trim());
  if (chars.length === 0) return '***';
  if (chars.length <= 2) return `${chars[0]}***`;
  return `${chars[0]}${chars[1]}***`;
}

export function maskPublicName(
  rawName: string | null | undefined,
  fallbackEmail?: string | null
): string {
  const cleaned = (rawName || '').trim();
  if (cleaned.length > 0) {
    const tokens = cleaned.split(/\s+/).filter(Boolean).slice(0, 4);
    if (tokens.length > 0) {
      return tokens.map(maskToken).join(' ');
    }
  }

  const emailLocal = (fallbackEmail || '').split('@')[0]?.trim();
  if (emailLocal) {
    return maskToken(emailLocal);
  }

  return 'Me***';
}

export function maskStoreName(rawStoreName: string | null | undefined): string {
  const cleaned = (rawStoreName || '').trim();
  if (!cleaned) return 'St***';
  const tokens = cleaned.split(/\s+/).filter(Boolean).slice(0, 4);
  if (tokens.length === 0) return 'St***';
  return tokens.map(maskToken).join(' ');
}
