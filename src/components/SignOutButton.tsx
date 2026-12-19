'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { LogOut } from 'lucide-react';
import { getSubdomainUrl } from '@/lib/config/domains';

export function SignOutButton({ label = 'Sign Out' }: { label?: string }) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = getSubdomainUrl('root', '/');
    router.refresh();
  }

  return (
    <button
      onClick={handleSignOut}
      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#212121] transition hover:border-neutral-300 hover:bg-[#F5F5F5] whitespace-nowrap shrink-0"
    >
      <LogOut className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
