import type { ToolItem, UserRole } from '@/lib/types';

export const BUILTIN_TOOL_SLUGS = new Set<string>();

export const DEFAULT_PAID_TOOL_ROLES: UserRole[] = [
  'level_1',
  'level_2',
  'level_3',
  'tools_only',
  'admin',
];

export const BUILTIN_TOOLS: ToolItem[] = [];

export function hasNativeTool(slug: string): boolean {
  return BUILTIN_TOOL_SLUGS.has(slug.trim().toLowerCase());
}

export function isSafeInternalToolPath(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (/[\x00-\x1f\x7f\\]/.test(trimmed) || trimmed.includes('..')) return false;
  return true;
}
