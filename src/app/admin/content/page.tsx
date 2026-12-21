import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { AdminContentClient } from '@/components/AdminContentClient';
import type { AffiliateLink, TemplateItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminContentPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();

  const [{ data: templates }, { data: links }] = await Promise.all([
    admin.from('templates_catalog').select('*').order('sort_order', { ascending: true }),
    admin.from('affiliate_links').select('*').order('sort_order', { ascending: true }),
  ]);

  return (
    <AdminContentClient
      initialTemplates={(templates || []) as TemplateItem[]}
      initialLinks={(links || []) as AffiliateLink[]}
    />
  );
}
