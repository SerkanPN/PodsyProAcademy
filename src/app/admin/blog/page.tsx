import { requireRole } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSubdomainUrl } from '@/lib/config/domains';
import { AdminBlogClient } from '@/components/AdminBlogClient';
import type { BlogPost } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminBlogPage() {
  await requireRole(['admin']);

  const admin = createAdminClient();
  let posts: BlogPost[] = [];
  let tableReady = true;

  const { data, error } = await admin
    .from('blog_posts')
    .select('*')
    .order('published_at', { ascending: false });

  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') {
      tableReady = false;
    } else {
      console.warn('[admin/blog] fetch error:', error.message);
    }
  } else {
    posts = (data || []) as BlogPost[];
  }

  return (
    <AdminBlogClient
      initialPosts={posts}
      tableReady={tableReady}
      publicSiteUrl={getSubdomainUrl('root', '')}
    />
  );
}
