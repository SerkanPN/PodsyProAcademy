import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { loadEtsySuiteWorkspace } from '@/lib/etsy/server';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const workspace = await loadEtsySuiteWorkspace(user.id);
  return NextResponse.json(workspace);
}
