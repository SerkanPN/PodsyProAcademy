import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasRoleAccess } from '@/lib/auth/guards';
import { extractYouTubeVideoId } from '@/lib/video/youtube';
import type { UserRole } from '@/lib/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await context.params;
  if (!UUID_REGEX.test(lessonId)) {
    return NextResponse.json({ ok: false, error: 'Invalid lesson identifier' }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const admin = createAdminClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    let userRole: UserRole | null = null;
    let userEmail: string | null = user?.email ?? null;
    const userShortId: string | null = user?.id ? user.id.slice(0, 8).toUpperCase() : null;

    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, email')
        .eq('id', user.id)
        .maybeSingle();

      if (profile?.role) {
        userRole = profile.role as UserRole;
      }
      if (profile?.email) {
        userEmail = profile.email;
      }
    }

    const { data: lesson } = await admin
      .from('lessons')
      .select('id, video_path, is_free_preview, is_published, courses(required_role)')
      .eq('id', lessonId)
      .maybeSingle();

    if (!lesson || (!lesson.is_published && userRole !== 'admin')) {
      return NextResponse.json({ ok: false, error: 'Lesson not found' }, { status: 404 });
    }

    if (!lesson.is_free_preview) {
      if (!user) {
        return NextResponse.json({ ok: false, error: 'Authentication required' }, { status: 401 });
      }
      const courseRel = Array.isArray(lesson.courses) ? lesson.courses[0] : lesson.courses;
      const required = (courseRel?.required_role || ['level_1', 'level_2', 'admin']) as UserRole[];
      if (!userRole || !hasRoleAccess(userRole, required)) {
        return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
      }
    }

    const rawVideoPath = (lesson.video_path || '').trim();
    if (!rawVideoPath) {
      return NextResponse.json(
        { ok: false, error: 'No video attached to this lesson yet' },
        { status: 404 }
      );
    }

    const watermark = userEmail
      ? { email: userEmail, shortId: userShortId || '' }
      : null;

    const youtubeId = extractYouTubeVideoId(rawVideoPath);
    if (youtubeId) {
      return NextResponse.json(
        {
          ok: true,
          type: 'youtube' as const,
          youtubeId,
          watermark,
        },
        {
          status: 200,
          headers: {
            'Cache-Control': 'private, no-store, max-age=0',
            'X-Content-Type-Options': 'nosniff',
          },
        }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        type: 'stream' as const,
        streamUrl: `/api/video/${lessonId}`,
        watermark,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'private, no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Video service unavailable' },
      { status: 503 }
    );
  }
}
