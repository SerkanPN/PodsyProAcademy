import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { hasRoleAccess } from '@/lib/auth/guards';
import type { UserRole } from '@/lib/types';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await context.params;
  const supabase = await createClient();

  const { data: lesson } = await supabase
    .from('lessons')
    .select('id, video_path, is_free_preview, is_published, courses(required_role)')
    .eq('id', lessonId)
    .single();

  if (!lesson || !lesson.is_published) {
    return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });
  }

  // Enforce access check unless free preview
  if (!lesson.is_free_preview) {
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

    const courseRel = Array.isArray(lesson.courses) ? lesson.courses[0] : lesson.courses;
    const required = (courseRel?.required_role || ['level_1', 'level_2', 'admin']) as UserRole[];
    if (!profile || !hasRoleAccess(profile.role as UserRole, required)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  }

  if (!lesson.video_path) {
    return NextResponse.json({ error: 'Video URL is not configured for this lesson yet' }, { status: 404 });
  }

  // Build final video URL from lesson.video_path + site_settings/env base URL
  let targetUrl = lesson.video_path;
  if (!/^https?:\/\//i.test(targetUrl)) {
    const { data: setting } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'video_base_url')
      .single();

    const baseUrl =
      ((setting?.value as { url?: string } | null)?.url ||
        process.env.NEXT_PUBLIC_VIDEO_BASE_URL ||
        '').replace(/\/+$/, '');

    if (!baseUrl) {
      return NextResponse.json(
        { error: 'Video hosting base URL is not configured yet' },
        { status: 503 }
      );
    }

    const rel = targetUrl.startsWith('/') ? targetUrl : `/${targetUrl}`;
    targetUrl = `${baseUrl}${rel}`;
  }

  // Proxy video with Range support so browser seeking works reliably
  const range = request.headers.get('range');
  const upstreamHeaders: Record<string, string> = {};
  if (range) upstreamHeaders.range = range;

  try {
    const upstream = await fetch(targetUrl, { headers: upstreamHeaders });
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json({ error: 'Video source unavailable' }, { status: 502 });
    }

    const resHeaders = new Headers();
    const pass = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag'];
    pass.forEach((h) => {
      const v = upstream.headers.get(h);
      if (v) resHeaders.set(h, v);
    });
    resHeaders.set('cache-control', 'private, max-age=300');

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch {
    // Fallback redirect if upstream blocks server-side fetch
    return NextResponse.redirect(targetUrl, 302);
  }
}
