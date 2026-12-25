import 'server-only';

import type { ToolItem } from '@/lib/types';

export async function loadToolsRegistry(_options?: {
  includeInactive?: boolean;
}): Promise<ToolItem[]> {
  return [];
}

export async function findToolBySlug(
  _slug: string,
  _includeInactive = false
): Promise<ToolItem | null> {
  return null;
}
