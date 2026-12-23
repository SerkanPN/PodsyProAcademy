'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { getSubdomainUrl } from '@/lib/config/domains';

export function SignOutButton({ label = 'Sign Out' }: { label?: string }) {
  const router = useRouter();

  async function handleSignOut() {
    const { createClient } = await import('@/lib/supabase/client');
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = getSubdomainUrl('root', '/');
    router.refresh();
  }

  return (
    <button
      onClick={handleSignOut}
      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#212121] transition hover:border-neutral-300 hover:bg-[#F5F5F5] dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-100 dark:hover:border-white/20 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
    >
      <LogOut className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
