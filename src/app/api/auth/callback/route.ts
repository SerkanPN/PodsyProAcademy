import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSubdomainUrl } from '@/lib/config/domains';
import { sanitizeRedirectUrl } from '@/lib/security/validation';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const rawNext = searchParams.get('next');
  const fallback = getSubdomainUrl('root', '/account');

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return NextResponse.redirect(getSubdomainUrl('root', '/login?error=auth_callback_failed'));
      }
    } catch {
      return NextResponse.redirect(getSubdomainUrl('root', '/login?error=auth_callback_failed'));
    }
  }

  const safeTarget = sanitizeRedirectUrl(rawNext, fallback);
  if (safeTarget.startsWith('/')) {
    return NextResponse.redirect(new URL(safeTarget, request.url));
  }
  return NextResponse.redirect(safeTarget);
}
