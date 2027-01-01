import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasRoleAccess } from '@/lib/auth/guards';
import { isSafeExternalUrl, normalizeSafeStoragePath } from '@/lib/security/validation';
import { extractYouTubeVideoId } from '@/lib/video/youtube';
import type { UserRole } from '@/lib/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await context.params;
  if (!UUID_REGEX.test(lessonId)) {
    return NextResponse.json({ error: 'Invalid lesson identifier' }, { status: 400 });
  }

  const supabase = await createClient();
  const admin = createAdminClient();

  // Read private video_path strictly server-side via admin client so anon role cannot query it
  const { data: lesson } = await admin
    .from('lessons')
    .select('id, video_path, is_free_preview, is_published, courses(required_role)')
    .eq('id', lessonId)
    .single();

  if (!lesson || !lesson.is_published) {
    return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });
  }

  // Enforce authentication & role authorization unless marked free preview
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

  const rawVideoPath = (lesson.video_path || '').trim();
  if (!rawVideoPath) {
    return NextResponse.json(
      { error: 'Video source is not configured for this lesson yet' },
      { status: 404 }
    );
  }

  if (extractYouTubeVideoId(rawVideoPath)) {
    return NextResponse.json(
      { error: 'This lesson uses the protected YouTube player endpoint' },
      { status: 400 }
    );
  }

  // Support private Supabase Storage bucket videos: "storage:lesson-videos/path/to/file.mp4"
  if (rawVideoPath.startsWith('storage:')) {
    const spec = rawVideoPath.slice('storage:'.length);
    const slashIdx = spec.indexOf('/');
    const bucket = slashIdx > 0 ? spec.slice(0, slashIdx) : '';
    const safeObjectPath = slashIdx > 0 ? normalizeSafeStoragePath(spec.slice(slashIdx + 1)) : null;

    if (bucket !== 'lesson-videos' || !safeObjectPath) {
      return NextResponse.json({ error: 'Invalid video storage path' }, { status: 500 });
    }

    const { data: signed, error: signErr } = await admin.storage
      .from(bucket)
      .createSignedUrl(safeObjectPath, 120);

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json({ error: 'Video source unavailable' }, { status: 502 });
    }

    return NextResponse.redirect(signed.signedUrl, {
      status: 302,
      headers: { 'Cache-Control': 'private, no-store, max-age=0' },
    });
  }

  // Build final video URL from server-only env VIDEO_BASE_URL or protected site_settings key
  let targetUrl = rawVideoPath;
  if (!/^https?:\/\//i.test(targetUrl)) {
    const { data: setting } = await admin
      .from('site_settings')
      .select('value')
      .eq('key', 'video_base_url')
      .maybeSingle();

    const baseUrl = (
      process.env.VIDEO_BASE_URL ||
      (setting?.value as { url?: string } | null)?.url ||
      ''
    ).replace(/\/+$/, '');

    if (!baseUrl) {
      return NextResponse.json(
        { error: 'Video hosting base URL is not configured yet' },
        { status: 503 }
      );
    }

    const safeRel = normalizeSafeStoragePath(targetUrl.replace(/^\/+/, ''));
    if (!safeRel) {
      return NextResponse.json({ error: 'Invalid video path' }, { status: 400 });
    }
    targetUrl = `${baseUrl}/${safeRel}`;
  }

  // Reject non-HTTPS or private/loopback upstream addresses
  if (!isSafeExternalUrl(targetUrl, true)) {
    return NextResponse.json({ error: 'Invalid video origin configuration' }, { status: 502 });
  }

  // Proxy video with Range support and optional shared origin secret header (never redirect raw URL)
  const range = request.headers.get('range');
  const upstreamHeaders: Record<string, string> = {};
  if (range) upstreamHeaders.range = range;
  if (process.env.VIDEO_ORIGIN_SECRET) {
    upstreamHeaders['x-podsy-origin-token'] = process.env.VIDEO_ORIGIN_SECRET;
  }

  try {
    const upstream = await fetch(targetUrl, {
      headers: upstreamHeaders,
      redirect: 'error',
    });
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json({ error: 'Video source unavailable' }, { status: 502 });
    }

    const resHeaders = new Headers();
    const pass = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag'];
    pass.forEach((h) => {
      const v = upstream.headers.get(h);
      if (v) resHeaders.set(h, v);
    });
    resHeaders.set('cache-control', 'private, no-store, max-age=0');
    resHeaders.set('x-content-type-options', 'nosniff');

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch {
    // Do NOT redirect to targetUrl — redirecting leaks the protected origin URL
    return NextResponse.json({ error: 'Video source unavailable' }, { status: 502 });
  }
}
