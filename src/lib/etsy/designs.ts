export type UserDesignSource = 'studio' | 'mockup' | 'ai' | 'publish' | 'manual';
export type UserDesignStatus = 'draft' | 'published' | 'flagged' | 'archived';
export type UserDesignListingType = 'download' | 'physical';

export interface UserDesignItem {
  id: string;
  user_id: string;
  title: string;
  niche: string | null;
  tool_slug: string | null;
  source: UserDesignSource;
  status: UserDesignStatus;
  listing_type: UserDesignListingType;
  description: string;
  tags: string[];
  price_usd: number;
  quantity: number;
  design_image_url: string | null;
  mockup_image_url: string | null;
  design_state_json: Record<string, unknown>;
  ai_prompt: string | null;
  ai_result_json: Record<string, unknown>;
  etsy_listing_id: number | null;
  etsy_listing_url: string | null;
  admin_note: string | null;
  revision_count: number;
  created_at: string;
  updated_at: string;
  profile?: { full_name: string | null; email: string | null } | null;
}

export const DESIGN_IMAGE_MAX_LEN = 4_500_000;
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
export const DESIGN_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Accepts only raster base64 data URLs (PNG/JPEG/WEBP, never SVG) or HTTPS URLs.
 */
export function sanitizeDesignImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > DESIGN_IMAGE_MAX_LEN) return null;

  if (trimmed.startsWith('data:')) {
    return SAFE_DATA_IMAGE_RE.test(trimmed) ? trimmed : null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeDesignExternalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Removes PostgREST filter-separator chars before interpolating into `.or(...)` ilike patterns.
 */
export function cleanSearchTerm(raw: string, maxLen = 120): string {
  return raw
    .trim()
    .slice(0, maxLen)
    .replace(/[%_(),]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
