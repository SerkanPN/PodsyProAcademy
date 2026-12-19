import { requireRole } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { AppHeader } from '@/components/AppHeader';
import { CommunityClient } from '@/components/CommunityClient';
import { getSubdomainUrl } from '@/lib/config/domains';

export const dynamic = 'force-dynamic';

export default async function CommunityPage() {
  const { userId, profile } = await requireRole(
    ['level_1', 'level_2', 'admin'],
    getSubdomainUrl('community', '/')
  );

  const supabase = await createClient();
  const { data: posts } = await supabase.rpc('get_community_posts_with_authors', {
    p_category: null,
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="community" profile={profile} />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Student Community
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Announcements, Q&A, activation updates, and wins.
          </p>
        </div>

        <CommunityClient
          initialPosts={posts || []}
          currentUserId={userId}
          isAdmin={profile.role === 'admin'}
        />
      </main>
    </div>
  );
}
