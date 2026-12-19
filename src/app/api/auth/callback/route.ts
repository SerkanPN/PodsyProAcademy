import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSubdomainUrl } from '@/lib/config/domains';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next');

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  if (next && (next.startsWith('https://') || next.startsWith('/'))) {
    return NextResponse.redirect(next);
  }
  return NextResponse.redirect(getSubdomainUrl('root', '/account'));
}
