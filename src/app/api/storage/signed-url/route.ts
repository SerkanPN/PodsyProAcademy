import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasRoleAccess } from '@/lib/auth/guards';
import type { UserRole } from '@/lib/types';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get('bucket');
  const path = searchParams.get('path');

  if (!bucket || !path) {
    return NextResponse.json({ error: 'Missing bucket or path' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (!profile) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  }

  const role = profile.role as UserRole;
  let allowed = role === 'admin';

  if (!allowed && bucket === 'payment-receipts') {
    allowed = path.startsWith(`${user.id}/`);
  } else if (!allowed && bucket === 'lesson-resources') {
    allowed = hasRoleAccess(role, ['level_1', 'level_2', 'admin']);
  } else if (!allowed && bucket === 'templates-files') {
    const { data: tpl } = await supabase
      .from('templates_catalog')
      .select('required_role')
      .eq('storage_file_path', path)
      .single();
    if (tpl) {
      allowed = hasRoleAccess(role, tpl.required_role as UserRole[]);
    }
  }

  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, 120);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: error?.message || 'Could not sign URL' }, { status: 500 });
  }

  return NextResponse.redirect(data.signedUrl, 302);
}
