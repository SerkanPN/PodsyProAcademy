import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserAnalysisHistory } from '@/lib/etsy/pool.server';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const result = await getUserAnalysisHistory(user.id, 50);
  return NextResponse.json(result);
}
