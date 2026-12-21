import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import type { ToolItem } from '@/lib/types';
import { BUILTIN_TOOLS } from './registry';

/**
 * Loads tools from Supabase `tools_registry` merged with `BUILTIN_TOOLS`.
 * Call ONLY after verifying user authentication in server components/actions.
 */
export async function loadToolsRegistry(options?: {
  includeInactive?: boolean;
}): Promise<ToolItem[]> {
  const includeInactive = Boolean(options?.includeInactive);
  let dbTools: ToolItem[] = [];

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('tools_registry')
      .select('*')
      .order('sort_order', { ascending: true });

    if (!error && Array.isArray(data)) {
      dbTools = data as ToolItem[];
    }
  } catch {
    dbTools = [];
  }

  const bySlug = new Map<string, ToolItem>();
  for (const row of dbTools) {
    if (row?.slug) {
      bySlug.set(row.slug.toLowerCase(), row);
    }
  }

  const merged: ToolItem[] = [];
  const seen = new Set<string>();

  for (const row of dbTools) {
    const key = row.slug.toLowerCase();
    seen.add(key);
    if (includeInactive || row.is_active) {
      merged.push(row);
    }
  }

  for (const builtin of BUILTIN_TOOLS) {
    const key = builtin.slug.toLowerCase();
    if (!seen.has(key)) {
      const override = bySlug.get(key);
      if (!override && (includeInactive || builtin.is_active)) {
        merged.push(builtin);
      }
    }
  }

  merged.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  return merged;
}

export async function findToolBySlug(
  slug: string,
  includeInactive = false
): Promise<ToolItem | null> {
  const clean = slug.trim().toLowerCase();
  if (!clean) return null;
  const all = await loadToolsRegistry({ includeInactive });
  return all.find((t) => t.slug.toLowerCase() === clean) || null;
}
