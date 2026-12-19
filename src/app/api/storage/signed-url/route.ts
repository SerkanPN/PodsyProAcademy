import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasRoleAccess } from '@/lib/auth/guards';
import { normalizeSafeStoragePath } from '@/lib/security/validation';
import type { UserRole } from '@/lib/types';

const ALLOWED_BUCKETS = new Set(['payment-receipts', 'lesson-resources', 'templates-files']);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const bucket = (searchParams.get('bucket') || '').trim();
  const rawPath = searchParams.get('path');

  if (!bucket || !ALLOWED_BUCKETS.has(bucket)) {
    return NextResponse.json({ error: 'Invalid storage bucket' }, { status: 400 });
  }

  const safePath = normalizeSafeStoragePath(rawPath);
  if (!safePath) {
    return NextResponse.json({ error: 'Invalid file path' }, { status: 400 });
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
  const admin = createAdminClient();
  let allowed = role === 'admin';

  if (!allowed && bucket === 'payment-receipts') {
    const firstSegment = safePath.split('/')[0];
    allowed = firstSegment === user.id;
  } else if (!allowed && bucket === 'lesson-resources') {
    // Verify the requested file belongs to a specific published lesson the user's role can access
    const { data: lesson } = await admin
      .from('lessons')
      .select('is_published, is_free_preview, courses(required_role)')
      .eq('resource_pdf_path', safePath)
      .maybeSingle();

    if (lesson && lesson.is_published) {
      if (lesson.is_free_preview) {
        allowed = true;
      } else {
        const courseRel = Array.isArray(lesson.courses) ? lesson.courses[0] : lesson.courses;
        const required = (courseRel?.required_role || ['level_1', 'level_2', 'admin']) as UserRole[];
        allowed = hasRoleAccess(role, required);
      }
    }
  } else if (!allowed && bucket === 'templates-files') {
    const { data: tpl } = await admin
      .from('templates_catalog')
      .select('required_role, is_published')
      .eq('storage_file_path', safePath)
      .maybeSingle();

    if (tpl && tpl.is_published) {
      allowed = hasRoleAccess(role, tpl.required_role as UserRole[]);
    }
  }

  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(safePath, 120);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: 'Could not generate download link' }, { status: 500 });
  }

  return NextResponse.redirect(data.signedUrl, {
    status: 302,
    headers: { 'Cache-Control': 'private, no-store, max-age=0' },
  });
}
