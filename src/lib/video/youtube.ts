const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts a validated 11-character YouTube video ID from common YouTube URL formats,
 * `youtube:<id>`, or a bare 11-character ID. Returns null for MP4/storage paths.
 */
export function extractYouTubeVideoId(raw: string | null | undefined): string | null {
  const input = (raw || '').trim();
  if (!input) return null;

  // Explicit prefix: youtube:<id> or yt:<id>
  const prefixed = input.match(/^(?:youtube|yt):([A-Za-z0-9_-]{11})$/i);
  if (prefixed) {
    return prefixed[1];
  }

  // Bare 11-char ID (must not look like a path or filename)
  if (!input.includes('/') && !input.includes('.') && YOUTUBE_ID_REGEX.test(input)) {
    return input;
  }

  // Full YouTube URLs
  try {
    const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0] || '';
      return YOUTUBE_ID_REGEX.test(seg) ? seg : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = url.searchParams.get('v');
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
        return vParam;
      }

      const parts = url.pathname.split('/').filter(Boolean);
      // /embed/<id>, /shorts/<id>, /live/<id>, /v/<id>
      if (
        parts.length >= 2 &&
        ['embed', 'shorts', 'live', 'v'].includes(parts[0].toLowerCase()) &&
        YOUTUBE_ID_REGEX.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}
